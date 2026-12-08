-- Allow verified Supabase sessions to use the admin workspace without a service key.
-- The existing actor-parameter RPCs remain restricted to service_role; these wrappers
-- derive the actor from the signed JWT and delegate all role and payload checks to them.
CREATE OR REPLACE FUNCTION public.admin_load_workspace()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor uuid;
BEGIN
  v_actor := (SELECT auth.uid());
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED';
  END IF;
  RETURN public.admin_load_workspace(v_actor);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_commit_workspace(
  p_expected_revision bigint,
  p_state jsonb
)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor uuid;
BEGIN
  v_actor := (SELECT auth.uid());
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED';
  END IF;
  RETURN public.admin_commit_workspace(v_actor, p_expected_revision, p_state);
END;
$$;

-- Never expose the actor-parameter overloads to authenticated callers. The new wrappers
-- are executable only by authenticated sessions and still require an active operator row.
REVOKE ALL ON FUNCTION public.admin_load_workspace() FROM PUBLIC, anon, service_role;
REVOKE ALL ON FUNCTION public.admin_commit_workspace(bigint, jsonb) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.admin_load_workspace() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_commit_workspace(bigint, jsonb) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_load_workspace(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_commit_workspace(uuid, bigint, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_load_workspace(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_commit_workspace(uuid, bigint, jsonb) TO service_role;
