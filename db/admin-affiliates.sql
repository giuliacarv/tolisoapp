-- Affiliate credentials, quotas and generated-link leases are accessible only to the backend.
BEGIN;
CREATE TABLE IF NOT EXISTS public.admin_affiliate_runtime (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  revision bigint NOT NULL DEFAULT 0,
  data jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(data) = 'object')
);
ALTER TABLE public.admin_affiliate_runtime ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_affiliate_runtime FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, UPDATE ON public.admin_affiliate_runtime TO service_role;
INSERT INTO public.admin_affiliate_runtime (singleton) VALUES (true) ON CONFLICT DO NOTHING;
COMMIT;
