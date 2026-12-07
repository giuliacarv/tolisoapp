import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  verifyOtp: vi.fn(),
  updateUser: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
}));
const clients = vi.hoisted(() => ({ temporary: vi.fn(), require: vi.fn() }));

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
  accountConfiguration: vi.fn(),
  accountCallback: vi.fn(),
  checkAccountError: vi.fn(),
}));

import { changePassword, confirmSignup, updatePassword } from "../../src/services/account-service";

const code = { email: "person@example.invalid", token: "123456" };
const reset = { ...code, password: "new-test-password" };

beforeEach(() => {
  vi.resetAllMocks();
  clients.temporary.mockReturnValue({ auth });
  clients.require.mockResolvedValue({
    client: { auth },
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
});

describe("confirmation and recovery server boundaries", () => {
  it("verifies signup with the email purpose without returning a session", async () => {
    await expect(confirmSignup({ data: code })).resolves.toEqual({ ok: true });
    expect(auth.verifyOtp).toHaveBeenCalledWith({ ...code, type: "email" });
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
    await expect(confirmSignup({ data: code })).rejects.toThrow();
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

  it("changes an authenticated user's password only after validating the current password", async () => {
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
    expect(auth.updateUser).toHaveBeenCalledWith({ password: "new-test-password" });
    expect(auth.signInWithPassword.mock.invocationCallOrder[0]).toBeLessThan(
      auth.updateUser.mock.invocationCallOrder[0],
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
  });
});
