-- Newsletter gratuita: lista própria de inscritos com registro de consentimento.
--
-- O Supabase é a fonte de verdade da lista (exportável e independente do
-- provedor de envio). Visitantes não leem nem gravam a tabela diretamente:
-- a única porta pública é a função subscribe_newsletter, que valida o e-mail,
-- grava o consentimento e não revela se o endereço já estava inscrito.
--
-- Aplicar como migration somente com aprovação da responsável.

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique
    check (email = lower(btrim(email)) and char_length(email) between 6 and 254),
  status text not null default 'subscribed'
    check (status in ('subscribed', 'unsubscribed')),
  source text not null default 'site'
    check (char_length(source) between 1 and 40),
  consent_version text not null
    check (char_length(consent_version) between 1 and 40),
  consented_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.newsletter_subscribers is
  'Inscritos da newsletter. Escrita pública somente via subscribe_newsletter; leitura apenas service_role.';

alter table public.newsletter_subscribers enable row level security;

revoke all on table public.newsletter_subscribers from public, anon, authenticated;
grant select, update on table public.newsletter_subscribers to service_role;

create or replace function public.subscribe_newsletter(
  p_email text,
  p_source text default 'site',
  p_consent_version text default 'newsletter-2026-12-09'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_source text := left(coalesce(nullif(btrim(p_source), ''), 'site'), 40);
  v_consent text := left(coalesce(nullif(btrim(p_consent_version), ''), 'newsletter'), 40);
begin
  if char_length(v_email) not between 6 and 254
     or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid_email' using errcode = '22023';
  end if;

  insert into public.newsletter_subscribers as s (email, source, consent_version)
  values (v_email, v_source, v_consent)
  on conflict (email) do update
    set status = 'subscribed',
        consent_version = excluded.consent_version,
        consented_at = now(),
        unsubscribed_at = null,
        updated_at = now();
end;
$$;

revoke all on function public.subscribe_newsletter(text, text, text) from public;
grant execute on function public.subscribe_newsletter(text, text, text) to anon, authenticated;
