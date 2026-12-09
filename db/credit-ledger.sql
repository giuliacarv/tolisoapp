-- Ledger de créditos no servidor (ECO/PFO "Infraestrutura dos Créditos + Lógica").
-- O saldo não tem valor financeiro. O servidor é a autoridade: valida
-- recompensas e custos e impede saldo negativo. Aditivo e reversível:
--   DROP FUNCTION public.wallet_list_entries(); DROP FUNCTION public.wallet_add_entries(text[]);
--   DROP TABLE public.user_credit_entries;
BEGIN;

CREATE TABLE IF NOT EXISTS public.user_credit_entries (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  entry text NOT NULL CHECK (
    entry ~ '^quest:(whatsapp|instagram)$'
    OR entry ~ '^redeem:[A-Za-z0-9:_-]{1,120}:[1-3]$'
  ),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, entry)
);
ALTER TABLE public.user_credit_entries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_credit_entries FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.user_credit_entries TO authenticated;
DROP POLICY IF EXISTS user_credit_entries_owner_read ON public.user_credit_entries;
CREATE POLICY user_credit_entries_owner_read ON public.user_credit_entries
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.wallet_list_entries()
RETURNS text[] LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT coalesce(array_agg(entry ORDER BY created_at, entry), '{}')
  FROM public.user_credit_entries WHERE user_id = (SELECT auth.uid());
$$;
REVOKE EXECUTE ON FUNCTION public.wallet_list_entries() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.wallet_list_entries() TO authenticated;

-- Grava conquistas (whatsapp/instagram) e resgates de forma atômica.
-- Resultado: 'ok' | 'insufficient' | 'invalid'. Resgates já feitos são ignorados.
CREATE OR REPLACE FUNCTION public.wallet_add_entries(new_entries text[])
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  uid uuid := auth.uid();
  meta jsonb;
  earned integer := 5; -- signup
  spent integer;
  cost_new integer;
  e text;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF coalesce(cardinality(new_entries), 0) = 0 OR cardinality(new_entries) > 50 THEN
    RETURN 'invalid';
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('wallet:' || uid::text, 0));

  FOREACH e IN ARRAY new_entries LOOP
    IF NOT (e ~ '^quest:(whatsapp|instagram)$' OR e ~ '^redeem:[A-Za-z0-9:_-]{1,120}:[1-3]$') THEN
      RETURN 'invalid';
    END IF;
  END LOOP;

  SELECT u.raw_app_meta_data INTO meta FROM auth.users u WHERE u.id = uid;
  IF coalesce(meta->>'activation_required', 'false') <> 'true' OR meta->>'activated_at' IS NOT NULL THEN
    earned := earned + 3; -- email/ativação
  END IF;

  -- Conquistas novas somam; resgates de itens já resgatados são ignorados.
  INSERT INTO public.user_credit_entries (user_id, entry)
    SELECT uid, q FROM unnest(new_entries) AS q WHERE q LIKE 'quest:%'
    ON CONFLICT DO NOTHING;
  SELECT earned + coalesce(sum(CASE entry WHEN 'quest:whatsapp' THEN 3 WHEN 'quest:instagram' THEN 2 END), 0)
    INTO earned FROM public.user_credit_entries WHERE user_id = uid AND entry LIKE 'quest:%';

  SELECT coalesce(sum(split_part(entry, ':', array_length(string_to_array(entry, ':'), 1))::integer), 0)
    INTO spent FROM public.user_credit_entries WHERE user_id = uid AND entry LIKE 'redeem:%';

  SELECT coalesce(sum(split_part(r, ':', array_length(string_to_array(r, ':'), 1))::integer), 0)
    INTO cost_new
  FROM (SELECT DISTINCT r FROM unnest(new_entries) AS r WHERE r LIKE 'redeem:%') AS wanted
  WHERE NOT EXISTS (
    SELECT 1 FROM public.user_credit_entries c
    WHERE c.user_id = uid
      AND starts_with(c.entry, regexp_replace(wanted.r, ':[1-3]$', '') || ':')
  );

  IF earned - spent < cost_new THEN RETURN 'insufficient'; END IF;

  INSERT INTO public.user_credit_entries (user_id, entry)
    SELECT DISTINCT uid, r FROM unnest(new_entries) AS r
    WHERE r LIKE 'redeem:%'
      AND NOT EXISTS (
        SELECT 1 FROM public.user_credit_entries c
        WHERE c.user_id = uid AND starts_with(c.entry, regexp_replace(r, ':[1-3]$', '') || ':'))
    ON CONFLICT DO NOTHING;
  RETURN 'ok';
END;
$$;
REVOKE EXECUTE ON FUNCTION public.wallet_add_entries(text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.wallet_add_entries(text[]) TO authenticated;

COMMIT;
