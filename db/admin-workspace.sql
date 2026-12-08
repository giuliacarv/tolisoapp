-- Apply only after review to the authorized project. Additive, no catalog fixtures.
BEGIN;
-- Stop rather than strand drafts/evidence from the superseded normalized prototype.
DO $$ DECLARE t text; has_rows boolean; BEGIN
  FOREACH t IN ARRAY ARRAY['catalog_products','catalog_capture_items','catalog_drafts','catalog_evidence','catalog_events','catalog_idempotency','catalog_media'] LOOP
    IF to_regclass('public.'||t) IS NOT NULL THEN
      EXECUTE format('SELECT EXISTS(SELECT 1 FROM public.%I LIMIT 1)',t) INTO has_rows;
      IF has_rows THEN RAISE EXCEPTION 'LEGACY_ADMIN_DATA_PRESENT: export and reconcile public.% before installing the workspace',t; END IF;
    END IF;
  END LOOP;
END $$;
CREATE SCHEMA IF NOT EXISTS admin_private;
REVOKE ALL ON SCHEMA admin_private FROM PUBLIC, anon, authenticated;
CREATE TABLE IF NOT EXISTS public.catalog_operators (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id), role text NOT NULL CHECK(role IN ('owner','editor')),
  display_name text NOT NULL DEFAULT '', active boolean NOT NULL DEFAULT false
);
ALTER TABLE public.catalog_operators ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.catalog_operators FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.catalog_operators TO authenticated;
DROP POLICY IF EXISTS catalog_operators_self_read ON public.catalog_operators;
CREATE POLICY catalog_operators_self_read ON public.catalog_operators FOR SELECT TO authenticated USING(user_id=auth.uid() AND active);

CREATE TABLE IF NOT EXISTS admin_private.workspace (
  singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton), revision bigint NOT NULL DEFAULT 0,
  data jsonb, updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE admin_private.workspace ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON admin_private.workspace FROM PUBLIC, anon, authenticated, service_role;
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS allowed_domains text[] NOT NULL DEFAULT '{}', ADD COLUMN IF NOT EXISTS affiliate_domains text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS public_version integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS archived_at timestamptz, ADD COLUMN IF NOT EXISTS catalog_product_id text,
  ADD COLUMN IF NOT EXISTS product_type text NOT NULL DEFAULT 'physical', ADD COLUMN IF NOT EXISTS price_mode text NOT NULL DEFAULT 'paid',
  ADD COLUMN IF NOT EXISTS review_until timestamptz, ADD COLUMN IF NOT EXISTS free_offer_kind text;
ALTER TABLE public.products ALTER COLUMN original_price DROP NOT NULL;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_price_positive;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_price_valid;
ALTER TABLE public.products ADD CONSTRAINT products_price_valid CHECK (
  (price_mode='free' AND current_price=0 OR price_mode='paid' AND current_price>0)
  AND (original_price IS NULL OR original_price>=current_price)
);
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS public_version integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS archived_at timestamptz, ADD COLUMN IF NOT EXISTS code text,
  ADD COLUMN IF NOT EXISTS review_until timestamptz;
REVOKE ALL ON public.stores,public.categories,public.products,public.coupons FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.stores,public.categories,public.products,public.coupons TO anon, authenticated;

-- Disable the unshipped direct-write API if an earlier local migration was applied.
DO $$ DECLARE f record; t text; BEGIN
  FOR f IN SELECT p.oid::regprocedure AS name FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public' AND p.proname IN ('admin_review_draft','admin_publish_product_draft','admin_pause_or_archive_product')
  LOOP EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated, service_role',f.name); END LOOP;
  FOREACH t IN ARRAY ARRAY['catalog_products','catalog_capture_items','catalog_drafts','catalog_evidence','catalog_events','catalog_idempotency','catalog_media'] LOOP
    IF to_regclass('public.'||t) IS NOT NULL THEN EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated, service_role',t); END IF;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION admin_private.operator_role(p_actor uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r text; BEGIN
  SELECT role INTO r FROM public.catalog_operators WHERE user_id=p_actor AND active;
  IF r IS NULL THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  RETURN r;
