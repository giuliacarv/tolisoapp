import { accountErrorMessage } from "@/lib/account-feedback";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, EyeOff } from "lucide-react";
import { updatePassword } from "@/services/account-service";
import { resetPasswordSchema } from "@/domain/account";
import { AuthShell, authInput, authButton, authLink } from "@/components/auth/auth-shell";
import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/redefinir-senha")({
  head: () => ({
    meta: [{ title: "Redefinir senha | pescapromo.com" }, { name: "robots", content: "noindex" }],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const hydrated = useHydrated();
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [done, setDone] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<{
    email?: string;
    token?: string;
    mfaCode?: string;
    password?: string;
    confirmation?: string;
    request?: string;
  }>({});
  return (
    <AuthShell
      eyebrow="Segurança"
      title="Escolha uma nova senha."
      description="Informe seu e-mail, o código de recuperação e sua nova senha. Use pelo menos 8 caracteres."
      footer={
        <Link to="/recuperar-senha" className={authLink}>
          Solicitar novo código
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
          const parsed = resetPasswordSchema.safeParse({
            email,
            token,
            password,
            mfaCode: mfaCode.trim() || undefined,
          });
          const nextErrors = {
            email: parsed.success
              ? undefined
              : parsed.error.issues.find((issue) => issue.path[0] === "email")?.message,
            token: parsed.success
              ? undefined
              : parsed.error.issues.find((issue) => issue.path[0] === "token")?.message,
            mfaCode: parsed.success
              ? undefined
              : parsed.error.issues.find((issue) => issue.path[0] === "mfaCode")?.message,
            password: parsed.success
              ? undefined
              : parsed.error.issues.find((issue) => issue.path[0] === "password")?.message,
            confirmation:
              password !== confirmation || !confirmation
                ? "Repita a mesma senha nos dois campos."
                : undefined,
          };
          setErrors(nextErrors);
          if (!parsed.success || nextErrors.confirmation) return;
          setPending(true);
          try {
            const result = await updatePassword({
              data: parsed.data,
              signal: AbortSignal.timeout(30000),
            });
            if (result.ok === false && result.reason === "mfa_required") {
              setToken("");
              setErrors({
                token: "Solicite um novo código de recuperação para concluir.",
                mfaCode: "Informe o código do autenticador da sua conta.",
              });
              return;
            }
            setPassword("");
            setConfirmation("");
            setToken("");
            setMfaCode("");
            setDone(true);
          } catch (error) {
            const message = accountErrorMessage(
              error,
              "Não foi possível alterar a senha. Tente novamente.",
            );
            if (message === "Código de verificação inválido ou expirado.") {
              setToken("");
              setErrors({
                token: "Solicite um novo código de recuperação para concluir.",
                mfaCode: "Código do autenticador inválido ou expirado.",
              });
            } else if (message.startsWith("Código inválido ou expirado.")) {
              setToken("");
              setErrors({ token: message });
            } else {
              setErrors({ request: message });
            }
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
        {done ? (
          <div role="status">
            <p>Senha atualizada. Entre com sua nova senha.</p>
            <Link to="/entrar" className={authLink}>
              Entrar
            </Link>
          </div>
        ) : null}
        <fieldset disabled={!hydrated || pending || done} className="min-w-0 space-y-5">
          <div>
            <label htmlFor="reset-email" className="block text-sm font-semibold text-foreground">
              E-mail
            </label>
            <input
              id="reset-email"
              type="email"
              autoComplete="email"
              maxLength={255}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={cn(authInput, "mt-2 w-full border px-3")}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "reset-email-error" : undefined}
            />
            {errors.email ? (
              <p id="reset-email-error" role="alert" className="mt-2 text-sm text-destructive">
                {errors.email}
              </p>
            ) : null}
          </div>
          <div>
            <label htmlFor="reset-code" className="block text-sm font-semibold text-foreground">
              Código de recuperação
            </label>
            <input
              id="reset-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={8}
              value={token}
              onChange={(event) => setToken(event.target.value)}
              className={cn(authInput, "mt-2 w-full border px-3")}
              aria-invalid={Boolean(errors.token)}
              aria-describedby={errors.token ? "reset-code-error" : undefined}
            />
            {errors.token ? (
              <p id="reset-code-error" role="alert" className="mt-2 text-sm text-destructive">
                {errors.token}
              </p>
            ) : null}
          </div>
          <div>
            <label htmlFor="reset-mfa-code" className="block text-sm font-semibold text-foreground">
              Código do autenticador (se sua conta usar verificação em duas etapas)
            </label>
            <input
              id="reset-mfa-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={mfaCode}
              onChange={(event) => setMfaCode(event.target.value)}
              className={cn(authInput, "mt-2 w-full border px-3")}
              aria-invalid={Boolean(errors.mfaCode)}
              aria-describedby={errors.mfaCode ? "reset-mfa-code-error" : undefined}
            />
            {errors.mfaCode ? (
              <p id="reset-mfa-code-error" role="alert" className="mt-2 text-sm text-destructive">
                {errors.mfaCode}
              </p>
            ) : null}
          </div>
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
              Repita a nova senha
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
            {pending ? "Atualizando senha…" : "Redefinir senha"}
          </button>
        </fieldset>
      </form>
    </AuthShell>
  );
}
