/**
 * AUTORIZAÇÃO ADMINISTRATIVA NO SERVIDOR (RBAC FAIL-CLOSED)
 * ---------------------------------------------------------------------------
 * - Quando Supabase está configurado (`supabase`): exige sessão verificada via
 *   `auth.getUser()` e registro ativo em `public.catalog_operators`. Nunca
 *   atribui papel por e-mail no frontend nem faz fallback para modo local.
 * - Quando Supabase NÃO está configurado (`local-sandbox`): permite operar
 *   em sandbox local isolada de desenvolvimento, claramente sinalizada na UI,
 *   com suporte a testar papéis (`owner`, `editor`, `viewer`, `anonymous`) via
 *   cookie HttpOnly local.
 */

import {
  getCookie,
  setCookie,
  setResponseHeader,
  getRequestUrl,
} from "@tanstack/react-start/server";
import {
  adminLoginCodeSchema,
  adminLoginEmailSchema,
  type AdminLoginRequestResult,
  type AdminLoginState,
  type AdminLoginVerifyResult,
} from "@/domain/admin/auth";
import { ADMIN_ALLOWED_EMAIL, isAllowedAdminEmail } from "@/config/admin-identity";
import type { AdminOperatorContext, OperatorRole } from "@/domain/admin/types";
import { getAiEnrichmentStatus } from "@/services/extraction/ai-enrichment.server";
import { accountClient, accountConfiguration } from "./account.server";
import { assertLocalAdminSandbox } from "./admin-environment.server";

export const LOCAL_ADMIN_ROLE_COOKIE = "pescaoferta_local_admin_role";
/** Nome anterior (Tô Liso), aceito na leitura durante a transição de marca. */
const LEGACY_LOCAL_ADMIN_ROLE_COOKIE = "toliso_local_admin_role";
export { ADMIN_ALLOWED_EMAIL, isAllowedAdminEmail };

export type LocalSandboxPersona = "owner" | "editor" | "consumer" | "anonymous";

function getAiRuntimeFlags() {
  const status = getAiEnrichmentStatus();
  return {
    aiAvailable: status.available,
    aiEnabled: status.enabled,
    aiProviderLabel: status.providerLabel,
    aiTier: status.tier,
    aiModel: status.enabled ? status.model : null,
  };
}

export function setAdminNoStoreHeaders() {
  try {
    setResponseHeader("Cache-Control", "private, no-store");
    setResponseHeader("Referrer-Policy", "no-referrer");
  } catch {
    // Em testes unitários fora de um request HTTP TanStack Start, ignora header setter.
  }
}

export function resolveLocalPersonaFromCookie(): LocalSandboxPersona {
  try {
    const raw = getCookie(LOCAL_ADMIN_ROLE_COOKIE) ?? getCookie(LEGACY_LOCAL_ADMIN_ROLE_COOKIE);
    if (raw === "owner" || raw === "editor" || raw === "consumer" || raw === "anonymous") {
      return raw;
    }
  } catch {
    // Fora de contexto HTTP
  }
  return "anonymous";
}

export function setLocalSandboxPersonaCookie(persona: LocalSandboxPersona) {
  assertLocalAdminSandbox();
  const config = accountConfiguration();
  if (config.kind !== "missing") {
    throw new Error(
      "A alternância de perfil local é desabilitada quando o Supabase está conectado.",
    );
  }
  setAdminNoStoreHeaders();
  let isHttps = false;
  try {
    isHttps = getRequestUrl().protocol === "https:";
  } catch {
    isHttps = false;
  }
  setCookie(LOCAL_ADMIN_ROLE_COOKIE, persona, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 8,
  });
}

