-- =============================================================================
-- TOLISOAPP / ECONOMIZAI — CENTRAL INTELIGENTE DE OPERAÇÕES (MIGRATION ADITIVA)
-- =============================================================================
-- Migration 100% aditiva e idempotente.
-- NÃO recria tabelas públicas existentes (`stores`, `categories`, `products`, `coupons`).
-- NÃO remove ou altera IDs/slugs públicos, favoritos (`user_favorites`) ou histórico (`user_recent_views`).
-- Aplicar SOMENTE após autorização explícita no projeto Supabase independente (`rgheplnxfngudbezgykg`).
-- =============================================================================

BEGIN;

-- 1. Colunas aditivas nas projeções públicas (preservando dados e contratos)
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS public_version integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS archived_at timestamptz,
  ADD COLUMN IF NOT EXISTS catalog_product_id text,
  ADD COLUMN IF NOT EXISTS product_type text NOT NULL DEFAULT 'physical',
  ADD COLUMN IF NOT EXISTS price_mode text NOT NULL DEFAULT 'paid',
  ADD COLUMN IF NOT EXISTS free_offer_kind text,
  ADD COLUMN IF NOT EXISTS coupon_required boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS coupon_code_hint text;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'products_price_positive' AND conrelid = 'public.products'::regclass
  ) THEN
    ALTER TABLE public.products DROP CONSTRAINT products_price_positive;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'products_price_valid' AND conrelid = 'public.products'::regclass
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_price_valid CHECK (
        (price_mode = 'free' AND current_price = 0 AND original_price >= 0)
        OR (price_mode <> 'free' AND current_price > 0 AND original_price >= current_price)
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'products_type_allowed' AND conrelid = 'public.products'::regclass
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_type_allowed CHECK (
        product_type IN ('physical', 'digital', 'subscription', 'free')
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'products_price_mode_allowed' AND conrelid = 'public.products'::regclass
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_price_mode_allowed CHECK (
        price_mode IN ('paid', 'free')
      );
  END IF;
END $$;

ALTER TABLE public.coupons
  ADD COLUMN IF NOT EXISTS public_version integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS archived_at timestamptz,
  ADD COLUMN IF NOT EXISTS code text;

-- 2. Operadores administrativos (RBAC no banco; sem autopromoção na UI)
CREATE TABLE IF NOT EXISTS public.catalog_operators (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL,
  display_name text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT catalog_operators_role_allowed CHECK (role IN ('owner', 'editor'))
);

-- 3. Produto canônico (separação limpa entre produto base e oferta comercial por loja)
CREATE TABLE IF NOT EXISTS public.catalog_products (
  id text PRIMARY KEY,
  normalized_key text NOT NULL UNIQUE,
  canonical_name text NOT NULL,
  brand text NOT NULL DEFAULT '',
  model text NOT NULL DEFAULT '',
  gtin_ean text,
  product_type text NOT NULL DEFAULT 'physical',
  default_category_id text REFERENCES public.categories(id),
  base_description text NOT NULL DEFAULT '',
  base_image_url text,
  gallery text[] NOT NULL DEFAULT '{}',
  tags text[] NOT NULL DEFAULT '{}',
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT catalog_products_type_allowed CHECK (
    product_type IN ('physical', 'digital', 'subscription', 'free')
  )
);

-- 4. Central de captura e fila persistente de processamento
CREATE TABLE IF NOT EXISTS public.catalog_capture_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid,
  input_kind text NOT NULL,
  raw_input text NOT NULL,
  normalized_url text,
  canonical_url text,
  detected_store_id text REFERENCES public.stores(id),
  external_id text,
  status text NOT NULL DEFAULT 'queued',
  extraction_method text,
  extracted_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  field_provenance jsonb NOT NULL DEFAULT '{}'::jsonb,
  field_conflicts jsonb NOT NULL DEFAULT '[]'::jsonb,
  duplicate_matches jsonb NOT NULL DEFAULT '[]'::jsonb,
  error_code text,
  error_message text,
  attempts integer NOT NULL DEFAULT 0,
  draft_id uuid,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  CONSTRAINT catalog_capture_kind_allowed CHECK (
    input_kind IN ('single_url', 'multi_url', 'promo_text', 'manual', 'reuse_product')
  ),
  CONSTRAINT catalog_capture_status_allowed CHECK (
    status IN (
      'queued',
      'processing',
      'ready_for_review',
      'partial',
      'duplicate_detected',
      'failed',
      'promoted',
      'discarded'
    )
  )
);

CREATE INDEX IF NOT EXISTS catalog_capture_status_idx
  ON public.catalog_capture_items(status, created_at DESC);
CREATE INDEX IF NOT EXISTS catalog_capture_canonical_url_idx
  ON public.catalog_capture_items(canonical_url) WHERE canonical_url IS NOT NULL;

-- 5. Rascunhos editoriais privados (isolados da vitrine pública)
CREATE TABLE IF NOT EXISTS public.catalog_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL,
  public_id text,
  catalog_product_id text REFERENCES public.catalog_products(id),
  schema_version integer NOT NULL DEFAULT 1,
  version integer NOT NULL DEFAULT 1,
  base_public_version integer,
  status text NOT NULL DEFAULT 'draft',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  field_provenance jsonb NOT NULL DEFAULT '{}'::jsonb,
  field_conflicts jsonb NOT NULL DEFAULT '[]'::jsonb,
  author_id uuid NOT NULL REFERENCES auth.users(id),
  updated_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT catalog_drafts_entity_allowed CHECK (entity_type IN ('product', 'coupon')),
  CONSTRAINT catalog_drafts_status_allowed CHECK (
    status IN ('draft', 'ready_for_review', 'reviewed', 'published', 'archived')
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS catalog_drafts_one_active_per_public_idx
  ON public.catalog_drafts(entity_type, public_id)
  WHERE public_id IS NOT NULL AND status <> 'archived';
CREATE INDEX IF NOT EXISTS catalog_drafts_updated_idx
  ON public.catalog_drafts(entity_type, status, updated_at DESC);

-- 6. Evidência de conferência humana vinculada à versão exata do rascunho
CREATE TABLE IF NOT EXISTS public.catalog_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  draft_id uuid NOT NULL REFERENCES public.catalog_drafts(id) ON DELETE CASCADE,
  draft_version integer NOT NULL,
  source_url text NOT NULL,
  permission_reference text NOT NULL DEFAULT '',
  checked_conditions jsonb NOT NULL DEFAULT '{}'::jsonb,
  notes text NOT NULL DEFAULT '',
  reviewer_id uuid NOT NULL REFERENCES auth.users(id),
  verified_at timestamptz NOT NULL DEFAULT now(),
  review_expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  UNIQUE (draft_id, draft_version)
);

-- 7. Trilha de auditoria append-only
CREATE TABLE IF NOT EXISTS public.catalog_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL REFERENCES auth.users(id),
  actor_role text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  draft_version integer,
  public_version integer,
  action text NOT NULL,
  reason text NOT NULL DEFAULT '',
  diff_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  request_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS catalog_events_created_idx
  ON public.catalog_events(created_at DESC);
CREATE INDEX IF NOT EXISTS catalog_events_entity_idx
  ON public.catalog_events(entity_type, entity_id, created_at DESC);

-- 8. Controle de idempotência para operações críticas
CREATE TABLE IF NOT EXISTS public.catalog_idempotency (
  actor_id uuid NOT NULL REFERENCES auth.users(id),
  operation text NOT NULL,
  request_id text NOT NULL,
  payload_hash text NOT NULL,
  response_json jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (actor_id, operation, request_id)
);

-- 9. Biblioteca de mídia autorizada
CREATE TABLE IF NOT EXISTS public.catalog_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  draft_id uuid REFERENCES public.catalog_drafts(id) ON DELETE SET NULL,
  object_path text NOT NULL,
  public_url text,
  mime_type text NOT NULL,
  byte_size integer NOT NULL,
  width integer,
  height integer,
  alt_text text NOT NULL DEFAULT '',
  source_origin text NOT NULL DEFAULT 'upload',
  license_confirmed boolean NOT NULL DEFAULT false,
  uploaded_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT catalog_media_mime_allowed CHECK (
    mime_type IN ('image/jpeg', 'image/png', 'image/webp')
  ),
  CONSTRAINT catalog_media_size_limit CHECK (byte_size > 0 AND byte_size <= 5242880)
);

