import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  profileQuery: {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn(),
    upsert: vi.fn(),
  },
  auth: { updateUser: vi.fn() },
  from: vi.fn(),
  requireAccount: vi.fn(),
  accountCallback: vi.fn(),
  checkAccountError: vi.fn(),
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
  accountClient: vi.fn(),
  accountAdminClient: vi.fn(),
  temporaryAccountClient: vi.fn(),
  accountConfiguration: vi.fn(),
  accountCallback: mocks.accountCallback,
  googleAccountCallback: vi.fn(),
  setGoogleOAuthTermsAcceptance: vi.fn(),
  requireAccount: mocks.requireAccount,
  checkAccountError: mocks.checkAccountError,
}));

import { requestEmailChange, saveProfile } from "../../src/services/account-service";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.profileQuery.select.mockReturnValue(mocks.profileQuery);
  mocks.profileQuery.eq.mockReturnValue(mocks.profileQuery);
  mocks.profileQuery.upsert.mockResolvedValue({ error: null });
  mocks.from.mockReturnValue(mocks.profileQuery);
  mocks.requireAccount.mockResolvedValue({
    client: { auth: mocks.auth, from: mocks.from },
    user: { id: "authenticated-user", email: "person@example.invalid" },
  });
  mocks.accountCallback.mockReturnValue(
    "https://pescaoferta.example/auth/callback?next=%2Fminha-conta%23perfil",
  );
  mocks.auth.updateUser.mockResolvedValue({ error: null });
});

describe("profile server boundary", () => {
  it("saves the normalized name only for the authenticated account", async () => {
    const untrustedData = {
      fullName: "  Giulia Carvalho  ",
      userId: "another-user",
    };
    await expect(saveProfile({ data: untrustedData })).resolves.toEqual({ ok: true });

    expect(mocks.from).toHaveBeenCalledWith("profiles");
    expect(mocks.profileQuery.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: "authenticated-user",
        full_name: "Giulia Carvalho",
        updated_at: expect.any(String),
      }),
    );
  });

  it("requests an email change with the account profile callback", async () => {
    await expect(
      requestEmailChange({ data: { email: "  new@example.invalid  " } }),
    ).resolves.toEqual({ ok: true, pendingEmail: "new@example.invalid" });

    expect(mocks.accountCallback).toHaveBeenCalledWith("/minha-conta#perfil");
    expect(mocks.auth.updateUser).toHaveBeenCalledWith(
      { email: "new@example.invalid" },
      {
        emailRedirectTo: "https://pescaoferta.example/auth/callback?next=%2Fminha-conta%23perfil",
      },
    );
  });
});
