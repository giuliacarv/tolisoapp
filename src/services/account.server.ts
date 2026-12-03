import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import {
  getCookies,
  setCookie,
  setResponseHeader,
  getRequestUrl,
} from "@tanstack/react-start/server";
import { resolvePublicCatalogConfig } from "./catalog-connection";

export function accountConfiguration() {
  return resolvePublicCatalogConfig({
    url: import.meta.env.VITE_SUPABASE_URL,
    publishableKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
  });
}

export function accountClient() {
  const config = accountConfiguration();
  if (config.kind === "missing")
    throw new Error("A conta ainda não está conectada ao Supabase independente.");
  if (config.kind === "incomplete")
    throw new Error("Configuração incompleta: informe a URL e a chave pública do Supabase.");
  if (config.kind === "invalid_url")
    throw new Error("A URL do Supabase é inválida ou não usa HTTPS.");
  setResponseHeader("Cache-Control", "private, no-store");
  return createServerClient(config.config.base, config.config.key, {
    cookieOptions: {
      httpOnly: true,
      sameSite: "lax",
      secure: getRequestUrl().protocol === "https:",
      path: "/",
    },
    cookies: {
      getAll: () => Object.entries(getCookies()).map(([name, value]) => ({ name, value })),
      setAll: (cookies, headers) => {
        cookies.forEach(({ name, value, options }) => setCookie(name, value, options));
        Object.entries(headers).forEach(([name, value]) => setResponseHeader(name, value));
      },
    },
  });
}

export async function requireAccount() {
  const client = accountClient();
  // getUser verifies the session with Auth; never authorize from a client-supplied user id.
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) throw new Error("Sua sessão expirou. Entre novamente.");
  return { client, user: data.user };
}

export function accountCallback(next = "/minha-conta") {
  const origin = import.meta.env.VITE_SITE_URL || getRequestUrl().origin;
  const url = new URL("/auth/callback", origin);
  url.searchParams.set("next", next);
  return url.toString();
}

export function checkAccountError(error: { message?: string } | null) {
  if (error)
    throw new Error("Não foi possível salvar ou carregar os dados da conta. Tente novamente.");
}

export function temporaryAccountClient() {
  const config = accountConfiguration();
  if (config.kind !== "configured")
    throw new Error("A conta ainda não está conectada ao Supabase independente.");
  setResponseHeader("Cache-Control", "private, no-store");
  return createClient(config.config.base, config.config.key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