-- 10. Isolamento e privilégios mínimos em todas as tabelas privadas
ALTER TABLE public.catalog_operators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_capture_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_idempotency ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_media ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON
  public.catalog_operators,
  public.catalog_products,
  public.catalog_capture_items,
  public.catalog_drafts,
  public.catalog_evidence,
  public.catalog_events,
  public.catalog_idempotency,
  public.catalog_media
FROM PUBLIC, anon, authenticated;

-- Helper interno de verificação de papel administrativo
CREATE OR REPLACE FUNCTION public.is_active_catalog_operator(required_role text DEFAULT NULL)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.catalog_operators op
    WHERE op.user_id = auth.uid()
      AND op.active = true
      AND (
        required_role IS NULL
        OR op.role = required_role
        OR (required_role = 'editor' AND op.role = 'owner')
      )
  );
$$;

REVOKE ALL ON FUNCTION public.is_active_catalog_operator(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_catalog_operator(text) TO authenticated;

-- Permissões seletivas para operadores ativos via RLS (nunca para visitantes ou usuários comuns)
GRANT SELECT ON public.catalog_operators TO authenticated;
GRANT SELECT, INSERT, UPDATE ON
  public.catalog_products,
  public.catalog_capture_items,
  public.catalog_drafts,
  public.catalog_media
TO authenticated;
GRANT SELECT ON public.catalog_evidence, public.catalog_events TO authenticated;

DROP POLICY IF EXISTS catalog_operators_self_read ON public.catalog_operators;
CREATE POLICY catalog_operators_self_read ON public.catalog_operators
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() AND active = true);

