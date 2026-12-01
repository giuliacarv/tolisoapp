import { createServerClient } from "@supabase/ssr";
import {
  getCookies,
  setCookie,
  setResponseHeader,
  getRequestUrl,
} from "@tanstack/react-start/server";
import { resolvePublicCatalogConfig } from "./catalog-connection";

export function accountConfigured() {
  return (
    resolvePublicCatalogConfig({
      url: import.meta.env.VITE_SUPABASE_URL,
      publishableKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
    }).kind === "configured"
  );
}

export function accountClient() {
  const config = resolvePublicCatalogConfig({
    url: import.meta.env.VITE_SUPABASE_URL,
    publishableKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
  });
  if (config.kind !== "configured")
    throw new Error("A conta ainda não está conectada ao Supabase independente.");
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
      setAll: (cookies) =>
        cookies.forEach(({ name, value, options }) => setCookie(name, value, options)),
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