export async function getAdminOperatorContext(): Promise<AdminOperatorContext> {
  setAdminNoStoreHeaders();
  const config = accountConfiguration();
  const ai = getAiRuntimeFlags();

  // Modo local isolado APENAS quando não há nenhuma configuração Supabase.
  if (config.kind === "missing") {
    assertLocalAdminSandbox();
    const persona = resolveLocalPersonaFromCookie();
    if (persona === "anonymous") {
      return {
        authenticated: false,
        authorized: false,
        mode: "local-sandbox",
        userId: null,
        email: null,
        displayName: "",
        role: null,
        canPublish: false,
        canManageSettings: false,
        ...ai,
      };
    }
    if (persona === "consumer") {
      return {
        authenticated: true,
        authorized: false,
        mode: "local-sandbox",
        userId: "local-consumer-001",
        email: "visitante.local@exemplo.invalid",
        displayName: "Conta comum (teste local)",
        role: null,
        canPublish: false,
        canManageSettings: false,
        ...ai,
      };
    }
    const role: OperatorRole = persona;
    return {
      authenticated: true,
      authorized: true,
      mode: "local-sandbox",
      userId: role === "owner" ? "local-owner-graziela" : "local-editor-auxiliar",
      email: role === "owner" ? "graziela.local@toliso.invalid" : "editor.local@toliso.invalid",
      displayName: role === "owner" ? "Graziela (Gestora · Local)" : "Editor Auxiliar (Local)",
      role,
      canPublish: role === "owner",
      canManageSettings: role === "owner",
      ...ai,
    };
  }

  // Fail-closed em configuração parcial ou inválida
  if (config.kind !== "configured") {
    throw new Error(
      "Configuração do Supabase incompleta ou inválida para o painel administrativo.",
    );
  }

  const client = accountClient();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError || !authData.user) {
    return {
      authenticated: false,
      authorized: false,
      mode: "supabase",
      userId: null,
      email: null,
      displayName: "",
      role: null,
      canPublish: false,
      canManageSettings: false,
      ...ai,
    };
  }

  const user = authData.user;
  if (!isAllowedAdminEmail(user.email)) {
    return {
      authenticated: true,
      authorized: false,
      mode: "supabase",
      userId: user.id,
      email: user.email ?? null,
      displayName: String(user.user_metadata.full_name ?? user.email ?? ""),
      role: null,
      canPublish: false,
      canManageSettings: false,
      ...ai,
    };
  }

  const { data: opRow, error: operatorError } = await client
    .from("catalog_operators")
    .select("role, display_name, active")
    .eq("user_id", user.id)
    .eq("active", true)
    .maybeSingle();

  if (operatorError) {
    throw new Error("Não foi possível verificar sua permissão administrativa. Tente novamente.");
  }
  if (
    !user.email_confirmed_at ||
    !opRow?.active ||
    (opRow.role !== "owner" && opRow.role !== "editor")
  ) {
    return {
      authenticated: true,
      authorized: false,
      mode: "supabase",
      userId: user.id,
      email: user.email ?? null,
      displayName: String(user.user_metadata.full_name ?? user.email ?? ""),
      role: null,
      canPublish: false,
      canManageSettings: false,
      ...ai,
    };
  }

  const role: OperatorRole = opRow.role;
  return {
    authenticated: true,
    authorized: true,
    mode: "supabase",
    userId: user.id,
    email: user.email ?? null,
    displayName:
      opRow?.display_name || String(user.user_metadata.full_name ?? user.email ?? "Operador"),
    role,
    canPublish: role === "owner",
    canManageSettings: role === "owner",
    ...ai,
  };
}

export async function getAdminLoginStateOp(): Promise<AdminLoginState> {
  setAdminNoStoreHeaders();
  const config = accountConfiguration();
  if (config.kind === "missing") {
    try {
      assertLocalAdminSandbox();
      const ctx = await getAdminOperatorContext();
      return {
        configured: false,
        localSandbox: true,
        authenticated: ctx.authenticated,
        authorized: ctx.authorized,
        email: ctx.email,
      };
    } catch {
      return {
        configured: false,
        localSandbox: false,
        authenticated: false,
        authorized: false,
        email: null,
      };
    }
  }
  if (config.kind !== "configured") {
    return {
      configured: false,
      localSandbox: false,
      authenticated: false,
      authorized: false,
      email: null,
    };
  }
  const ctx = await getAdminOperatorContext();
  return {
    configured: true,
    localSandbox: false,
    authenticated: ctx.authenticated,
    authorized: ctx.authorized,
    email: ctx.email,
  };
}

function getAdminLoginCallbackUrl(): string {
  const configuredSiteUrl = import.meta.env.VITE_SITE_URL?.trim();
  const baseUrl = configuredSiteUrl || getRequestUrl().origin;
  const base = new URL(baseUrl);
  const isLocalHttp =
    base.protocol === "http:" && (base.hostname === "localhost" || base.hostname === "127.0.0.1");
  if (base.protocol !== "https:" && !isLocalHttp) {
    throw new Error("A URL de retorno administrativo precisa usar HTTPS.");
  }
  const callback = new URL("/auth/callback", base.origin);
  callback.searchParams.set("admin_login", "1");
  return callback.toString();
}

export async function requestAdminLoginCodeOp(
  emailInput: string,
): Promise<AdminLoginRequestResult> {
  setAdminNoStoreHeaders();
  const parsed = adminLoginEmailSchema.safeParse(emailInput);
  if (!parsed.success) {
    return {
      ok: false,
      code: "validation",
      message: parsed.error.issues[0]?.message ?? "Informe um e-mail válido.",
    };
  }
  const email = parsed.data;
  if (!isAllowedAdminEmail(email)) {
    return {
      ok: false,
      code: "forbidden",
      message: "Este e-mail não está autorizado a acessar o painel administrativo.",
    };
  }
  const config = accountConfiguration();
  if (config.kind === "missing") {
    return {
      ok: false,
      code: "unconfigured",
      message:
        "O envio de código por e-mail exige a conexão com o Supabase configurada neste ambiente.",
    };
  }
  if (config.kind !== "configured") {
    return {
      ok: false,
      code: "unavailable",
      message: "Configuração do Supabase incompleta ou inválida para autenticação administrativa.",
    };
  }

  let emailRedirectTo: string;
  try {
    emailRedirectTo = getAdminLoginCallbackUrl();
  } catch {
    return {
      ok: false,
      code: "unavailable",
      message: "Não foi possível preparar o retorno seguro do acesso administrativo.",
    };
  }

  const { error } = await accountClient().auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, emailRedirectTo },
  });
  if (error) {
    if (error.status === 429 || error.code === "over_email_send_rate_limit") {
      return {
        ok: false,
        code: "rate_limited",
        message:
          "Muitas solicitações seguidas. Aguarde alguns instantes antes de pedir um novo código.",
      };
    }
    return {
      ok: false,
      code: "unavailable",
      message: "Não foi possível enviar o código de acesso agora. Tente novamente em instantes.",
    };
  }
  return {
    ok: true,
    message:
      "Código de acesso enviado para o seu e-mail. Confira a caixa de entrada e também o spam.",
  };
}

