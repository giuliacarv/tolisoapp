import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  getUser: vi.fn(),
  mfa: { getAuthenticatorAssuranceLevel: vi.fn() },
}));
const mockClient = vi.hoisted(() => ({ auth }));
const createClient = vi.hoisted(() => vi.fn(() => ({ auth: { admin: {} } })));

vi.mock("@supabase/ssr", () => ({ createServerClient: vi.fn(() => mockClient) }));
vi.mock("@supabase/supabase-js", () => ({ createClient }));
vi.mock("@tanstack/react-start/server", () => ({
  getCookies: () => ({}),
  setCookie: vi.fn(),
  setResponseHeader: vi.fn(),
  getRequestUrl: () => new URL("https://example.test/minha-conta"),
}));
vi.mock("../../src/services/catalog-connection", () => ({
  resolvePublicCatalogConfig: () => ({
    kind: "configured",
    config: { base: "https://project.supabase.co", key: "publishable-test-key" },
  }),
}));

import { accountAdminClient, requireAccount } from "../../src/services/account.server";

beforeEach(() => {
  vi.resetAllMocks();
  auth.getUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
  createClient.mockClear();
  auth.mfa.getAuthenticatorAssuranceLevel.mockResolvedValue({
    data: { currentLevel: "aal1", nextLevel: "aal2" },
    error: null,
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("requireAccount MFA enforcement", () => {
  it("blocks account operations while an enrolled factor has not been verified", async () => {
    await expect(requireAccount()).rejects.toThrow(/duas etapas/i);
  });

  it("allows the second-factor challenge flow to read the pending session", async () => {
    await expect(requireAccount({ allowMfaPending: true })).resolves.toMatchObject({
      user: { id: "user-1" },
    });
  });

  it("allows account operations after the session reaches aal2", async () => {
    auth.mfa.getAuthenticatorAssuranceLevel.mockResolvedValue({
      data: { currentLevel: "aal2", nextLevel: "aal2" },
      error: null,
    });
    await expect(requireAccount()).resolves.toMatchObject({ user: { id: "user-1" } });
  });
});

describe("account admin client", () => {
  it("uses the private server key and disables persisted sessions", () => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "server-only-test-key");

    accountAdminClient();

    expect(createClient).toHaveBeenCalledWith(
      "https://project.supabase.co",
      "server-only-test-key",
      {
        auth: { persistSession: false, autoRefreshToken: false },
      },
    );
  });

  it("refuses admin access when no private key is configured", () => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");

    expect(() => accountAdminClient()).toThrow(/chave privada/i);
    expect(createClient).not.toHaveBeenCalled();
  });
});
