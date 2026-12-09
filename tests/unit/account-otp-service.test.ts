import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  verifyOtp: vi.fn(),
  updateUser: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  mfa: {
    getAuthenticatorAssuranceLevel: vi.fn(),
    listFactors: vi.fn(),
    challenge: vi.fn(),
    verify: vi.fn(),
  },
}));
const authenticatedAuth = vi.hoisted(() => ({ updateUser: vi.fn() }));
const clients = vi.hoisted(() => ({ temporary: vi.fn(), require: vi.fn(), admin: vi.fn() }));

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
  temporaryAccountClient: clients.temporary,
  requireAccount: clients.require,
  accountClient: vi.fn(),
  accountAdminClient: clients.admin,
  accountConfiguration: vi.fn(),
  accountCallback: vi.fn(),
  checkAccountError: vi.fn(),
}));

import {
  activateAccount,
  changePassword,
  confirmSignup,
  updatePassword,
} from "../../src/services/account-service";
import { accountActivation } from "../../src/domain/account";

const code = { email: "person@example.invalid", token: "123456" };
const reset = { ...code, password: "new-test-password" };
const link = { token: "a".repeat(56) };

beforeEach(() => {
  vi.resetAllMocks();
  clients.temporary.mockReturnValue({ auth });
  clients.require.mockResolvedValue({
    client: { auth: authenticatedAuth },
    user: { id: "user-1", email: code.email },
  });
  auth.signInWithPassword.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
  auth.verifyOtp.mockResolvedValue({
    data: {
      user: { email: code.email, email_confirmed_at: "2026-12-03T12:00:00Z" },
      session: { access_token: "test-only" },
    },
    error: null,
  });
  auth.updateUser.mockResolvedValue({ error: null });
  auth.signOut.mockResolvedValue({ error: null });
  auth.mfa.getAuthenticatorAssuranceLevel.mockResolvedValue({
    data: { currentLevel: "aal1", nextLevel: "aal1" },
    error: null,
  });
  auth.mfa.listFactors.mockResolvedValue({ data: { totp: [], phone: [] }, error: null });
  auth.mfa.challenge.mockResolvedValue({ data: { id: "challenge-1" }, error: null });
  auth.mfa.verify.mockResolvedValue({ error: null });
  authenticatedAuth.updateUser.mockResolvedValue({ error: null });
});