export async function verifyAdminLoginCallbackOp(
  codeInput: string,
): Promise<{ ok: true } | { ok: false; reason: "forbidden" | "invalid_link" }> {
  setAdminNoStoreHeaders();
  const code = codeInput.trim();
  if (!code || code.length > 1024) return { ok: false, reason: "invalid_link" };

  const config = accountConfiguration();
  if (config.kind !== "configured") return { ok: false, reason: "invalid_link" };

  const client = accountClient();
  const { data, error } = await client.auth.exchangeCodeForSession(code);
  if (error || !data.user || !data.session) return { ok: false, reason: "invalid_link" };
  if (!isAllowedAdminEmail(data.user.email)) {
    await client.auth.signOut({ scope: "local" });
    return { ok: false, reason: "forbidden" };
  }
  return { ok: true };
}

export async function verifyAdminLoginCodeOp(input: {
  email: string;
  token: string;
}): Promise<AdminLoginVerifyResult> {
  setAdminNoStoreHeaders();
  const parsed = adminLoginCodeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "validation",
      message: parsed.error.issues[0]?.message ?? "Confira o e-mail e o código informados.",
    };
  }
  const { email, token } = parsed.data;
  if (!isAllowedAdminEmail(email)) {
    return {
      ok: false,
      code: "forbidden",
      message: "Este e-mail não está autorizado a acessar o painel administrativo.",
    };
  }
  const config = accountConfiguration();
  if (config.kind !== "configured") {
    return {
      ok: false,
      code: "unconfigured",
      message: "A verificação de código exige a conexão com o Supabase configurada neste ambiente.",
    };
  }

  const client = accountClient();
  let verified = null as Awaited<ReturnType<typeof client.auth.verifyOtp>>["data"] | null;
  for (const type of ["email", "signup"] as const) {
    const result = await client.auth.verifyOtp({ email, token, type });
    if (!result.error && result.data.user && result.data.session) {
      verified = result.data;
      break;
    }
  }
  if (!verified?.user || !verified.session) {
    return {
      ok: false,
      code: "invalid_code",
      message: "Código inválido ou expirado. Confira os dígitos ou solicite um novo código.",
    };
  }
  if (!isAllowedAdminEmail(verified.user.email)) {
    await client.auth.signOut({ scope: "local" });
    return {
      ok: false,
      code: "forbidden",
      message: "Este e-mail não está autorizado a acessar o painel administrativo.",
    };
  }
  return {
    ok: true,
    redirectTo: "/admin",
  };
}

export async function signOutAdminOp(): Promise<{ ok: true }> {
  setAdminNoStoreHeaders();
  const config = accountConfiguration();
  if (config.kind === "missing") {
    setLocalSandboxPersonaCookie("anonymous");
    return { ok: true };
  }
  if (config.kind === "configured") {
    const { error } = await accountClient().auth.signOut({ scope: "local" });
    if (error) {
      throw new Error("Não foi possível encerrar a sessão administrativa. Tente novamente.");
    }
  }
  return { ok: true };
}

export class AdminAuthError extends Error {
  constructor(
    public readonly kind: "unauthenticated" | "forbidden",
    message: string,
  ) {
    super(message);
    this.name = "AdminAuthError";
  }
}

export async function requireAdminOperator(
  requiredRole: OperatorRole = "editor",
): Promise<AdminOperatorContext> {
  const ctx = await getAdminOperatorContext();
  if (!ctx.authenticated || !ctx.userId) {
    throw new AdminAuthError(
      "unauthenticated",
      "Sua sessão expirou ou você não está autenticado. Entre novamente para continuar.",
    );
  }
  if (!ctx.authorized || !ctx.role) {
    throw new AdminAuthError(
      "forbidden",
      "Esta conta não tem permissão operacional no painel administrativo.",
    );
  }
  if (requiredRole === "owner" && ctx.role !== "owner") {
    throw new AdminAuthError(
      "forbidden",
      "Ação restrita ao perfil Gestor (owner). Editores podem preparar e revisar rascunhos, mas não publicar ou alterar configurações.",
    );
  }
  return ctx;
}
