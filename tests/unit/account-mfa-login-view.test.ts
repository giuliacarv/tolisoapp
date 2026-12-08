import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  search: { next: "/minha-conta#perfil" },
}));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({
    options,
    useSearch: () => state.search,
  }),
  Link: ({ children }: { children: unknown }) => children,
}));
vi.mock("../../src/hooks/use-account", () => ({
  useAccount: () => ({
    data: {
      configured: true,
      user: { id: "user-1", email: "person@example.invalid", name: "Pessoa" },
      mfaRequired: true,
      mfaFactorId: "123e4567-e89b-42d3-a456-426614174000",
    },
    isPending: false,
  }),
}));
vi.mock("../../src/hooks/use-hydrated", () => ({ useHydrated: () => true }));
vi.mock("../../src/components/auth/auth-shell", () => ({
  AuthShell: ({ children }: { children: unknown }) => children,
  authInput: "input",
  authLink: "link",
  authButton: "button",
}));
vi.mock("../../src/components/auth/google-oauth-section", () => ({
  GoogleOAuthSection: () => null,
}));
vi.mock("../../src/components/ui/form", () => ({
  Form: ({ children }: { children: unknown }) => children,
  FormControl: ({ children }: { children: unknown }) => children,
  FormField: () => null,
  FormItem: ({ children }: { children: unknown }) => children,
  FormLabel: ({ children }: { children: unknown }) => children,
  FormMessage: () => null,
}));
vi.mock("../../src/components/ui/input", () => ({
  Input: (props: Record<string, unknown>) => createElement("input", props),
}));
vi.mock("../../src/services/account-service", () => ({
  resendSignupConfirmation: vi.fn(),
  signIn: vi.fn(),
  verifyMfaChallenge: vi.fn(),
}));

import { Route } from "../../src/routes/entrar";

describe("login MFA challenge view", () => {
  it("shows the second-factor form for a signed-in session that needs aal2", () => {
    const route = Route as unknown as {
      options: { component: ComponentType };
    };
    const markup = renderToStaticMarkup(createElement(route.options.component));
    expect(markup).toContain("Verificação em duas etapas");
    expect(markup).toContain('autoComplete="one-time-code"');
    expect(markup).not.toContain("voce@email.com");
  });
});
