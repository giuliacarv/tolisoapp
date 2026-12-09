import { createFileRoute, Link, type SearchSchemaInput } from "@tanstack/react-router";

import { AuthShell, authLink } from "@/components/auth/auth-shell";

import { SignUpForm } from "@/components/auth/signup-form";
import { SITE_URL } from "@/config/site";

export const Route = createFileRoute("/criar-conta")({
  validateSearch: (
    search: Record<string, unknown> & SearchSchemaInput,
  ): { oauthError?: boolean } => ({
    oauthError:
      search.oauthError === "1" || search.oauthError === 1 || search.oauthError === true
        ? true
        : undefined,
  }),
  head: () => {
    const title = "Criar conta | pescapromo.com";
    const description = "Crie sua conta para sincronizar perfil, favoritos e histórico.";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "robots", content: "noindex" },
        { property: "og:type", content: "website" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
      ],
      links: [{ rel: "canonical", href: `${SITE_URL}/criar-conta` }],
    };
  },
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
      <SignUpForm oauthError={Boolean(search.oauthError)} />
    </AuthShell>
  );
}
