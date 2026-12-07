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
      options: { shouldCreateUser: true },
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
    maybeSingle.mockResolvedValueOnce({ data: null, error: null });

    const allowed = await getAdminOperatorContext();
    expect(allowed.authenticated).toBe(true);
    expect(allowed.authorized).toBe(true);
    expect(allowed.role).toBe("owner");
    expect(allowed.canPublish).toBe(true);
  });
});
