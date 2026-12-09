import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthShell, authLink } from "@/components/auth/auth-shell";
import { ConfirmEmailForm } from "@/components/auth/confirm-email-form";
import { buildNoIndexHead } from "@/lib/seo";

export const Route = createFileRoute("/confirmar-email")({
  head: () => buildNoIndexHead("Confirmar e-mail"),
  component: ConfirmEmailPage,
});

function ConfirmEmailPage() {
  return (
    <AuthShell
      eyebrow="Sua conta"
      title="Confirme seu e-mail."
      description="Use o link enviado ao seu e-mail para continuar."
      footer={
        <Link to="/entrar" className={authLink}>
          Voltar para entrar
        </Link>
      }
    >
      <ConfirmEmailForm />
    </AuthShell>
  );
}
