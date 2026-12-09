import { createFileRoute, Link, type SearchSchemaInput } from "@tanstack/react-router";

import { AuthShell, authLink } from "@/components/auth/auth-shell";

import { SignUpForm } from "@/components/auth/signup-form";
import { buildNoIndexHead } from "@/lib/seo";

export const Route = createFileRoute("/criar-conta")({
  validateSearch: (
    search: Record<string, unknown> & SearchSchemaInput,
  ): { oauthError?: boolean; googleSignup?: boolean } => ({
    googleSignup: ["1", "true"].includes(String(search.googleSignup)) ? true : undefined,
    oauthError:
      search.oauthError === "1" || search.oauthError === 1 || search.oauthError === true
        ? true
        : undefined,
  }),
  head: () =>
    buildNoIndexHead(
      "Criar conta",
      "Crie sua conta PescaOferta para sincronizar perfil, favoritos e histórico.",
    ),
  component: SignUpPage,
});

function SignUpPage() {
  const search = Route.useSearch();

  return (
    <AuthShell
      tab="criar"
      eyebrow="Seu espaço no pescapromo.com"
      title="Guarde seus achados. Leve com você."
      description="Crie sua conta para sincronizar seu perfil, favoritos e histórico nos dispositivos em que entrar."
      footer={
        <>
          Já tem conta?{" "}
          <Link to="/entrar" className={authLink}>
            Entrar
          </Link>
        </>
      }
    >
      {search.googleSignup ? (
        <p role="status" className="mb-5 text-sm">
          Para criar sua conta com o Google, aceite os termos e a política de privacidade e continue
          com o Google nesta tela.
        </p>
      ) : null}
      <SignUpForm oauthError={Boolean(search.oauthError)} />
    </AuthShell>
  );
}
