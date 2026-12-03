-- Reconcile existing catalog tables with the least-privilege schema contract.
-- Run as postgres after confirming this is the intended Supabase project.
BEGIN;

REVOKE ALL PRIVILEGES
  ON TABLE public.stores, public.categories, public.products, public.coupons
  FROM PUBLIC, anon, authenticated;
GRANT SELECT
  ON TABLE public.stores, public.categories, public.products, public.coupons
  TO anon, authenticated;

-- Future tables created by postgres in public require explicit API grants.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL PRIVILEGES ON TABLES FROM PUBLIC, anon, authenticated;

COMMIT;
