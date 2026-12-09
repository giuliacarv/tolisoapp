BEGIN;

CREATE TABLE IF NOT EXISTS public.consumer_signup_limits (
  request_key text PRIMARY KEY,
  expires_at timestamptz NOT NULL,
  attempts integer NOT NULL
);
ALTER TABLE public.consumer_signup_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.consumer_signup_limits FROM PUBLIC, anon, authenticated, service_role;
CREATE INDEX IF NOT EXISTS consumer_signup_expiry_idx
  ON public.consumer_signup_limits (expires_at);

CREATE OR REPLACE FUNCTION public.reserve_consumer_signup(request_key text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE allowed boolean;
BEGIN
  DELETE FROM public.consumer_signup_limits WHERE expires_at <= now();
  INSERT INTO public.consumer_signup_limits AS limits (request_key, expires_at, attempts)
    VALUES ($1, now() + interval '1 hour', 1)
    ON CONFLICT ON CONSTRAINT consumer_signup_limits_pkey DO UPDATE
      SET attempts = limits.attempts + 1 WHERE limits.attempts < 5
    RETURNING true INTO allowed;
  RETURN coalesce(allowed, false);
END;
$$;
REVOKE ALL ON FUNCTION public.reserve_consumer_signup(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_consumer_signup(text) TO service_role;

CREATE OR REPLACE FUNCTION public.complete_consumer_activation(account_id uuid, verified_email text, whatsapp text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE activated text;
BEGIN
  UPDATE auth.users AS account
    SET raw_app_meta_data = account.raw_app_meta_data || jsonb_build_object('activated_at', clock_timestamp()),
        raw_user_meta_data = coalesce(account.raw_user_meta_data, '{}'::jsonb)
          || jsonb_build_object('activation_whatsapp', $3)
    WHERE account.id = $1 AND account.email = $2
      AND account.raw_app_meta_data->'activation_required' = 'true'::jsonb
      AND account.raw_app_meta_data->>'activated_at' IS NULL
      AND $3 ~ '^[1-9][0-9]{9,14}$'
    RETURNING account.raw_app_meta_data->>'activated_at' INTO activated;
  RETURN activated;
END;
$$;
REVOKE ALL ON FUNCTION public.complete_consumer_activation(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_consumer_activation(uuid, text, text) TO service_role;

COMMIT;