DROP POLICY IF EXISTS catalog_products_operator_all ON public.catalog_products;
CREATE POLICY catalog_products_operator_all ON public.catalog_products
  FOR ALL TO authenticated
  USING (public.is_active_catalog_operator('editor'))
  WITH CHECK (public.is_active_catalog_operator('editor'));

DROP POLICY IF EXISTS catalog_capture_operator_all ON public.catalog_capture_items;
CREATE POLICY catalog_capture_operator_all ON public.catalog_capture_items
  FOR ALL TO authenticated
  USING (public.is_active_catalog_operator('editor'))
  WITH CHECK (public.is_active_catalog_operator('editor'));

DROP POLICY IF EXISTS catalog_drafts_operator_all ON public.catalog_drafts;
CREATE POLICY catalog_drafts_operator_all ON public.catalog_drafts
  FOR ALL TO authenticated
  USING (public.is_active_catalog_operator('editor'))
  WITH CHECK (public.is_active_catalog_operator('editor'));

DROP POLICY IF EXISTS catalog_evidence_operator_read ON public.catalog_evidence;
CREATE POLICY catalog_evidence_operator_read ON public.catalog_evidence
  FOR SELECT TO authenticated
  USING (public.is_active_catalog_operator('editor'));

DROP POLICY IF EXISTS catalog_events_operator_read ON public.catalog_events;
CREATE POLICY catalog_events_operator_read ON public.catalog_events
  FOR SELECT TO authenticated
  USING (public.is_active_catalog_operator('editor'));

DROP POLICY IF EXISTS catalog_media_operator_all ON public.catalog_media;
CREATE POLICY catalog_media_operator_all ON public.catalog_media
  FOR ALL TO authenticated
  USING (public.is_active_catalog_operator('editor'))
  WITH CHECK (public.is_active_catalog_operator('editor'));