END $$;

CREATE OR REPLACE FUNCTION public.admin_load_workspace(p_actor uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE s admin_private.workspace%ROWTYPE; BEGIN
  PERFORM admin_private.operator_role(p_actor);
  SELECT * INTO s FROM admin_private.workspace WHERE singleton;
  RETURN jsonb_build_object('revision',COALESCE(s.revision,0),'state',s.data);
END $$;

CREATE OR REPLACE FUNCTION admin_private.url_matches(value text, domains text[]) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path='' AS $$
  SELECT COALESCE(value ~ '^https://[^/@:[:space:]]+(/|$)' AND EXISTS(
    SELECT 1 FROM unnest(domains) d WHERE lower(split_part(substr(value,9),'/',1))=lower(d)
      OR lower(split_part(substr(value,9),'/',1)) LIKE '%.'||lower(d)
  ),false);
$$;

CREATE OR REPLACE FUNCTION public.admin_commit_workspace(p_actor uuid,p_expected_revision bigint,p_state jsonb) RETURNS bigint
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE s admin_private.workspace%ROWTYPE; r text; x jsonb; p jsonb; old jsonb; d jsonb; ev jsonb; st jsonb; review_limit timestamptz; domains text[]; entity text; db_version integer;
BEGIN
  r:=admin_private.operator_role(p_actor);
  IF pg_column_size(p_state)>15000000 OR jsonb_typeof(p_state)<>'object' THEN RAISE EXCEPTION 'INVALID_WORKSPACE'; END IF;
  INSERT INTO admin_private.workspace(singleton) VALUES(true) ON CONFLICT DO NOTHING;
  SELECT * INTO s FROM admin_private.workspace WHERE singleton FOR UPDATE;
  IF s.revision<>p_expected_revision THEN RAISE EXCEPTION 'WORKSPACE_CONFLICT'; END IF;
  IF r<>'owner' AND (s.data IS NULL OR p_state->'publishedOffers' IS DISTINCT FROM s.data->'publishedOffers'
    OR p_state->'stores' IS DISTINCT FROM s.data->'stores' OR p_state->'categories' IS DISTINCT FROM s.data->'categories' OR p_state->'operatingCosts' IS DISTINCT FROM s.data->'operatingCosts' OR p_state->'workspaceSettings' IS DISTINCT FROM s.data->'workspaceSettings' OR p_state->'aiConfig' IS DISTINCT FROM s.data->'aiConfig'
     ) THEN RAISE EXCEPTION 'OWNER_REQUIRED'; END IF;
  FOREACH entity IN ARRAY ARRAY['publishedOffers','stores','categories','coupons'] LOOP
    FOR x IN SELECT value FROM jsonb_array_elements(COALESCE(s.data->entity,'[]')) LOOP
      IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(p_state->entity) v WHERE v->>'id'=x->>'id') THEN RAISE EXCEPTION 'ARCHIVE_INSTEAD_OF_DELETE'; END IF;
    END LOOP;
  END LOOP;
  -- Old audit events are immutable, including through a privileged application bug.
  FOR x IN SELECT value FROM jsonb_array_elements(COALESCE(s.data->'events','[]')) LOOP
    IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(p_state->'events') e WHERE e=x) THEN RAISE EXCEPTION 'AUDIT_IMMUTABLE'; END IF;
  END LOOP;
  FOR x IN SELECT value FROM jsonb_array_elements(p_state->'events') LOOP
    IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(COALESCE(s.data->'events','[]')) e WHERE e=x)
      AND (x->>'actorId' IS DISTINCT FROM p_actor::text OR x->>'actorRole' IS DISTINCT FROM r) THEN RAISE EXCEPTION 'INVALID_AUDIT_ACTOR'; END IF;
  END LOOP;
  IF r='owner' THEN
    FOR x IN SELECT value FROM jsonb_array_elements(p_state->'stores') LOOP
      INSERT INTO public.stores(id,slug,name,logo_url,external_url,active,allowed_domains,affiliate_domains)
      VALUES(x->>'id',x->>'slug',x->>'name',CASE WHEN x->>'logoUrl' LIKE 'https://%' THEN x->>'logoUrl' ELSE NULL END,NULLIF(x->>'externalUrl',''),(x->>'active')::boolean,
        ARRAY(SELECT jsonb_array_elements_text(x->'domains')),ARRAY(SELECT jsonb_array_elements_text(COALESCE(x->'affiliateDomains','[]'))))
      ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,logo_url=EXCLUDED.logo_url,external_url=EXCLUDED.external_url,active=EXCLUDED.active,allowed_domains=EXCLUDED.allowed_domains,affiliate_domains=EXCLUDED.affiliate_domains;
    END LOOP;
    FOR x IN SELECT value FROM jsonb_array_elements(p_state->'categories') LOOP
      INSERT INTO public.categories(id,slug,label,description,icon_name,active) VALUES(x->>'id',x->>'slug',x->>'label',x->>'description',x->>'iconName',(x->>'active')::boolean)
      ON CONFLICT(id) DO UPDATE SET label=EXCLUDED.label,description=EXCLUDED.description,icon_name=EXCLUDED.icon_name,active=EXCLUDED.active;
    END LOOP;
  END IF;
  FOR x IN SELECT value FROM jsonb_array_elements(p_state->'publishedOffers') LOOP
    SELECT value INTO old FROM jsonb_array_elements(COALESCE(s.data->'publishedOffers','[]')) WHERE value->>'id'=x->>'id';
    IF old=x THEN CONTINUE; END IF;
    -- Existing catalog rows loaded during bootstrap need no republishing or fabricated review.
    IF s.data IS NULL AND EXISTS(SELECT 1 FROM public.products WHERE id=x->>'id' AND public_version=(x->>'publicVersion')::integer) THEN CONTINUE; END IF;
    IF r<>'owner' THEN RAISE EXCEPTION 'OWNER_REQUIRED'; END IF;
    SELECT public_version INTO db_version FROM public.products WHERE id=x->>'id' FOR UPDATE;
    IF old IS NULL AND db_version IS NOT NULL THEN RAISE EXCEPTION 'PUBLIC_VERSION_CONFLICT'; END IF;
    IF old IS NOT NULL AND db_version IS DISTINCT FROM (old->>'publicVersion')::integer THEN RAISE EXCEPTION 'PUBLIC_VERSION_CONFLICT'; END IF;
    IF old IS NOT NULL AND (x->>'publicVersion')::integer<=(old->>'publicVersion')::integer THEN RAISE EXCEPTION 'INVALID_PUBLIC_VERSION'; END IF;
    p:=x->'payload';
    IF x->>'status'='published' THEN
      SELECT value INTO d FROM jsonb_array_elements(p_state->'drafts') WHERE value->>'id'=x->>'draftId';
      ev:=d->'lastReview';
      SELECT value INTO st FROM jsonb_array_elements(p_state->'stores') WHERE value->>'id'=p->>'storeId' AND (value->>'active')::boolean;
      domains:=ARRAY(SELECT jsonb_array_elements_text(st->'domains'));
      IF st IS NULL OR NOT EXISTS(SELECT 1 FROM public.categories WHERE id=p->>'categoryId' AND active)
        OR ev IS NULL OR ev='null' OR ev->'draftVersion' IS DISTINCT FROM d->'version'
        OR ev->'reviewedPayload' IS DISTINCT FROM d->'payload'
        OR (p - 'imageUrl' - 'gallery') IS DISTINCT FROM ((d->'payload') - 'imageUrl' - 'gallery')
        OR COALESCE(ev->>'permissionReference','')='' OR ev->>'permissionReference' IS DISTINCT FROM p->>'permissionReference'
        OR ev->>'sourceUrl' IS DISTINCT FROM p->>'sourceUrl'
        OR (ev->>'verifiedAt')::timestamptz>now() OR (ev->>'verifiedAt')::timestamptz<now()-interval '7 days'
        OR (ev->>'reviewExpiresAt')::timestamptz<=now() OR (p->>'expiresAt')::timestamptz<=now()
        OR NOT COALESCE((p->>'available')::boolean,false) OR NOT COALESCE((p->>'imageRightsConfirmed')::boolean,false)
        OR NOT admin_private.url_matches(p->>'sourceUrl',domains) OR NOT admin_private.url_matches(p->>'destinationUrl',domains)
        OR NOT COALESCE((ev->'checkedConditions'->>'priceChecked')::boolean,false)
        OR NOT COALESCE((ev->'checkedConditions'->>'storeAndVariantChecked')::boolean,false)
        OR NOT COALESCE((ev->'checkedConditions'->>'availabilityChecked')::boolean,false)
        OR NOT COALESCE((ev->'checkedConditions'->>'destinationLinkChecked')::boolean,false)
        OR NOT COALESCE((ev->'checkedConditions'->>'imageRightsChecked')::boolean,false)
        OR NOT COALESCE((ev->'checkedConditions'->>'validityChecked')::boolean,false)
        OR (p->>'originalPrice' IS NOT NULL AND NOT COALESCE((ev->'checkedConditions'->>'referencePriceChecked')::boolean,false))
        OR (COALESCE((p->>'couponRequired')::boolean,false) AND NOT COALESCE((ev->'checkedConditions'->>'couponTermsChecked')::boolean,false))
      THEN RAISE EXCEPTION 'PUBLICATION_REVIEW_REQUIRED'; END IF;
      IF COALESCE(p->>'affiliateUrl','')<>'' AND NOT admin_private.url_matches(p->>'affiliateUrl',domains || ARRAY(SELECT jsonb_array_elements_text(COALESCE(st->'affiliateDomains','[]')))) THEN RAISE EXCEPTION 'AFFILIATE_HOST_NOT_ALLOWED'; END IF;
      review_limit:=LEAST((ev->>'reviewExpiresAt')::timestamptz,(ev->>'verifiedAt')::timestamptz+interval '7 days');
    ELSE review_limit:=NULL; END IF;
    INSERT INTO public.products(id,slug,name,description,image_url,store_id,category_id,original_price,current_price,destination_url,source_url,affiliate_url,featured,available,status,published_at,verified_at,expires_at,gallery,highlights,terms,updated_at,public_version,archived_at,catalog_product_id,product_type,price_mode,review_until,free_offer_kind)
    VALUES(x->>'id',x->>'slug',p->>'name',p->>'description',p->>'imageUrl',p->>'storeId',p->>'categoryId',(p->>'originalPrice')::numeric,(p->>'currentPrice')::numeric,p->>'destinationUrl',p->>'sourceUrl',NULLIF(p->>'affiliateUrl',''),(p->>'featured')::boolean,(p->>'available')::boolean,CASE WHEN x->>'status'='published' THEN 'published' ELSE 'paused' END,(x->>'publishedAt')::timestamptz,NULLIF(x->>'verifiedAt','')::timestamptz,(x->>'expiresAt')::timestamptz,ARRAY(SELECT jsonb_array_elements_text(p->'gallery')),ARRAY(SELECT jsonb_array_elements_text(p->'highlights')),p->>'terms',now(),(x->>'publicVersion')::integer,NULLIF(x->>'archivedAt','')::timestamptz,x->>'catalogProductId',p->>'productType',p->>'priceMode',review_limit,p->>'freeOfferKind')
    ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,description=EXCLUDED.description,image_url=EXCLUDED.image_url,store_id=EXCLUDED.store_id,category_id=EXCLUDED.category_id,original_price=EXCLUDED.original_price,current_price=EXCLUDED.current_price,destination_url=EXCLUDED.destination_url,source_url=EXCLUDED.source_url,affiliate_url=EXCLUDED.affiliate_url,featured=EXCLUDED.featured,available=EXCLUDED.available,status=EXCLUDED.status,published_at=EXCLUDED.published_at,verified_at=EXCLUDED.verified_at,expires_at=EXCLUDED.expires_at,gallery=EXCLUDED.gallery,highlights=EXCLUDED.highlights,terms=EXCLUDED.terms,updated_at=EXCLUDED.updated_at,public_version=EXCLUDED.public_version,archived_at=EXCLUDED.archived_at,catalog_product_id=EXCLUDED.catalog_product_id,product_type=EXCLUDED.product_type,price_mode=EXCLUDED.price_mode,review_until=EXCLUDED.review_until,free_offer_kind=EXCLUDED.free_offer_kind;
  END LOOP;
  FOR x IN SELECT value FROM jsonb_array_elements(p_state->'coupons') LOOP
    SELECT value INTO old FROM jsonb_array_elements(COALESCE(s.data->'coupons','[]')) WHERE value->>'id'=x->>'id';
    IF old=x THEN CONTINUE; END IF;
    IF s.data IS NULL AND EXISTS(SELECT 1 FROM public.coupons WHERE id=x->>'id' AND public_version=(x->>'publicVersion')::integer) THEN CONTINUE; END IF;
    IF r<>'owner' THEN
      IF x->>'status'='published' OR old->>'status'='published' THEN RAISE EXCEPTION 'OWNER_REQUIRED'; END IF;
      CONTINUE;
    END IF;
    IF x->>'status'='draft' THEN
      IF old->>'status'='published' THEN RAISE EXCEPTION 'USE_PRIVATE_COUPON_REVISION'; END IF;
      CONTINUE;
    END IF;
    SELECT public_version INTO db_version FROM public.coupons WHERE id=x->>'id' FOR UPDATE;
    IF old IS NULL AND db_version IS NOT NULL THEN RAISE EXCEPTION 'PUBLIC_VERSION_CONFLICT'; END IF;
    IF old IS NOT NULL AND old->>'status' IN ('published','paused','archived') AND db_version IS DISTINCT FROM (old->>'publicVersion')::integer THEN RAISE EXCEPTION 'PUBLIC_VERSION_CONFLICT'; END IF;
    IF old IS NOT NULL AND (x->>'publicVersion')::integer<=(old->>'publicVersion')::integer THEN RAISE EXCEPTION 'INVALID_PUBLIC_VERSION'; END IF;
    SELECT value INTO st FROM jsonb_array_elements(p_state->'stores') WHERE value->>'id'=x->>'storeId' AND (value->>'active')::boolean;
    domains:=ARRAY(SELECT jsonb_array_elements_text(st->'domains'));
    IF x->>'status'='published' AND (st IS NULL OR NOT admin_private.url_matches(x->>'sourceUrl',domains) OR NOT admin_private.url_matches(x->>'destinationUrl',domains)) THEN RAISE EXCEPTION 'COUPON_HOST_NOT_ALLOWED'; END IF;
    IF x->>'status'='published' AND (
      st IS NULL OR COALESCE(x->>'permissionReference','')='' OR x->'validationSnapshot' IS DISTINCT FROM jsonb_build_object(
        'storeId',x->'storeId','title',x->'title','description',x->'description','code',x->'code',
        'isAutomaticOffer',x->'isAutomaticOffer','discountType',x->'discountType','discountValue',x->'discountValue',
        'minimumPurchase',x->'minimumPurchase','expiresAt',x->'expiresAt','terms',x->'terms',
        'destinationUrl',x->'destinationUrl','sourceUrl',x->'sourceUrl','permissionReference',x->'permissionReference'
      ) OR (x->>'expiresAt')::timestamptz<=now() OR x->>'validatedAt' IS NULL
      OR (x->>'validatedAt')::timestamptz>now() OR (x->>'validatedAt')::timestamptz<now()-interval '7 days'
      OR (x->>'isAutomaticOffer')::boolean IS FALSE AND COALESCE(trim(x->>'code'),'')=''
      OR x->>'discountType' NOT IN ('percentage','fixed','shipping','special')
      OR x->>'discountType' IN ('percentage','fixed') AND COALESCE((x->>'discountValue')::numeric,0)<=0
      OR x->>'discountType'='percentage' AND (x->>'discountValue')::numeric>100
      OR x->>'discountType' IN ('shipping','special') AND COALESCE((x->>'discountValue')::numeric,0)<>0
    ) THEN RAISE EXCEPTION 'COUPON_REVIEW_REQUIRED'; END IF;
    INSERT INTO public.coupons(id,slug,store_id,title,description,code,discount_type,discount_value,minimum_purchase,expires_at,validated_at,terms,destination_url,source_url,status,published_at,public_version,archived_at,review_until)
    VALUES(x->>'id',x->>'slug',x->>'storeId',x->>'title',x->>'description',NULLIF(x->>'code',''),x->>'discountType',(x->>'discountValue')::numeric,(x->>'minimumPurchase')::numeric,(x->>'expiresAt')::timestamptz,NULLIF(x->>'validatedAt','')::timestamptz,x->>'terms',x->>'destinationUrl',x->>'sourceUrl',CASE WHEN x->>'status'='published' THEN 'published' ELSE 'paused' END,CASE WHEN x->>'status'='published' THEN now() ELSE NULL END,(x->>'publicVersion')::integer,CASE WHEN x->>'status'='archived' THEN now() ELSE NULL END,NULLIF(x->>'validatedAt','')::timestamptz+interval '7 days')
    ON CONFLICT(id) DO UPDATE SET title=EXCLUDED.title,description=EXCLUDED.description,code=EXCLUDED.code,discount_type=EXCLUDED.discount_type,discount_value=EXCLUDED.discount_value,minimum_purchase=EXCLUDED.minimum_purchase,expires_at=EXCLUDED.expires_at,validated_at=EXCLUDED.validated_at,terms=EXCLUDED.terms,destination_url=EXCLUDED.destination_url,source_url=EXCLUDED.source_url,status=EXCLUDED.status,published_at=EXCLUDED.published_at,public_version=EXCLUDED.public_version,archived_at=EXCLUDED.archived_at,review_until=EXCLUDED.review_until;
  END LOOP;
  UPDATE admin_private.workspace SET data=p_state,revision=s.revision+1,updated_at=now() WHERE singleton;
  RETURN s.revision+1;
