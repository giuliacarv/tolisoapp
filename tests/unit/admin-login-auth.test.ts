import { beforeEach, describe, expect, it, vi } from "vitest";

import { adminLoginCodeSchema, adminLoginEmailSchema } from "@/domain/admin/auth";

const mockAccountConfiguration = vi.fn();
const mockAccountClient = vi.fn();

vi.mock("@tanstack/react-start/server", () => ({
  getCookie: vi.fn(),
  setCookie: vi.fn(),
  setResponseHeader: vi.fn(),
  getRequestUrl: () => new URL("https://economizai-i6yg.netlify.app/admin/login"),
}));

vi.mock("@/services/account.server", () => ({
  accountConfiguration: (...args: unknown[]) => mockAccountConfiguration(...args),
  accountClient: (...args: unknown[]) => mockAccountClient(...args),
}));

import {
  ADMIN_ALLOWED_EMAIL,
  getAdminOperatorContext,
  isAllowedAdminEmail,
  resolveLocalPersonaFromCookie,
  requestAdminLoginCodeOp,
  verifyAdminLoginCallbackOp,
  verifyAdminLoginCodeOp,
} from "@/services/admin-auth.server";

describe("Autenticação administrativa sem senha por código", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAccountConfiguration.mockReturnValue({
      kind: "configured",
      config: { base: "https://example.supabase.co", key: "anon-key" },
    });
  });

  it("valida e normaliza e-mail e código de 6 a 8 dígitos", () => {
    expect(adminLoginEmailSchema.parse("  GiuliaJCarva@Gmail.com ")).toBe("giuliajcarva@gmail.com");
    expect(() => adminLoginEmailSchema.parse("invalido")).toThrow();

    expect(
      adminLoginCodeSchema.parse({ email: " GIULIAJCARVA@GMAIL.COM ", token: " 123456 " }),
    ).toEqual({
      email: "giuliajcarva@gmail.com",
      token: "123456",
    });
    expect(
      adminLoginCodeSchema.parse({ email: "giuliajcarva@gmail.com", token: "12345678" }),
    ).toEqual({
      email: "giuliajcarva@gmail.com",
      token: "12345678",
    });
    expect(() =>
      adminLoginCodeSchema.parse({ email: "giuliajcarva@gmail.com", token: "12345" }),
    ).toThrow();
    expect(() =>
      adminLoginCodeSchema.parse({ email: "giuliajcarva@gmail.com", token: "abcdef" }),
    ).toThrow();
  });

  it("aceita exclusivamente giuliajcarva@gmail.com na allowlist", () => {
    expect(ADMIN_ALLOWED_EMAIL).toBe("giuliajcarva@gmail.com");
    expect(isAllowedAdminEmail("giuliajcarva@gmail.com")).toBe(true);
    expect(isAllowedAdminEmail("  GIULIAJCARVA@GMAIL.COM  ")).toBe(true);
    expect(isAllowedAdminEmail("giuliajcarva@gmail.com.br")).toBe(false);
    expect(isAllowedAdminEmail("other@gmail.com")).toBe(false);
    expect(isAllowedAdminEmail("")).toBe(false);
    expect(isAllowedAdminEmail(null)).toBe(false);
    expect(isAllowedAdminEmail(undefined)).toBe(false);
  });

  it("inicia o sandbox sem persona autenticada quando o cookie esta ausente", () => {
    expect(resolveLocalPersonaFromCookie()).toBe("anonymous");
  });

  it("recusa envio de código para e-mail não autorizado sem chamar o Supabase", async () => {
    const signInWithOtp = vi.fn();
    mockAccountClient.mockReturnValue({ auth: { signInWithOtp } });

    const res = await requestAdminLoginCodeOp("outra@pessoa.com");

    expect(res).toEqual({
      ok: false,
      code: "forbidden",
      message: "Este e-mail não está autorizado a acessar o painel administrativo.",
    });
    expect(res.message).not.toContain(ADMIN_ALLOWED_EMAIL);
    expect(signInWithOtp).not.toHaveBeenCalled();
  });

  it("retorna unconfigured quando Supabase está ausente ao pedir código", async () => {
    mockAccountConfiguration.mockReturnValue({ kind: "missing" });

    const res = await requestAdminLoginCodeOp("giuliajcarva@gmail.com");

    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe("unconfigured");
  });

  it("envia OTP por e-mail para giuliajcarva@gmail.com e trata rate limit", async () => {
    const signInWithOtp = vi.fn().mockResolvedValue({ error: null });
    mockAccountClient.mockReturnValue({ auth: { signInWithOtp } });

    const okRes = await requestAdminLoginCodeOp("  GiuliaJCarva@gmail.com ");
    expect(okRes.ok).toBe(true);
    expect(signInWithOtp).toHaveBeenCalledWith({
      email: "giuliajcarva@gmail.com",
      options: {
        shouldCreateUser: true,
        emailRedirectTo: "https://economizai-i6yg.netlify.app/auth/callback?admin_login=1",
      },
    });

    signInWithOtp.mockResolvedValueOnce({
      error: { status: 429, code: "over_email_send_rate_limit" },
    });
    const rateRes = await requestAdminLoginCodeOp("giuliajcarva@gmail.com");
    expect(rateRes.ok).toBe(false);
    if (!rateRes.ok) expect(rateRes.code).toBe("rate_limited");
  });

  it("recusa verificação para e-mail não autorizado sem chamar verifyOtp", async () => {
    const verifyOtp = vi.fn();
    mockAccountClient.mockReturnValue({ auth: { verifyOtp } });

    const res = await verifyAdminLoginCodeOp({ email: "other@gmail.com", token: "123456" });

    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe("forbidden");
    expect(verifyOtp).not.toHaveBeenCalled();
  });

  it("verifica OTP com sucesso, trata código inválido e encerra sessão se e-mail divergir", async () => {
    const verifyOtp = vi.fn();
    const signOut = vi.fn().mockResolvedValue({ error: null });
    mockAccountClient.mockReturnValue({ auth: { verifyOtp, signOut } });

    verifyOtp.mockResolvedValueOnce({
      data: {
        user: { id: "u1", email: "giuliajcarva@gmail.com" },
        session: { access_token: "tok" },
      },
      error: null,
    });
    const okRes = await verifyAdminLoginCodeOp({
      email: "GiuliaJCarva@gmail.com",
      token: "123456",
    });
    expect(verifyOtp).toHaveBeenCalledWith({
      email: "giuliajcarva@gmail.com",
      token: "123456",
      type: "email",
    });
    expect(okRes).toEqual({ ok: true, redirectTo: "/admin" });

    verifyOtp.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: "Token has expired or is invalid" },
    });
    verifyOtp.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: "Token has expired or is invalid" },
    });
    const invalidRes = await verifyAdminLoginCodeOp({
      email: "giuliajcarva@gmail.com",
      token: "999999",
    });
    expect(invalidRes.ok).toBe(false);
    if (!invalidRes.ok) expect(invalidRes.code).toBe("invalid_code");

    verifyOtp.mockResolvedValueOnce({
      data: {
        user: { id: "u2", email: "intruder@gmail.com" },
        session: { access_token: "tok" },
      },
      error: null,
    });
    const mismatchRes = await verifyAdminLoginCodeOp({
      email: "giuliajcarva@gmail.com",
      token: "123456",
    });
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(mismatchRes.ok).toBe(false);
    if (!mismatchRes.ok) expect(mismatchRes.code).toBe("forbidden");
  });

  it("verifica OTP de primeiro acesso pelo tipo signup do Supabase", async () => {
    const verifyOtp = vi.fn();
    mockAccountClient.mockReturnValue({ auth: { verifyOtp } });

    verifyOtp
      .mockResolvedValueOnce({
        data: { user: null, session: null },
        error: { code: "otp_expired", message: "Token has expired or is invalid" },
      })
      .mockResolvedValueOnce({
        data: {
          user: { id: "new-user", email: "giuliajcarva@gmail.com" },
          session: { access_token: "tok" },
        },
        error: null,
      });

    const result = await verifyAdminLoginCodeOp({
      email: "giuliajcarva@gmail.com",
      token: "123456",
    });

    expect(verifyOtp).toHaveBeenNthCalledWith(1, {
      email: "giuliajcarva@gmail.com",
      token: "123456",
      type: "email",
    });
    expect(verifyOtp).toHaveBeenNthCalledWith(2, {
      email: "giuliajcarva@gmail.com",
      token: "123456",
      type: "signup",
    });
    expect(result).toEqual({ ok: true, redirectTo: "/admin" });
  });

  it("troca o código PKCE do magic link apenas para a conta administrativa permitida", async () => {
    const exchangeCodeForSession = vi.fn().mockResolvedValue({
      data: {
        user: { id: "admin-user", email: "giuliajcarva@gmail.com" },
        session: { access_token: "tok" },
      },
      error: null,
    });
    mockAccountClient.mockReturnValue({ auth: { exchangeCodeForSession } });

    await expect(verifyAdminLoginCallbackOp("pkce-code")).resolves.toEqual({ ok: true });
    expect(exchangeCodeForSession).toHaveBeenCalledWith("pkce-code");
  });

  it("encerra a sessão do magic link quando o e-mail autenticado não é permitido", async () => {
    const exchangeCodeForSession = vi.fn().mockResolvedValue({
      data: {
        user: { id: "other-user", email: "other@gmail.com" },
        session: { access_token: "tok" },
      },
      error: null,
    });
    const signOut = vi.fn().mockResolvedValue({ error: null });
    mockAccountClient.mockReturnValue({ auth: { exchangeCodeForSession, signOut } });

    await expect(verifyAdminLoginCallbackOp("pkce-code")).resolves.toEqual({
      ok: false,
      reason: "forbidden",
    });
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("bloqueia qualquer usuário diferente de giuliajcarva@gmail.com em getAdminOperatorContext e autoriza e-mail permitido", async () => {
    const maybeSingle = vi.fn().mockResolvedValue({
      data: { role: "owner", display_name: "Outro", active: true },
      error: null,
    });
    const eqActive = vi.fn(() => ({ maybeSingle }));
    const eqUser = vi.fn(() => ({ eq: eqActive }));
    const select = vi.fn(() => ({ eq: eqUser }));
    const from = vi.fn(() => ({ select }));

    const getUser = vi.fn().mockResolvedValueOnce({
      data: {
        user: {
          id: "user-other",
          email: "other@gmail.com",
          email_confirmed_at: "2026-12-01T00:00:00Z",
          user_metadata: { full_name: "Outro" },
        },
      },
      error: null,
    });

    mockAccountClient.mockReturnValue({ auth: { getUser }, from });

    const denied = await getAdminOperatorContext();
    expect(denied.authenticated).toBe(true);
    expect(denied.authorized).toBe(false);
    expect(denied.role).toBeNull();
    expect(from).not.toHaveBeenCalled();

    getUser.mockResolvedValueOnce({
      data: {
        user: {
          id: "user-giulia",
          email: "giuliajcarva@gmail.com",
          email_confirmed_at: "2026-12-01T00:00:00Z",
          user_metadata: { full_name: "Giulia" },
        },
      },
      error: null,
    });
    maybeSingle.mockResolvedValueOnce({
      data: { role: "owner", display_name: "Giulia", active: true },
      error: null,
    });

    const allowed = await getAdminOperatorContext();
    expect(allowed.authenticated).toBe(true);
    expect(allowed.authorized).toBe(true);
    expect(allowed.role).toBe("owner");
    expect(allowed.canPublish).toBe(true);
  });

  it.each([
    { label: "sem operador", row: null, error: null, confirmed: true },
    {
      label: "operador revogado",
      row: { role: "owner", active: false },
      error: null,
      confirmed: true,
    },
    {
      label: "papel inválido",
      row: { role: "viewer", active: true },
      error: null,
      confirmed: true,
    },
    {
      label: "e-mail não confirmado",
      row: { role: "owner", active: true },
      error: null,
      confirmed: false,
    },
  ])("não promove o e-mail permitido para owner: $label", async ({ row, error, confirmed }) => {
    const query = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: row, error }),
    };
    mockAccountClient.mockReturnValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-giulia",
              email: ADMIN_ALLOWED_EMAIL,
              email_confirmed_at: confirmed ? "2026-12-01T00:00:00Z" : null,
              user_metadata: {},
            },
          },
          error: null,
        }),
      },
      from: vi.fn(() => query),
    });
    const result = await getAdminOperatorContext();
    expect(result).toMatchObject({
      authenticated: true,
      authorized: false,
      role: null,
      canPublish: false,
      canManageSettings: false,
    });
  });

  it("falha de consulta não promove nem se confunde com revogação", async () => {
    const query = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: { message: "unavailable" } }),
    };
    mockAccountClient.mockReturnValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-giulia",
              email: ADMIN_ALLOWED_EMAIL,
              email_confirmed_at: "2026-12-01T00:00:00Z",
              user_metadata: {},
            },
          },
          error: null,
        }),
      },
      from: vi.fn(() => query),
    });
    await expect(getAdminOperatorContext()).rejects.toThrow("Não foi possível verificar");
  });

  it("preserva o papel editor sem conceder publicação", async () => {
    const query = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi
        .fn()
        .mockResolvedValue({ data: { role: "editor", active: true }, error: null }),
    };
    mockAccountClient.mockReturnValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-giulia",
              email: ADMIN_ALLOWED_EMAIL,
              email_confirmed_at: "2026-12-01T00:00:00Z",
              user_metadata: {},
            },
          },
          error: null,
        }),
      },
      from: vi.fn(() => query),
    });
    expect(await getAdminOperatorContext()).toMatchObject({
      authorized: true,
      role: "editor",
      canPublish: false,
      canManageSettings: false,
    });
  });
});
