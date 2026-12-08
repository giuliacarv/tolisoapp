import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  signOut: vi.fn(),
}));
const challengeAuth = vi.hoisted(() => ({
  signInWithOtp: vi.fn(),
  verifyOtp: vi.fn(),
  signOut: vi.fn(),
}));
const operatorLookup = vi.hoisted(() => ({
  select: vi.fn(),
  eq: vi.fn(),
  maybeSingle: vi.fn(),
}));
const deleteUser = vi.hoisted(() => vi.fn());
const adminFrom = vi.hoisted(() => vi.fn());
const clients = vi.hoisted(() => ({
  account: vi.fn(),
  require: vi.fn(),
  admin: vi.fn(),
  temporary: vi.fn(),
}));

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validator: { parse: (value: unknown) => unknown } | undefined;
    const builder = {
      validator: (schema: typeof validator) => {
        validator = schema;
        return builder;
      },
      handler:
        (handler: (context: { data: unknown }) => Promise<unknown>) =>
        async (options: { data?: unknown } = {}) =>
          handler({ data: validator ? validator.parse(options.data) : options.data }),
    };
    return builder;
  },
}));

vi.mock("../../src/services/account.server", () => ({
  accountClient: clients.account,
  requireAccount: clients.require,
  accountAdminClient: clients.admin,
  temporaryAccountClient: clients.temporary,
  accountConfiguration: vi.fn(),
  accountCallback: vi.fn(),
  googleAccountCallback: vi.fn(),
  setGoogleOAuthTermsAcceptance: vi.fn(),
  checkAccountError: vi.fn(),
}));

import { deleteAccount, requestAccountDeletionCode } from "../../src/services/account-service";
import { ADMIN_ALLOWED_EMAIL } from "../../src/config/admin-identity";

const user = {
  id: "user-42",
  email: "pessoa@example.test",
  email_confirmed_at: "2026-12-01T00:00:00.000Z",
};

beforeEach(() => {
  vi.resetAllMocks();
  clients.account.mockReturnValue({ auth });
  clients.require.mockResolvedValue({ client: { auth }, user });
  clients.temporary.mockReturnValue({ auth: challengeAuth });
  clients.admin.mockReturnValue({ auth: { admin: { deleteUser } }, from: adminFrom });
  adminFrom.mockReturnValue(operatorLookup);
  operatorLookup.select.mockReturnValue(operatorLookup);
  operatorLookup.eq.mockReturnValue(operatorLookup);
  operatorLookup.maybeSingle.mockResolvedValue({ data: null, error: null });
  challengeAuth.signInWithOtp.mockResolvedValue({
    data: { user: null, session: null },
    error: null,
  });
  challengeAuth.verifyOtp.mockResolvedValue({
    data: { user, session: { access_token: "temporary-test-token" } },
    error: null,
  });
  challengeAuth.signOut.mockResolvedValue({ error: null });
  auth.signOut.mockResolvedValue({ error: null });
  deleteUser.mockResolvedValue({ data: { user }, error: null });
});