-- 11. RPCs transacionais endurecidas (único caminho autorizado para revisão e projeção pública)
CREATE OR REPLACE FUNCTION public.admin_review_draft(
  p_draft_id uuid,
  p_expected_version integer,
  p_source_url text,
  p_permission_ref text,
  p_checks jsonb,
  p_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
  v_draft public.catalog_drafts%ROWTYPE;
  v_now timestamptz := now();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED';
  END IF;

  SELECT role INTO v_role
  FROM public.catalog_operators
  WHERE user_id = v_uid AND active = true;

  IF v_role IS NULL THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  SELECT * INTO v_draft
  FROM public.catalog_drafts
  WHERE id = p_draft_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND';
  END IF;

  IF v_draft.version <> p_expected_version THEN
    RAISE EXCEPTION 'VERSION_CONFLICT';
  END IF;

  INSERT INTO public.catalog_evidence (
    draft_id, draft_version, source_url, permission_reference,
    checked_conditions, notes, reviewer_id, verified_at, review_expires_at
  )
  VALUES (
    p_draft_id, v_draft.version, p_source_url, COALESCE(p_permission_ref, ''),
    COALESCE(p_checks, '{}'::jsonb), COALESCE(p_notes, ''), v_uid, v_now, v_now + interval '7 days'
  )
  ON CONFLICT (draft_id, draft_version)
  DO UPDATE SET
    source_url = EXCLUDED.source_url,
    permission_reference = EXCLUDED.permission_reference,
    checked_conditions = EXCLUDED.checked_conditions,
    notes = EXCLUDED.notes,
    reviewer_id = EXCLUDED.reviewer_id,
    verified_at = EXCLUDED.verified_at,
    review_expires_at = EXCLUDED.review_expires_at;

  UPDATE public.catalog_drafts
  SET status = 'reviewed', updated_by = v_uid, updated_at = v_now
  WHERE id = p_draft_id;

  INSERT INTO public.catalog_events (
    actor_id, actor_role, entity_type, entity_id, draft_version, action, reason, diff_json
  )
  VALUES (
    v_uid, v_role, v_draft.entity_type, COALESCE(v_draft.public_id, p_draft_id::text),
    v_draft.version, 'review_confirmed', COALESCE(p_notes, ''),
    jsonb_build_object('source_url', p_source_url, 'verified_at', v_now)
  );

  RETURN jsonb_build_object(
    'ok', true,
    'draft_id', p_draft_id,
    'draft_version', v_draft.version,
    'verified_at', v_now
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_publish_product_draft(
  p_draft_id uuid,
  p_expected_draft_version integer,
  p_expected_public_version integer,
  p_request_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
  v_draft public.catalog_drafts%ROWTYPE;
  v_evidence public.catalog_evidence%ROWTYPE;
  v_existing public.products%ROWTYPE;
  v_now timestamptz := now();
  v_payload jsonb;
  v_public_id text;
  v_slug text;
  v_next_public_version integer;
  v_idem public.catalog_idempotency%ROWTYPE;
  v_hash text;
  v_result jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED';
  END IF;

  SELECT role INTO v_role
  FROM public.catalog_operators
  WHERE user_id = v_uid AND active = true;

  IF v_role <> 'owner' THEN
    RAISE EXCEPTION 'FORBIDDEN_OWNER_REQUIRED';
  END IF;

  v_hash := md5(p_draft_id::text || ':' || p_expected_draft_version::text || ':' || COALESCE(p_expected_public_version::text, 'new'));

  SELECT * INTO v_idem
  FROM public.catalog_idempotency
  WHERE actor_id = v_uid AND operation = 'publish_product' AND request_id = p_request_id;

  IF FOUND THEN
    IF v_idem.payload_hash = v_hash THEN
      RETURN v_idem.response_json;
    END IF;
    RAISE EXCEPTION 'IDEMPOTENCY_CONFLICT';
  END IF;

  SELECT * INTO v_draft
  FROM public.catalog_drafts
  WHERE id = p_draft_id AND entity_type = 'product'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND';
  END IF;

  IF v_draft.version <> p_expected_draft_version THEN
    RAISE EXCEPTION 'DRAFT_VERSION_CONFLICT';
  END IF;

  SELECT * INTO v_evidence
  FROM public.catalog_evidence
  WHERE draft_id = p_draft_id AND draft_version = v_draft.version;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'REVIEW_REQUIRED';
  END IF;

  IF v_evidence.review_expires_at <= v_now THEN
    RAISE EXCEPTION 'REVIEW_EXPIRED';
  END IF;

  v_payload := v_draft.payload;
  v_public_id := COALESCE(v_draft.public_id, v_payload->>'publicId', 'prd_' || replace(gen_random_uuid()::text, '-', ''));
  v_slug := v_payload->>'slug';

  SELECT * INTO v_existing
  FROM public.products
  WHERE id = v_public_id
  FOR UPDATE;

  IF FOUND THEN
    IF p_expected_public_version IS NOT NULL AND v_existing.public_version <> p_expected_public_version THEN
      RAISE EXCEPTION 'PUBLIC_VERSION_CONFLICT';
    END IF;
    -- Preserva slug publicado para não quebrar links/favoritos/histórico
    v_slug := v_existing.slug;
    v_next_public_version := v_existing.public_version + 1;

    UPDATE public.products
    SET
      name = v_payload->>'name',
      description = COALESCE(v_payload->>'description', ''),
      image_url = v_payload->>'imageUrl',
      store_id = v_payload->>'storeId',
      category_id = v_payload->>'categoryId',
      original_price = (v_payload->>'originalPrice')::numeric(12,2),
      current_price = (v_payload->>'currentPrice')::numeric(12,2),
      destination_url = v_payload->>'destinationUrl',
      source_url = v_payload->>'sourceUrl',
      affiliate_url = NULLIF(v_payload->>'affiliateUrl', ''),
      featured = COALESCE((v_payload->>'featured')::boolean, false),
      available = COALESCE((v_payload->>'available')::boolean, true),
      status = 'published',
      published_at = COALESCE(v_existing.published_at, v_now),
      verified_at = v_evidence.verified_at,
      expires_at = (v_payload->>'expiresAt')::timestamptz,
      gallery = COALESCE(ARRAY(SELECT jsonb_array_elements_text(v_payload->'gallery')), '{}'),
      highlights = COALESCE(ARRAY(SELECT jsonb_array_elements_text(v_payload->'highlights')), '{}'),
      terms = COALESCE(v_payload->>'terms', ''),
      catalog_product_id = v_draft.catalog_product_id,
      product_type = COALESCE(v_payload->>'productType', 'physical'),
      price_mode = COALESCE(v_payload->>'priceMode', 'paid'),
      free_offer_kind = NULLIF(v_payload->>'freeOfferKind', ''),
      coupon_required = COALESCE((v_payload->>'couponRequired')::boolean, false),
      coupon_code_hint = NULLIF(v_payload->>'couponCodeHint', ''),
      archived_at = NULL,
      public_version = v_next_public_version,
      updated_at = v_now
    WHERE id = v_public_id;
  ELSE
    v_next_public_version := 1;
    INSERT INTO public.products (
      id, slug, name, description, image_url, store_id, category_id,
      original_price, current_price, destination_url, source_url, affiliate_url,
      featured, available, status, published_at, verified_at, expires_at,
      gallery, highlights, terms, catalog_product_id, product_type, price_mode,
      free_offer_kind, coupon_required, coupon_code_hint, public_version, updated_at
    )
    VALUES (
      v_public_id,
      v_slug,
      v_payload->>'name',
      COALESCE(v_payload->>'description', ''),
      v_payload->>'imageUrl',
      v_payload->>'storeId',
      v_payload->>'categoryId',
      (v_payload->>'originalPrice')::numeric(12,2),
      (v_payload->>'currentPrice')::numeric(12,2),
      v_payload->>'destinationUrl',
      v_payload->>'sourceUrl',
      NULLIF(v_payload->>'affiliateUrl', ''),
      COALESCE((v_payload->>'featured')::boolean, false),
      COALESCE((v_payload->>'available')::boolean, true),
      'published',
      v_now,
      v_evidence.verified_at,
      (v_payload->>'expiresAt')::timestamptz,
      COALESCE(ARRAY(SELECT jsonb_array_elements_text(v_payload->'gallery')), '{}'),
      COALESCE(ARRAY(SELECT jsonb_array_elements_text(v_payload->'highlights')), '{}'),
      COALESCE(v_payload->>'terms', ''),
      v_draft.catalog_product_id,
      COALESCE(v_payload->>'productType', 'physical'),
      COALESCE(v_payload->>'priceMode', 'paid'),
      NULLIF(v_payload->>'freeOfferKind', ''),
      COALESCE((v_payload->>'couponRequired')::boolean, false),
      NULLIF(v_payload->>'couponCodeHint', ''),
      v_next_public_version,
      v_now
    );
  END IF;

  UPDATE public.catalog_drafts
  SET
    public_id = v_public_id,
    base_public_version = v_next_public_version,
    status = 'published',
    updated_by = v_uid,
    updated_at = v_now
  WHERE id = p_draft_id;

  INSERT INTO public.catalog_events (
    actor_id, actor_role, entity_type, entity_id, draft_version, public_version, action, reason, diff_json, request_id
  )
  VALUES (
    v_uid, v_role, 'product', v_public_id, v_draft.version, v_next_public_version,
    'published', 'Publicação aprovada pelo operador',
    jsonb_build_object('slug', v_slug, 'currentPrice', v_payload->>'currentPrice'), p_request_id
  );

  v_result := jsonb_build_object(
    'ok', true,
    'public_id', v_public_id,
    'slug', v_slug,
    'public_version', v_next_public_version,
    'published_at', v_now
  );

  INSERT INTO public.catalog_idempotency (actor_id, operation, request_id, payload_hash, response_json)
  VALUES (v_uid, 'publish_product', p_request_id, v_hash, v_result);

  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_pause_or_archive_product(
  p_product_id text,
  p_expected_public_version integer,
  p_archive boolean,
  p_reason text,
  p_request_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
  v_existing public.products%ROWTYPE;
  v_now timestamptz := now();
  v_next_version integer;
  v_result jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED';
  END IF;

  SELECT role INTO v_role
  FROM public.catalog_operators
  WHERE user_id = v_uid AND active = true;

  IF v_role <> 'owner' THEN
    RAISE EXCEPTION 'FORBIDDEN_OWNER_REQUIRED';
  END IF;

  SELECT * INTO v_existing
  FROM public.products
  WHERE id = p_product_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND';
  END IF;

  IF v_existing.public_version <> p_expected_public_version THEN
    RAISE EXCEPTION 'PUBLIC_VERSION_CONFLICT';
  END IF;

  v_next_version := v_existing.public_version + 1;

  UPDATE public.products
  SET
    status = 'paused',
    archived_at = CASE WHEN p_archive THEN v_now ELSE archived_at END,
    public_version = v_next_version,
    updated_at = v_now
  WHERE id = p_product_id;

  INSERT INTO public.catalog_events (
    actor_id, actor_role, entity_type, entity_id, public_version, action, reason, request_id
  )
  VALUES (
    v_uid, v_role, 'product', p_product_id, v_next_version,
    CASE WHEN p_archive THEN 'archived' ELSE 'paused' END,
    COALESCE(p_reason, ''), p_request_id
  );

  v_result := jsonb_build_object(
    'ok', true,
    'public_id', p_product_id,
    'public_version', v_next_version,
    'status', 'paused',
    'archived', p_archive
  );

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_review_draft(uuid, integer, text, text, jsonb, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_draft(uuid, integer, text, text, jsonb, text) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_publish_product_draft(uuid, integer, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_publish_product_draft(uuid, integer, integer, text) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_pause_or_archive_product(text, integer, boolean, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_pause_or_archive_product(text, integer, boolean, text, text) TO authenticated;

COMMIT;