END $$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA admin_private FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.admin_load_workspace(uuid),public.admin_commit_workspace(uuid,bigint,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.admin_load_workspace(uuid),public.admin_commit_workspace(uuid,bigint,jsonb) TO service_role;

-- These private editorial limits apply even when no scheduled task is running.
DROP POLICY IF EXISTS products_published_current_read ON public.products;
CREATE POLICY products_published_current_read ON public.products FOR SELECT TO anon,authenticated USING(
  status='published' AND available AND published_at<=now() AND verified_at<=now() AND verified_at>=now()-interval '7 days' AND expires_at>now()
  AND (review_until IS NULL OR review_until>now()) AND archived_at IS NULL
  AND EXISTS(SELECT 1 FROM public.stores s WHERE s.id=products.store_id AND s.active)
  AND EXISTS(SELECT 1 FROM public.categories c WHERE c.id=products.category_id AND c.active)
);
DROP POLICY IF EXISTS coupons_published_current_read ON public.coupons;
CREATE POLICY coupons_published_current_read ON public.coupons FOR SELECT TO anon,authenticated USING(
  status='published' AND published_at<=now() AND validated_at<=now() AND validated_at>=now()-interval '7 days' AND expires_at>now()
  AND (review_until IS NULL OR review_until>now()) AND archived_at IS NULL AND EXISTS(SELECT 1 FROM public.stores s WHERE s.id=coupons.store_id AND s.active)
);
COMMIT;
