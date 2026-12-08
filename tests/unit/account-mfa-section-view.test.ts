import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  status: { enabled: false, factorId: null as string | null, requiresChallenge: false },
}));

vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({ data: state.status, isPending: false, isError: false, refetch: vi.fn() }),
  useMutation: () => ({ isPending: false, isError: false, mutate: vi.fn(), reset: vi.fn() }),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock("../../src/services/account-service", () => ({
  beginMfaEnrollment: vi.fn(),
  disableMfa: vi.fn(),
  getMfaStatus: vi.fn(),
  verifyMfaEnrollment: vi.fn(),
}));

import { AccountMfaSection } from "../../src/components/account/account-mfa-section";

function markup() {
  return renderToStaticMarkup(createElement(AccountMfaSection, { userId: "user-1" }));
}

describe("account MFA section", () => {
  beforeEach(() => {
    state.status = { enabled: false, factorId: null, requiresChallenge: false };
  });

  it("offers setup while no second factor is active", () => {
    const html = markup();
    expect(html).toContain("Verificação em duas etapas (2FA)");
    expect(html).toContain("Ativar verificação em duas etapas");
    expect(html).toContain("Desativada");
  });

  it("offers verified removal when a factor is active", () => {
    state.status = {
      enabled: true,
      factorId: "123e4567-e89b-42d3-a456-426614174000",
      requiresChallenge: false,
    };
    const html = markup();
    expect(html).toContain("Ativa");
    expect(html).toContain("Desativar verificação em duas etapas");
  });
});
