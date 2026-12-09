-- Remove inherited/default table privileges that bypass row-level protections.
-- Apply after user-accounts.sql in the independent pescaoferta.com Supabase project.
BEGIN;

REVOKE ALL PRIVILEGES ON TABLE
  public.profiles,
  public.user_favorites,
  public.user_recent_views
FROM PUBLIC, anon, authenticated;

-- Match the operations used by account.server.ts and account-service.ts.
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.user_favorites TO authenticated;
GRANT SELECT, DELETE ON TABLE public.user_recent_views TO authenticated;

-- A profile cannot be deleted through the public account API.
DROP POLICY IF EXISTS profiles_owner ON public.profiles;
DROP POLICY IF EXISTS profiles_owner_read ON public.profiles;
DROP POLICY IF EXISTS profiles_owner_insert ON public.profiles;
DROP POLICY IF EXISTS profiles_owner_update ON public.profiles;

CREATE POLICY profiles_owner_read ON public.profiles
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY profiles_owner_insert ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY profiles_owner_update ON public.profiles
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

COMMIT;
