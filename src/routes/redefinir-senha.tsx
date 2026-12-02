import { accountErrorMessage } from "@/lib/account-feedback";
import { useState } from "react";
import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { getAccount, updatePassword } from "@/services/account-service";
import { passwordSchema } from "@/domain/account";
import { AuthShell, authInput, authButton, authLink } from "@/components/auth/auth-shell";
import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";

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
  const [showPassword, setShowPassword] = useState(false);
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
        aria-busy={!hydrated || pending}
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
          <p
            role="alert"
            className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-sm font-medium text-destructive"
          >
            {errors.request}
          </p>
        ) : null}
        <fieldset disabled={!hydrated || pending} className="min-w-0 space-y-5">
          <div>
            <label htmlFor="new-password" className="block text-sm font-semibold text-foreground">
              Nova senha
            </label>
            <div className="relative mt-2">
              <input
                id="new-password"
                required
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? "new-password-error" : undefined}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={cn(authInput, "w-full border px-3 pr-12")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-2xl text-muted-foreground transition-colors duration-200 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {showPassword ? (
                  <EyeOff className="size-4" strokeWidth={1.75} aria-hidden />
                ) : (
                  <Eye className="size-4" strokeWidth={1.75} aria-hidden />
                )}
              </button>
            </div>
            {errors.password ? (
              <p id="new-password-error" role="alert" className="mt-2 text-sm text-destructive">
                {errors.password}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="confirm-new-password"
              className="block text-sm font-semibold text-foreground"
            >
              Confirmar nova senha
            </label>
            <input
              id="confirm-new-password"
              required
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              aria-invalid={Boolean(errors.confirmation)}
              aria-describedby={errors.confirmation ? "confirmation-error" : undefined}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              className={cn(authInput, "mt-2 w-full border px-3")}
            />
            {errors.confirmation ? (
              <p id="confirmation-error" role="alert" className="mt-2 text-sm text-destructive">
                {errors.confirmation}
              </p>
            ) : null}
          </div>

          <button disabled={pending} className={authButton} type="submit">
            {pending ? "Salvando…" : "Salvar nova senha"}
          </button>
        </fieldset>
      </form>
    </AuthShell>
  );
}