describe("confirmation and recovery server boundaries", () => {
  it("verifies signup with the email purpose without returning a session", async () => {
    await expect(confirmSignup({ data: link })).resolves.toEqual({ ok: true });
    expect(auth.verifyOtp).toHaveBeenCalledWith({ token_hash: link.token, type: "signup" });
    expect(clients.require).not.toHaveBeenCalled();
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("rejects a missing recovery code before creating a client", async () => {
    await expect(updatePassword({ data: { ...reset, token: "" } })).rejects.toThrow();
    expect(clients.temporary).not.toHaveBeenCalled();
    expect(clients.require).not.toHaveBeenCalled();
  });

  it("requires recovery verification before changing the password", async () => {
    await expect(updatePassword({ data: reset })).resolves.toEqual({ ok: true });
    expect(auth.verifyOtp).toHaveBeenCalledWith({ ...code, type: "recovery" });
    expect(auth.updateUser).toHaveBeenCalledWith({ password: reset.password });
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "global" });
    expect(auth.verifyOtp.mock.invocationCallOrder[0]).toBeLessThan(
      auth.updateUser.mock.invocationCallOrder[0],
    );
    expect(clients.require).not.toHaveBeenCalled();
  });

  it("does not change a password when Auth rejects an expired or wrong code", async () => {
    auth.verifyOtp.mockResolvedValue({
      data: { user: null, session: null },
      error: { code: "otp_expired" },
    });
    await expect(updatePassword({ data: reset })).rejects.toThrow();
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("rejects a verification result without a recovery session", async () => {
    auth.verifyOtp.mockResolvedValue({
      data: { user: { email: code.email }, session: null },
      error: null,
    });
    await expect(updatePassword({ data: reset })).rejects.toThrow();
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("reports a password update failure after a valid code", async () => {
    auth.updateUser.mockResolvedValue({ error: { code: "weak_password" } });
    await expect(updatePassword({ data: reset })).rejects.toThrow();
  });

  it("does not report confirmation success for an unconfirmed identity", async () => {
    auth.verifyOtp.mockResolvedValue({
      data: { user: { email: code.email, email_confirmed_at: null }, session: null },
      error: null,
    });
    await expect(confirmSignup({ data: link })).rejects.toThrow();
  });

  it("requires an authenticator code before resetting a password for an MFA account", async () => {
    auth.mfa.getAuthenticatorAssuranceLevel.mockResolvedValue({
      data: { currentLevel: "aal1", nextLevel: "aal2" },
      error: null,
    });
    auth.mfa.listFactors.mockResolvedValue({
      data: { totp: [{ id: "factor-1", status: "verified" }], phone: [] },
      error: null,
    });

    await expect(updatePassword({ data: reset })).resolves.toEqual({
      ok: false,
      reason: "mfa_required",
    });
    expect(auth.updateUser).not.toHaveBeenCalled();
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("verifies the authenticator before resetting an MFA account password", async () => {
    auth.mfa.getAuthenticatorAssuranceLevel.mockResolvedValue({
      data: { currentLevel: "aal1", nextLevel: "aal2" },
      error: null,
    });
    auth.mfa.listFactors.mockResolvedValue({
      data: { totp: [{ id: "factor-1", status: "verified" }], phone: [] },
      error: null,
    });

    await expect(updatePassword({ data: { ...reset, mfaCode: "654321" } })).resolves.toEqual({
      ok: true,
    });
    expect(auth.mfa.challenge).toHaveBeenCalledWith({ factorId: "factor-1" });
    expect(auth.mfa.verify).toHaveBeenCalledWith({
      factorId: "factor-1",
      challengeId: "challenge-1",
      code: "654321",
    });
    expect(auth.updateUser).toHaveBeenCalledWith({ password: reset.password });
    expect(auth.mfa.verify.mock.invocationCallOrder[0]).toBeLessThan(
      auth.updateUser.mock.invocationCallOrder[0],
    );
  });

  it("validates the new password before consuming the recovery code", async () => {
    await expect(updatePassword({ data: { ...reset, password: "short" } })).rejects.toThrow();
    expect(auth.verifyOtp).not.toHaveBeenCalled();
  });

  it("reports that the password changed when ending previous sessions fails", async () => {
    auth.signOut.mockResolvedValue({ error: { code: "unexpected_failure" } });
    await expect(updatePassword({ data: reset })).rejects.toThrow("Senha atualizada");
    expect(auth.updateUser).toHaveBeenCalledWith({ password: reset.password });
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "global" });
  });

  it("changes an authenticated user's password on the verified session after checking the current password", async () => {
    await expect(
      changePassword({
        data: { currentPassword: "current-test-password", password: "new-test-password" },
      }),
    ).resolves.toEqual({ ok: true });
    expect(clients.require).toHaveBeenCalledOnce();
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: code.email,
      password: "current-test-password",
    });
    expect(auth.updateUser).not.toHaveBeenCalled();
    expect(authenticatedAuth.updateUser).toHaveBeenCalledWith({ password: "new-test-password" });
    expect(auth.signInWithPassword.mock.invocationCallOrder[0]).toBeLessThan(
      authenticatedAuth.updateUser.mock.invocationCallOrder[0],
    );
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("keeps the password unchanged when current-password validation fails", async () => {
    auth.signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { code: "invalid_credentials" },
    });
    await expect(
      changePassword({
        data: { currentPassword: "wrong-test-password", password: "new-test-password" },
      }),
    ).rejects.toThrow("A senha atual não confere.");
    expect(auth.updateUser).not.toHaveBeenCalled();
    expect(authenticatedAuth.updateUser).not.toHaveBeenCalled();
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("does not change another user's password even when supplied credentials belong to them", async () => {
    auth.signInWithPassword.mockResolvedValue({
      data: { user: { id: "different-user" } },
      error: null,
    });
    await expect(
      changePassword({
        data: { currentPassword: "current-test-password", password: "new-test-password" },
      }),
    ).rejects.toThrow("A senha atual não confere.");
    expect(auth.updateUser).not.toHaveBeenCalled();
    expect(authenticatedAuth.updateUser).not.toHaveBeenCalled();
  });
});

describe("activation reward and email proof", () => {
  const user = {
    id: "user-1",
    email: code.email,
    created_at: "2026-12-01T12:00:00Z",
    app_metadata: { activation_required: true },
  };
  const signupLink = { ...link, whatsapp: "(11) 91234-5678" };

  it("allows seven days and awards the credit only within the window", () => {
    const deadline = Date.parse("2026-12-08T12:00:00Z");
    expect(accountActivation(user, deadline)?.overdue).toBe(false);
    expect(accountActivation(user, deadline + 1)?.overdue).toBe(true);
    for (const [time, rewardEarned] of [
      [deadline, true],
      [deadline + 1, false],
    ] as const) {
      expect(
        accountActivation(
          {
            ...user,
            app_metadata: { ...user.app_metadata, activated_at: new Date(time).toISOString() },
          },
          time,
        ),
      ).toMatchObject({ pending: false, overdue: false, rewardEarned });
    }
  });

  it("requires WhatsApp and refuses a link for another account", async () => {
    await expect(activateAccount({ data: { ...link, whatsapp: "" } })).rejects.toThrow();
    expect(clients.require).not.toHaveBeenCalled();
    clients.require.mockResolvedValue({ user });
    auth.verifyOtp.mockResolvedValue({
      data: { user: { id: "other", email: code.email }, session: { access_token: "test" } },
      error: null,
    });
    await expect(activateAccount({ data: signupLink })).rejects.toThrow("Link inválido");
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(clients.admin).not.toHaveBeenCalled();
  });

  it("records activation and the normalized WhatsApp only after verifying a matching link", async () => {
    clients.require.mockResolvedValue({ user });
    auth.verifyOtp.mockResolvedValue({
      data: { user, session: { access_token: "test" } },
      error: null,
    });
    const rpc = vi.fn().mockResolvedValue({ data: "2026-12-03T12:00:00Z", error: null });
    clients.admin.mockReturnValue({ rpc });
    await expect(activateAccount({ data: signupLink })).resolves.toEqual({
      ok: true,
      rewardEarned: true,
    });
    expect(auth.verifyOtp).toHaveBeenCalledWith({ token_hash: link.token, type: "magiclink" });
    expect(rpc).toHaveBeenCalledWith("complete_consumer_activation", {
      account_id: user.id,
      verified_email: user.email,
      whatsapp: "11912345678",
    });
  });
});
