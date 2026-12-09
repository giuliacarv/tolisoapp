import { beforeEach, describe, expect, it, vi } from "vitest";

const mfa = vi.hoisted(() => ({
  listFactors: vi.fn(),
  getAuthenticatorAssuranceLevel: vi.fn(),
  enroll: vi.fn(),
  challenge: vi.fn(),
  verify: vi.fn(),
  unenroll: vi.fn(),
}));
const auth = vi.hoisted(() => ({
  getUser: vi.fn(),
  signInWithPassword: vi.fn(),
  mfa,
}));
const clients = vi.hoisted(() => ({ account: vi.fn(), require: vi.fn() }));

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
  temporaryAccountClient: vi.fn(),
  accountConfiguration: vi.fn(),
  accountCallback: vi.fn(),
  googleAccountCallback: vi.fn(),
  setGoogleOAuthTermsAcceptance: vi.fn(),
  checkAccountError: vi.fn(),
}));

import {
  beginMfaEnrollment,
  disableMfa,
  getMfaStatus,
  signIn,
  verifyMfaChallenge,
  verifyMfaEnrollment,
} from "../../src/services/account-service";

const user = { id: "user-1", email: "person@example.invalid" };
const factor = {
  id: "123e4567-e89b-42d3-a456-426614174000",
  factor_type: "totp",
  status: "verified",
};
const secretCode = "123456";

beforeEach(() => {
  vi.resetAllMocks();
  clients.account.mockReturnValue({ auth });
  clients.require.mockResolvedValue({ client: { auth }, user });
  auth.getUser.mockResolvedValue({ data: { user }, error: null });
  auth.signInWithPassword.mockResolvedValue({ data: { user }, error: null });
  mfa.listFactors.mockResolvedValue({
    data: { all: [factor], totp: [factor], phone: [] },
    error: null,
  });
  mfa.getAuthenticatorAssuranceLevel.mockResolvedValue({
    data: { currentLevel: "aal1", nextLevel: "aal2" },
    error: null,
  });
  mfa.enroll.mockResolvedValue({
    data: {
      id: "123e4567-e89b-42d3-b456-426614174000",
      totp: { qr_code: "data:image/svg+xml,test", secret: "test-secret", uri: "otpauth://test" },
    },
    error: null,
  });
  mfa.challenge.mockResolvedValue({ data: { id: "challenge-1" }, error: null });
  mfa.verify.mockResolvedValue({ data: { user }, error: null });
  mfa.unenroll.mockResolvedValue({ data: { id: "factor-1" }, error: null });
});

describe("MFA account service", () => {
  it("requires a TOTP challenge after password sign-in when the session is aal1", async () => {
    await expect(
      signIn({ data: { email: user.email, password: "current-password" } }),
    ).resolves.toEqual({
      ok: true,
      mfaRequired: true,
      factorId: factor.id,
    });
  });

  it("reports the enrolled factor and whether this session needs a challenge", async () => {
    await expect(getMfaStatus()).resolves.toEqual({
      enabled: true,
      factorId: factor.id,
      requiresChallenge: true,
    });
  });

  it("starts TOTP enrollment and returns setup material only to the authenticated user", async () => {
    mfa.listFactors.mockResolvedValue({ data: { all: [], totp: [], phone: [] }, error: null });
    await expect(beginMfaEnrollment()).resolves.toEqual({
      factorId: "123e4567-e89b-42d3-b456-426614174000",
      qrCode: "data:image/svg+xml,test",
      secret: "test-secret",
    });
    expect(mfa.enroll).toHaveBeenCalledWith({ factorType: "totp", friendlyName: "pescapromo.com" });
  });

  it("verifies a pending factor using a challenge before marking enrollment complete", async () => {
    mfa.listFactors.mockResolvedValue({
      data: {
        all: [
          {
            id: "123e4567-e89b-42d3-b456-426614174000",
            factor_type: "totp",
            status: "unverified",
          },
        ],
        totp: [{ id: "123e4567-e89b-42d3-b456-426614174000", status: "unverified" }],
        phone: [],
      },
      error: null,
    });
    await expect(
      verifyMfaEnrollment({
        data: { factorId: "123e4567-e89b-42d3-b456-426614174000", code: secretCode },
      }),
    ).resolves.toEqual({ ok: true });
    expect(mfa.challenge).toHaveBeenCalledWith({
      factorId: "123e4567-e89b-42d3-b456-426614174000",
    });
    expect(mfa.verify).toHaveBeenCalledWith({
      factorId: "123e4567-e89b-42d3-b456-426614174000",
      challengeId: "challenge-1",
      code: secretCode,
    });
  });

  it("rejects a factor that does not belong to the authenticated user's verified TOTP factors", async () => {
    await expect(
      verifyMfaChallenge({
        data: { factorId: "123e4567-e89b-42d3-a456-426614174001", code: secretCode },
      }),
    ).rejects.toThrow();
    expect(mfa.challenge).not.toHaveBeenCalled();
  });

  it("challenges before removing an enrolled factor", async () => {
    await expect(disableMfa({ data: { factorId: factor.id, code: secretCode } })).resolves.toEqual({
      ok: true,
    });
    expect(mfa.verify).toHaveBeenCalled();
    expect(mfa.unenroll).toHaveBeenCalledWith({ factorId: factor.id });
  });

  it("keeps the enrolled factor when the removal challenge fails", async () => {
    mfa.verify.mockResolvedValue({ error: { code: "mfa_verification_failed" } });
    await expect(disableMfa({ data: { factorId: factor.id, code: "000000" } })).rejects.toThrow();
    expect(mfa.unenroll).not.toHaveBeenCalled();
  });
});
