-- Additive migration for the public blog (/blog) managed through /admin/blog.
-- Apply only after review to the authorized Supabase project, after db/admin-workspace.sql
-- and db/admin-workspace-authenticated-rpc.sql. Idempotent; contains no fake articles.
BEGIN;

CREATE TABLE IF NOT EXISTS public.blog_posts (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE CHECK (
    slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND length(slug) BETWEEN 3 AND 120
  ),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 180),
  excerpt text NOT NULL DEFAULT '' CHECK (length(excerpt) <= 360),
  content_markdown text NOT NULL DEFAULT '' CHECK (length(content_markdown) <= 50000),
  category text NOT NULL CHECK (
    category IN (
      'comprar-melhor',
      'cupons-e-descontos',
      'economia-no-dia-a-dia',
      'seguranca-nas-compras'
    )
  ),
  tags text[] NOT NULL DEFAULT '{}',
  cover_image_url text CHECK (
    cover_image_url IS NULL
    OR cover_image_url ~ '^(https://[^/@:[:space:]]+(/|$)|/[^/\\[:space:]])'
  ),
  cover_image_alt text NOT NULL DEFAULT '' CHECK (length(cover_image_alt) <= 240),
  author_name text NOT NULL DEFAULT '' CHECK (length(author_name) <= 100),
  seo_title text CHECK (seo_title IS NULL OR length(seo_title) <= 120),
  seo_description text CHECK (seo_description IS NULL OR length(seo_description) <= 200),
  featured boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  reading_time_minutes integer NOT NULL DEFAULT 1 CHECK (reading_time_minutes >= 0),
  public_version integer NOT NULL DEFAULT 1 CHECK (public_version >= 1),
  published_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT blog_posts_publish_readiness CHECK (
    status <> 'published'
    OR (
      published_at IS NOT NULL
      AND archived_at IS NULL
      AND length(trim(title)) >= 6
      AND length(trim(excerpt)) >= 20
      AND length(trim(content_markdown)) >= 60
      AND length(trim(author_name)) >= 2
      AND (cover_image_url IS NULL OR length(trim(cover_image_alt)) >= 4)
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_blog_posts_published_at
  ON public.blog_posts (published_at DESC)
  WHERE status = 'published' AND archived_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_blog_posts_category
  ON public.blog_posts (category)
  WHERE status = 'published' AND archived_at IS NULL;

ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.blog_posts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.blog_posts TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.blog_posts TO service_role;

DROP POLICY IF EXISTS blog_posts_published_public_read ON public.blog_posts;
CREATE POLICY blog_posts_published_public_read ON public.blog_posts
  FOR SELECT TO anon, authenticated
  USING (
    status = 'published'
    AND published_at IS NOT NULL
    AND published_at <= now()
    AND archived_at IS NULL
  );

-- Extend transactional workspace commit to synchronize published/archived/unpublished blog posts
-- atomically while preserving every existing catalog, coupon, role and audit invariant.
CREATE OR REPLACE FUNCTION public.admin_commit_workspace(p_actor uuid,p_expected_revision bigint,p_state jsonb) RETURNS bigint
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE s admin_private.workspace%ROWTYPE; r text; x jsonb; p jsonb; old jsonb; d jsonb; ev jsonb; st jsonb; review_limit timestamptz; domains text[]; entity text; db_version integer; cover_url text;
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
  -- Published or previously published blog posts must be archived rather than hard-deleted.
  FOR x IN SELECT value FROM jsonb_array_elements(COALESCE(s.data->'blogPosts','[]')) LOOP
    IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(COALESCE(p_state->'blogPosts','[]')) v WHERE v->>'id'=x->>'id') THEN
      IF x->>'status' IN ('published','archived') OR NULLIF(COALESCE(x->>'publishedAt',''),'') IS NOT NULL THEN
        RAISE EXCEPTION 'ARCHIVE_INSTEAD_OF_DELETE';
      END IF;
    END IF;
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
  FOR x IN SELECT value FROM jsonb_array_elements(COALESCE(p_state->'blogPosts','[]')) LOOP
    SELECT value INTO old FROM jsonb_array_elements(COALESCE(s.data->'blogPosts','[]')) WHERE value->>'id'=x->>'id';
    IF old=x THEN CONTINUE; END IF;
    IF s.data IS NULL AND EXISTS(SELECT 1 FROM public.blog_posts WHERE id=x->>'id' AND public_version=(x->>'version')::integer) THEN CONTINUE; END IF;
    IF r<>'owner' THEN
      IF x->>'status' IN ('published','archived')
        OR old->>'status' IN ('published','archived')
        OR NULLIF(COALESCE(old->>'publishedAt',''),'') IS NOT NULL THEN
        RAISE EXCEPTION 'OWNER_REQUIRED';
      END IF;
      CONTINUE;
    END IF;
    IF x->>'status'='draft' AND (old IS NULL OR (old->>'status'='draft' AND NULLIF(COALESCE(old->>'publishedAt',''),'') IS NULL)) THEN
      CONTINUE;
    END IF;
    SELECT public_version INTO db_version FROM public.blog_posts WHERE id=x->>'id' FOR UPDATE;
    IF old IS NULL AND db_version IS NOT NULL THEN RAISE EXCEPTION 'PUBLIC_VERSION_CONFLICT'; END IF;
    IF old IS NOT NULL AND db_version IS NOT NULL AND db_version IS DISTINCT FROM (old->>'version')::integer THEN RAISE EXCEPTION 'PUBLIC_VERSION_CONFLICT'; END IF;
    IF old IS NOT NULL AND (x->>'version')::integer<=(old->>'version')::integer THEN RAISE EXCEPTION 'INVALID_PUBLIC_VERSION'; END IF;
    cover_url:=NULLIF(trim(COALESCE(x->>'coverImageUrl','')),'');
    IF x->>'status'='published' AND (
      COALESCE(x->>'slug','') !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
      OR length(COALESCE(x->>'slug','')) < 3
      OR length(trim(COALESCE(x->>'title',''))) < 6
      OR length(trim(COALESCE(x->>'excerpt',''))) < 20
      OR length(trim(COALESCE(x->>'contentMarkdown',''))) < 60
      OR length(trim(COALESCE(x->>'authorName',''))) < 2
      OR NULLIF(COALESCE(x->>'publishedAt',''),'') IS NULL
      OR (cover_url IS NOT NULL AND (cover_url !~ '^(https://[^/@:[:space:]]+(/|$)|/[^/\\[:space:]])' OR length(trim(COALESCE(x->>'coverImageAlt',''))) < 4))
    ) THEN RAISE EXCEPTION 'BLOG_POST_INCOMPLETE'; END IF;
    INSERT INTO public.blog_posts(
      id,slug,title,excerpt,content_markdown,category,tags,cover_image_url,cover_image_alt,
      author_name,seo_title,seo_description,featured,status,reading_time_minutes,
      public_version,published_at,archived_at,created_at,updated_at
    ) VALUES (
      x->>'id',
      x->>'slug',
      trim(x->>'title'),
      trim(COALESCE(x->>'excerpt','')),
      COALESCE(x->>'contentMarkdown',''),
      x->>'category',
      ARRAY(SELECT jsonb_array_elements_text(COALESCE(x->'tags','[]'))),
      cover_url,
      trim(COALESCE(x->>'coverImageAlt','')),
      trim(COALESCE(x->>'authorName','')),
      NULLIF(trim(COALESCE(x->>'seoTitle','')),''),
      NULLIF(trim(COALESCE(x->>'seoDescription','')),''),
      COALESCE((x->>'featured')::boolean,false),
      x->>'status',
      GREATEST(0,COALESCE((x->>'readingTimeMinutes')::integer,1)),
      (x->>'version')::integer,
      NULLIF(COALESCE(x->>'publishedAt',''),'')::timestamptz,
      NULLIF(COALESCE(x->>'archivedAt',''),'')::timestamptz,
      COALESCE(NULLIF(COALESCE(x->>'createdAt',''),'')::timestamptz,now()),
      now()
    ) ON CONFLICT(id) DO UPDATE SET
      slug=EXCLUDED.slug,
      title=EXCLUDED.title,
      excerpt=EXCLUDED.excerpt,
      content_markdown=EXCLUDED.content_markdown,
      category=EXCLUDED.category,
      tags=EXCLUDED.tags,
      cover_image_url=EXCLUDED.cover_image_url,
      cover_image_alt=EXCLUDED.cover_image_alt,
      author_name=EXCLUDED.author_name,
      seo_title=EXCLUDED.seo_title,
      seo_description=EXCLUDED.seo_description,
      featured=EXCLUDED.featured,
      status=EXCLUDED.status,
      reading_time_minutes=EXCLUDED.reading_time_minutes,
      public_version=EXCLUDED.public_version,
      published_at=EXCLUDED.published_at,
      archived_at=EXCLUDED.archived_at,
      updated_at=EXCLUDED.updated_at;
  END LOOP;
  UPDATE admin_private.workspace SET data=p_state,revision=s.revision+1,updated_at=now() WHERE singleton;
  RETURN s.revision+1;
END $$;

REVOKE ALL ON FUNCTION public.admin_commit_workspace(uuid,bigint,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.admin_commit_workspace(uuid,bigint,jsonb) TO service_role;

COMMIT;
