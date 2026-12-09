import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthShell, authLink } from "@/components/auth/auth-shell";
import { ConfirmEmailForm } from "@/components/auth/confirm-email-form";

export const Route = createFileRoute("/confirmar-email")({
  head: () => ({
    meta: [{ title: "Confirmar e-mail | pescapromo.com" }, { name: "robots", content: "noindex" }],
  }),
  component: ConfirmEmailPage,
});

function ConfirmEmailPage() {
  return (
    <AuthShell
      eyebrow="Sua conta"
      title="Confirme seu e-mail."
      description="Digite o e-mail do cadastro e o código recebido para ativar sua conta."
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
