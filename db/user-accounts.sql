-- Apply after schema.sql in the independent Supabase project only.
BEGIN;

CREATE TABLE IF NOT EXISTS public.profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (length(trim(full_name)) BETWEEN 1 AND 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.user_favorites (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id text NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);
CREATE TABLE IF NOT EXISTS public.user_recent_views (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id text NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);
CREATE INDEX IF NOT EXISTS user_favorites_date_idx ON public.user_favorites(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS user_recent_views_date_idx ON public.user_recent_views(user_id, viewed_at DESC);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_recent_views ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.profiles, public.user_favorites, public.user_recent_views FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles, public.user_favorites, public.user_recent_views TO authenticated;

DROP POLICY IF EXISTS profiles_owner ON public.profiles;
CREATE POLICY profiles_owner ON public.profiles FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS favorites_owner_read ON public.user_favorites;
CREATE POLICY favorites_owner_read ON public.user_favorites FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS favorites_owner_delete ON public.user_favorites;
CREATE POLICY favorites_owner_delete ON public.user_favorites FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS favorites_owner_insert ON public.user_favorites;
CREATE POLICY favorites_owner_insert ON public.user_favorites FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id AND EXISTS (SELECT 1 FROM public.products WHERE id = product_id));
-- No UPDATE grant: favorites use INSERT ON CONFLICT DO NOTHING and DELETE.
REVOKE UPDATE ON public.user_favorites FROM authenticated;

DROP POLICY IF EXISTS recent_owner ON public.user_recent_views;
CREATE POLICY recent_owner ON public.user_recent_views FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id AND EXISTS (SELECT 1 FROM public.products WHERE id = product_id));

CREATE OR REPLACE FUNCTION public.record_recent_view(target_product_id text)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE current_user_id uuid := auth.uid();
BEGIN
  IF current_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  -- Serializes upsert + pruning for this user even across tabs/devices.
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(current_user_id::text, 0));
  INSERT INTO public.user_recent_views(user_id, product_id, viewed_at)
    VALUES (current_user_id, target_product_id, pg_catalog.clock_timestamp())
    ON CONFLICT (user_id, product_id) DO UPDATE SET viewed_at = EXCLUDED.viewed_at;
  DELETE FROM public.user_recent_views WHERE user_id = current_user_id AND product_id IN (
    SELECT product_id FROM public.user_recent_views WHERE user_id = current_user_id
    ORDER BY viewed_at DESC, product_id OFFSET 12
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.record_recent_view(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_recent_view(text) TO authenticated;

COMMIT;