describe("account deletion service", () => {
  it("sends an email sign-in code without creating accounts", async () => {
    await expect(requestAccountDeletionCode()).resolves.toEqual({ ok: true });
    expect(clients.require).toHaveBeenCalledWith();
    expect(challengeAuth.signInWithOtp).toHaveBeenCalledWith({
      email: user.email,
      options: { shouldCreateUser: false },
    });
    expect(adminFrom).toHaveBeenCalledWith("catalog_operators");
  });

  it("surfaces the email OTP rate limit without starting a verification", async () => {
    challengeAuth.signInWithOtp.mockResolvedValue({
      error: { status: 429, code: "over_email_send_rate_limit" },
    });

    await expect(requestAccountDeletionCode()).rejects.toThrow(/muitas solicitações/i);
    expect(challengeAuth.verifyOtp).not.toHaveBeenCalled();
  });

  it("deletes only after the authenticated user's email code is verified", async () => {
    await expect(
      deleteAccount({ data: { token: "123456", confirmation: "EXCLUIR MINHA CONTA" } }),
    ).resolves.toEqual({ ok: true });

    expect(challengeAuth.verifyOtp).toHaveBeenCalledWith({
      email: user.email,
      token: "123456",
      type: "email",
    });
    expect(deleteUser).toHaveBeenCalledWith(user.id, false);
    expect(challengeAuth.verifyOtp.mock.invocationCallOrder[0]).toBeLessThan(
      deleteUser.mock.invocationCallOrder[0],
    );
    expect(challengeAuth.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("keeps the account when the email code is invalid", async () => {
    challengeAuth.verifyOtp.mockResolvedValue({
      data: { user: null, session: null },
      error: { code: "otp_expired" },
    });

    await expect(
      deleteAccount({ data: { token: "123456", confirmation: "EXCLUIR MINHA CONTA" } }),
    ).rejects.toThrow(/código.*inválido/i);
    expect(deleteUser).not.toHaveBeenCalled();
    expect(auth.signOut).not.toHaveBeenCalled();
    expect(challengeAuth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("keeps the account when the verified code belongs to another identity", async () => {
    challengeAuth.verifyOtp.mockResolvedValue({
      data: { user: { ...user, id: "another-user" }, session: { access_token: "other-token" } },
      error: null,
    });

    await expect(
      deleteAccount({ data: { token: "123456", confirmation: "EXCLUIR MINHA CONTA" } }),
    ).rejects.toThrow(/código.*inválido/i);

    expect(deleteUser).not.toHaveBeenCalled();
    expect(auth.signOut).not.toHaveBeenCalled();
    expect(challengeAuth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("does not verify or delete when the server has no private admin key", async () => {
    clients.admin.mockImplementation(() => {
      throw new Error("Chave privada não configurada.");
    });

    await expect(
      deleteAccount({ data: { token: "123456", confirmation: "EXCLUIR MINHA CONTA" } }),
    ).rejects.toThrow(/chave privada/i);
    expect(challengeAuth.verifyOtp).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("blocks self-service deletion for active administrative accounts", async () => {
    operatorLookup.maybeSingle.mockResolvedValue({ data: { user_id: user.id }, error: null });

    await expect(
      deleteAccount({ data: { token: "123456", confirmation: "EXCLUIR MINHA CONTA" } }),
    ).rejects.toThrow(/acesso administrativo/i);

    expect(challengeAuth.verifyOtp).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("blocks the configured administrator even before the operator table is installed", async () => {
    clients.require.mockResolvedValue({
      client: { auth },
      user: { ...user, email: ADMIN_ALLOWED_EMAIL },
    });

    await expect(
      deleteAccount({ data: { token: "123456", confirmation: "EXCLUIR MINHA CONTA" } }),
    ).rejects.toThrow(/acesso administrativo/i);

    expect(adminFrom).not.toHaveBeenCalled();
    expect(challengeAuth.verifyOtp).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it.each(["42501", "PGRST205"])(
    "fails closed when administrative access cannot be checked (%s)",
    async (code) => {
      operatorLookup.maybeSingle.mockResolvedValue({ data: null, error: { code } });

      await expect(
        deleteAccount({ data: { token: "123456", confirmation: "EXCLUIR MINHA CONTA" } }),
      ).rejects.toThrow(/não foi possível confirmar.*acesso administrativo/i);

      expect(challengeAuth.verifyOtp).not.toHaveBeenCalled();
      expect(deleteUser).not.toHaveBeenCalled();
    },
  );

  it("keeps the session when linked data prevents deletion", async () => {
    deleteUser.mockResolvedValue({ data: { user: null }, error: { code: "23503" } });

    await expect(
      deleteAccount({ data: { token: "123456", confirmation: "EXCLUIR MINHA CONTA" } }),
    ).rejects.toThrow(/exclusão não foi concluída/i);
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it("does not expose internal errors when the deletion result is uncertain", async () => {
    deleteUser.mockRejectedValue(new Error("private auth endpoint detail"));

    await expect(
      deleteAccount({ data: { token: "123456", confirmation: "EXCLUIR MINHA CONTA" } }),
    ).rejects.toThrow(/não foi possível confirmar o resultado/i);
    expect(auth.signOut).not.toHaveBeenCalled();
  });
});
