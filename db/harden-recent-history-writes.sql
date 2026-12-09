-- Keep recent-history retention and timestamps under database control.
-- Apply to the independent pescaoferta.com Supabase project after account setup.
BEGIN;

REVOKE INSERT, UPDATE ON TABLE public.user_recent_views FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON TABLE public.user_recent_views TO authenticated;

DROP POLICY IF EXISTS recent_owner ON public.user_recent_views;
DROP POLICY IF EXISTS recent_owner_read ON public.user_recent_views;
DROP POLICY IF EXISTS recent_owner_delete ON public.user_recent_views;
CREATE POLICY recent_owner_read ON public.user_recent_views
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY recent_owner_delete ON public.user_recent_views
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE OR REPLACE FUNCTION public.record_recent_view(target_product_id text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_user_id uuid := auth.uid();
BEGIN
  IF current_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF target_product_id IS NULL OR NOT EXISTS (
    SELECT 1
    FROM public.products AS product
    JOIN public.stores AS store ON store.id = product.store_id AND store.active = true
    JOIN public.categories AS category ON category.id = product.category_id AND category.active = true
    WHERE product.id = target_product_id
      AND product.status = 'published'
      AND product.available = true
      AND product.published_at IS NOT NULL
      AND product.published_at <= now()
      AND product.verified_at <= now()
      AND product.verified_at >= now() - interval '7 days'
      AND product.expires_at > now()
  ) THEN RETURN; END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(current_user_id::text, 0)
  );
  INSERT INTO public.user_recent_views(user_id, product_id, viewed_at)
  VALUES (current_user_id, target_product_id, pg_catalog.clock_timestamp())
  ON CONFLICT (user_id, product_id)
    DO UPDATE SET viewed_at = EXCLUDED.viewed_at;
  DELETE FROM public.user_recent_views
  WHERE user_id = current_user_id AND product_id IN (
    SELECT product_id
    FROM public.user_recent_views
    WHERE user_id = current_user_id
    ORDER BY viewed_at DESC, product_id
    OFFSET 12
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.import_recent_views(target_product_ids text[])
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_user_id uuid := auth.uid();
  imported_count integer := 0;
  imported_at timestamptz;
BEGIN
  IF current_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF COALESCE(pg_catalog.cardinality(target_product_ids), 0) > 12 THEN
    RAISE EXCEPTION 'At most 12 history items can be imported';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(current_user_id::text, 0)
  );
  imported_at := pg_catalog.clock_timestamp();

  WITH requested AS (
    SELECT product_id, min(ordinal) AS sort_order
    FROM pg_catalog.unnest(COALESCE(target_product_ids, ARRAY[]::text[]))
      WITH ORDINALITY AS supplied(product_id, ordinal)
    WHERE product_id IS NOT NULL
    GROUP BY product_id
  ), visible_products AS (
    SELECT product.id AS product_id, requested.sort_order
    FROM requested
    JOIN public.products AS product ON product.id = requested.product_id
    JOIN public.stores AS store ON store.id = product.store_id AND store.active = true
    JOIN public.categories AS category ON category.id = product.category_id AND category.active = true
    WHERE product.status = 'published'
      AND product.available = true
      AND product.published_at IS NOT NULL
      AND product.published_at <= now()
      AND product.verified_at <= now()
      AND product.verified_at >= now() - interval '7 days'
      AND product.expires_at > now()
  ), imported AS (
    INSERT INTO public.user_recent_views(user_id, product_id, viewed_at)
    SELECT current_user_id, product_id, imported_at - sort_order * interval '1 millisecond'
    FROM visible_products
    ORDER BY sort_order
    ON CONFLICT (user_id, product_id)
      DO UPDATE SET viewed_at = EXCLUDED.viewed_at
    RETURNING product_id
  )
  SELECT pg_catalog.count(*)::integer INTO imported_count FROM imported;

  DELETE FROM public.user_recent_views
  WHERE user_id = current_user_id AND product_id IN (
    SELECT product_id
    FROM public.user_recent_views
    WHERE user_id = current_user_id
    ORDER BY viewed_at DESC, product_id
    OFFSET 12
  );
  RETURN imported_count;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.record_recent_view(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_recent_view(text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.import_recent_views(text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.import_recent_views(text[]) TO authenticated;

COMMIT;
