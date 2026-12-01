import { accountErrorMessage } from "@/lib/account-feedback";
import { useState } from "react";
import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { getAccount, updatePassword } from "@/services/account-service";
import { passwordSchema } from "@/domain/account";
import { AuthShell, authInput, authButton, authLink } from "@/components/auth/auth-shell";
import { useHydrated } from "@/hooks/use-hydrated";

export const Route = createFileRoute("/redefinir-senha")({
  head: () => ({
    meta: [{ title: "Redefinir senha | EconomizAI" }, { name: "robots", content: "noindex" }],
  }),
  beforeLoad: async () => {
    const account = await getAccount();
    if (!account.user) throw redirect({ href: "/recuperar-senha?sessionExpired=1" });
  },
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const hydrated = useHydrated();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<{
    password?: string;
    confirmation?: string;
    request?: string;
  }>({});
  return (
    <AuthShell
      eyebrow="Segurança"
      title="Escolha uma nova senha"
      description="Use pelo menos 8 caracteres e uma senha exclusiva."
      footer={
        <Link to="/minha-conta" className={authLink}>
          Voltar para minha conta
        </Link>
      }
    >
      <form
        method="post"
        noValidate
        className="space-y-5"
        onSubmit={async (event) => {
          event.preventDefault();
          if (pending) return;
          const parsed = passwordSchema.safeParse(password);
          const nextErrors = {
            password: parsed.success ? undefined : parsed.error.issues[0]?.message,
            confirmation:
              password !== confirmation || !confirmation
                ? "Repita a mesma senha nos dois campos."
                : undefined,
          };
          setErrors(nextErrors);
          if (nextErrors.password || nextErrors.confirmation) return;
          setPending(true);
          try {
            await updatePassword({ data: { password }, signal: AbortSignal.timeout(30000) });
            toast.success("Senha atualizada.");
            window.location.assign("/minha-conta");
          } catch (error) {
            setErrors({
              request: accountErrorMessage(
                error,
                "Não foi possível alterar a senha. Tente novamente.",
              ),
            });
          } finally {
            setPending(false);
          }
        }}
      >
        {!hydrated ? <p role="status">Preparando formulário seguro…</p> : null}
        <noscript>Ative o JavaScript para alterar sua senha com segurança.</noscript>
        {errors.request ? (
          <p role="alert" className="text-sm text-destructive">
            {errors.request}
          </p>
        ) : null}
        <fieldset disabled={!hydrated || pending} className="min-w-0 space-y-5">
          <label className="block text-sm font-semibold">
            Nova senha
            <input
              required
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "new-password-error" : undefined}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={`${authInput} mt-2 w-full px-3`}
            />
          </label>
          {errors.password ? (
            <p id="new-password-error" role="alert" className="text-sm text-destructive">
              {errors.password}
            </p>
          ) : null}
          <label className="block text-sm font-semibold">
            Confirmar nova senha
            <input
              required
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              aria-invalid={Boolean(errors.confirmation)}
              aria-describedby={errors.confirmation ? "confirmation-error" : undefined}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              className={`${authInput} mt-2 w-full px-3`}
            />
          </label>
          {errors.confirmation ? (
            <p id="confirmation-error" role="alert" className="text-sm text-destructive">
              {errors.confirmation}
            </p>
          ) : null}
          <button disabled={pending} className={`${authButton} w-full`} type="submit">
            {pending ? "Salvando…" : "Salvar nova senha"}
          </button>
        </fieldset>
      </form>
    </AuthShell>
  );
}
