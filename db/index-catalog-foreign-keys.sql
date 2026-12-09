-- Index foreign-key columns used by joins and ON DELETE CASCADE.
-- Apply to the independent pescaoferta.com Supabase project.
BEGIN;

CREATE INDEX IF NOT EXISTS coupons_store_idx ON public.coupons(store_id);
CREATE INDEX IF NOT EXISTS user_favorites_product_idx ON public.user_favorites(product_id);
CREATE INDEX IF NOT EXISTS user_recent_views_product_idx ON public.user_recent_views(product_id);

COMMIT;
