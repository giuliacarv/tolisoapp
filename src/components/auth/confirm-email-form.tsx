import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { accountCodeSchema, emailSchema } from "@/domain/account";
import { confirmSignup, resendSignupConfirmation } from "@/services/account-service";
import { accountErrorMessage } from "@/lib/account-feedback";
import { useHydrated } from "@/hooks/use-hydrated";
import { authButton, authInput, authLink } from "./auth-shell";

export function ConfirmEmailForm({ initialEmail = "" }: { initialEmail?: string }) {
  const hydrated = useHydrated();
  const [email, setEmail] = useState(initialEmail);
  const [token, setToken] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; token?: string }>({});

  if (confirmed) {
    return (
      <div role="status" className="space-y-4">
        <p className="font-semibold">E-mail confirmado. Agora você pode entrar na sua conta.</p>
        <Link to="/entrar" className={authButton}>
          Ir para o login
        </Link>
      </div>
    );
  }

  async function resend() {
    if (pending) return;
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setFieldErrors({ email: parsed.error.issues[0]?.message });
      return;
    }
    setPending(true);
    setError("");
    setFeedback("");
    try {
      await resendSignupConfirmation({
        data: { email: parsed.data },
        signal: AbortSignal.timeout(30_000),
      });
      setFeedback(
        "Solicitação registrada. Se a conta precisa de confirmação, você receberá um novo código. Confira também o spam.",
      );
    } catch (failure) {
      setError(
        accountErrorMessage(failure, "Não foi possível reenviar. Aguarde e tente novamente."),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      method="post"
      noValidate
      className="space-y-5"
      aria-busy={!hydrated || pending}
      onSubmit={async (event) => {
        event.preventDefault();
        if (pending) return;
        setError("");
        setFeedback("");
        const parsed = accountCodeSchema.safeParse({ email, token });
        if (!parsed.success) {
          const errors = parsed.error.flatten().fieldErrors;
          setFieldErrors({ email: errors.email?.[0], token: errors.token?.[0] });
          return;
        }
        setFieldErrors({});
        setPending(true);
        try {
          await confirmSignup({ data: parsed.data, signal: AbortSignal.timeout(30_000) });
          setToken("");
          setConfirmed(true);
        } catch (failure) {
          setError(
            accountErrorMessage(
              failure,
              "Não foi possível confirmar. Confira o código ou solicite outro.",
            ),
          );
        } finally {
          setPending(false);
        }
      }}
    >
      {!hydrated && <p role="status">Preparando formulário seguro…</p>}
      <noscript>Ative o JavaScript para confirmar seu e-mail com segurança.</noscript>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {feedback && (
        <p role="status" className="text-sm">
          {feedback}
        </p>
      )}
      <fieldset disabled={!hydrated || pending} className="min-w-0 space-y-5">
        <div>
          <label htmlFor="confirmation-email" className="block text-sm font-semibold">
            E-mail
          </label>
          <input
            id="confirmation-email"
            type="email"
            autoComplete="email"
            maxLength={255}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "confirmation-email-error" : undefined}
            className={authInput + " mt-2 w-full border px-3"}
          />
          {fieldErrors.email && (
            <p id="confirmation-email-error" role="alert" className="mt-2 text-sm text-destructive">
              {fieldErrors.email}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="confirmation-token" className="block text-sm font-semibold">
            Código de confirmação
          </label>
          <input
            id="confirmation-token"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={8}
            value={token}
            onChange={(event) => setToken(event.target.value)}
            aria-invalid={Boolean(fieldErrors.token)}
            aria-describedby={
              fieldErrors.token ? "confirmation-token-error" : "confirmation-token-help"
            }
            className={authInput + " mt-2 w-full border px-3"}
          />
          <p id="confirmation-token-help" className="mt-2 text-sm text-muted-foreground">
            Digite o código recebido no e-mail. Se ele expirou, solicite outro.
          </p>
          {fieldErrors.token && (
            <p id="confirmation-token-error" role="alert" className="mt-2 text-sm text-destructive">
              {fieldErrors.token}
            </p>
          )}
        </div>
        <button type="submit" className={authButton}>
          {pending ? "Aguarde…" : "Confirmar e-mail"}
        </button>
        <button type="button" onClick={resend} className={authLink}>
          Reenviar confirmação
        </button>
      </fieldset>
    </form>
  );
}
