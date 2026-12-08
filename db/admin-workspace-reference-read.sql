-- The server-only workspace bootstrap reads real catalog references directly.
-- Keep these grants off PUBLIC, anon, and authenticated.
BEGIN;

GRANT SELECT
  ON TABLE public.stores, public.categories, public.products, public.coupons
  TO service_role;

COMMIT;
