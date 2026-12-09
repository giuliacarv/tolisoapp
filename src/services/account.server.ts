import { createClient } from "@supabase/supabase-js";
import { createHmac } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import {
  getCookies,
  setCookie,
  setResponseHeader,
  getRequestUrl,
  getRequestHeader,
  getRequestIP,
} from "@tanstack/react-start/server";
import { resolvePublicCatalogConfig } from "./catalog-connection";
import { accountActivation } from "@/domain/account";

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

export async function requireAccount(
  options: { allowMfaPending?: boolean; allowOverdue?: boolean } = {},
) {
  const client = accountClient();
  // getUser verifies the session with Auth; never authorize from a client-supplied user id.
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) throw new Error("Sua sessão expirou. Entre novamente.");
  if (!options.allowMfaPending) {
    const { data: assurance, error: assuranceError } =
      await client.auth.mfa.getAuthenticatorAssuranceLevel();
    if (assuranceError)
      throw new Error("Não foi possível validar a segurança da sua sessão. Tente novamente.");
    if (assurance.nextLevel === "aal2" && assurance.currentLevel !== "aal2")
      throw new Error("Confirme sua identidade em duas etapas para acessar sua conta.");
  }
  if (!options.allowOverdue && accountActivation(data.user)?.overdue)
    throw new Error("O prazo de ativação terminou. Ative sua conta para continuar.");
  return { client, user: data.user };
}

export function accountCallback(next = "/minha-conta") {
  const origin = import.meta.env.VITE_SITE_URL || getRequestUrl().origin;
  const url = new URL("/auth/callback", origin);
  url.searchParams.set("next", next);
  return url.toString();
}

export function accountEmailLink(activation: boolean) {
  const origin = import.meta.env.VITE_SITE_URL || getRequestUrl().origin;
  return new URL(
    activation ? "/confirmar-email?ativacao=1" : "/confirmar-email",
    origin,
  ).toString();
}

export async function sendActivationLink(email: string) {
  const { error } = await temporaryAccountClient().auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: accountEmailLink(true) },
  });
  if (error) throw new Error("Não foi possível enviar o link. Aguarde um pouco e tente novamente.");
}

export function googleAccountCallback(next: string, source: "signin" | "signup") {
  const origin = import.meta.env.VITE_SITE_URL || getRequestUrl().origin;
  const url = new URL("/auth/callback", origin);
  url.searchParams.set("next", next);
  url.searchParams.set("oauth", "google");
  url.searchParams.set("source", source);
  return url.toString();
}

const googleOAuthTermsCookie = "pescaoferta_google_oauth_terms";
/** Nome anterior (Tô Liso), aceito na leitura durante a transição de marca. */
const legacyGoogleOAuthTermsCookie = "toliso_google_oauth_terms";
const googleOAuthTermsCookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: getRequestUrl().protocol === "https:",
  path: "/auth/callback",
});

export function setGoogleOAuthTermsAcceptance(acceptedAt: string) {
  setCookie(googleOAuthTermsCookie, acceptedAt, {
    ...googleOAuthTermsCookieOptions(),
    maxAge: 10 * 60,
  });
}

export function readGoogleOAuthTermsAcceptance() {
  const cookies = getCookies();
  const value = cookies[googleOAuthTermsCookie] ?? cookies[legacyGoogleOAuthTermsCookie];
  if (!value) return null;

  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp) || timestamp > Date.now() + 60_000) return null;
  if (Date.now() - timestamp > 10 * 60 * 1000) return null;
  return new Date(timestamp).toISOString();
}

export function clearGoogleOAuthTermsAcceptance() {
  setCookie(googleOAuthTermsCookie, "", {
    ...googleOAuthTermsCookieOptions(),
    maxAge: 0,
  });
  setCookie(legacyGoogleOAuthTermsCookie, "", {
    ...googleOAuthTermsCookieOptions(),
    maxAge: 0,
  });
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

/** Auth administration runs only on the server with the project's private key. */
export function accountAdminClient() {
  const config = accountConfiguration();
  if (config.kind !== "configured")
    throw new Error("A conta ainda não está conectada ao Supabase independente.");

  const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("O serviço de contas está sem a chave privada do servidor.");

  setResponseHeader("Cache-Control", "private, no-store");
  return createClient(config.config.base, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function reserveConsumerSignup(admin: ReturnType<typeof accountAdminClient>) {
  const ip = process.env.SITE_ID
    ? (getRequestHeader("x-nf-client-connection-ip") ?? "unknown")
    : (getRequestIP() ?? "unknown");
  const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const requestKey = createHmac("sha256", secret).update(ip).digest("hex");
  const { data, error } = await admin.rpc("reserve_consumer_signup", { request_key: requestKey });
  checkAccountError(error);
  if (data !== true) throw new Error("Muitas tentativas de cadastro. Aguarde e tente novamente.");
}
