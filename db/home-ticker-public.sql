-- Faixa animada da home: expõe somente a configuração pública `vitrine` do workspace.
-- Nenhum outro dado administrativo sai desta função. Aplicada no projeto principal em 09/12/2026.
CREATE OR REPLACE FUNCTION public.home_ticker()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'tickerMode', COALESCE(w.data #>> '{workspaceSettings,vitrine,tickerMode}', 'recent'),
    'tickerText', left(COALESCE(w.data #>> '{workspaceSettings,vitrine,tickerText}', ''), 160)
  )
  FROM admin_private.workspace AS w
  WHERE w.singleton;
$$;

REVOKE ALL ON FUNCTION public.home_ticker() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.home_ticker() TO anon, authenticated;
