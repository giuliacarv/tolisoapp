-- Add after user-accounts.sql in the independent pescaoferta.com Supabase project.
-- Imports at most 12 currently public product ids previously kept in a guest browser.
BEGIN;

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
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF COALESCE(pg_catalog.cardinality(target_product_ids), 0) > 12 THEN
    RAISE EXCEPTION 'At most 12 history items can be imported';
  END IF;

  -- Shares the per-user lock with record_recent_view so import and pruning are atomic.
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
    SELECT current_user_id, product_id,
      imported_at - (sort_order - 1) * interval '1 microsecond'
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

REVOKE EXECUTE ON FUNCTION public.import_recent_views(text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.import_recent_views(text[]) TO authenticated;

COMMIT;
