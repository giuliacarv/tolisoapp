import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";

import { CREDIT_QUEST_REWARDS, formatCreditCount } from "@/config/business-rules";
import { emailSchema, whatsappSchema } from "@/domain/account";
import { useAccount } from "@/hooks/use-account";
import { useHydrated } from "@/hooks/use-hydrated";
import { accountErrorMessage } from "@/lib/account-feedback";
import {
  activateAccount,
  confirmSignup,
  requestAccountActivation,
  resendSignupConfirmation,
} from "@/services/account-service";
import { authButton, authInput, authLink } from "./auth-shell";

export function ConfirmEmailForm() {
  const account = useAccount();
  const hydrated = useHydrated();
  const [link, setLink] = useState({ token: "", activation: false });
  const [value, setValue] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const activation = hash.get("ativacao");
    setLink({ token: activation ?? hash.get("cadastro") ?? "", activation: Boolean(activation) });
  }, []);

  const signedIn = Boolean(account.data?.user);
  const activation = account.data?.user?.activation;
  const mode = link.token ? (link.activation ? "activate" : "legacy") : "send";
  const needsEmail = mode === "send" && !signedIn;
  const needsWhatsApp = mode === "activate" && Boolean(activation?.pending);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hydrated || pending) return;
    setError("");
    setFeedback("");
    setFieldError("");
    const parsed = (needsWhatsApp ? whatsappSchema : emailSchema).safeParse(value);
    if ((needsEmail || needsWhatsApp) && !parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? "Confira o campo e tente novamente.");
      return;
    }

    const signal = AbortSignal.timeout(30_000);
    setPending(true);
    try {
      if (mode === "activate") {
        const result = await activateAccount({
          data: { token: link.token, whatsapp: value },
          signal,
        });
        setFeedback(
          result.rewardEarned
            ? "Conta ativada. Você ganhou " + formatCreditCount(CREDIT_QUEST_REWARDS.email) + "."
            : "Conta ativada.",
        );
      } else if (mode === "legacy") {
        await confirmSignup({ data: { token: link.token }, signal });
        setFeedback("E-mail confirmado. Entre para acessar sua conta.");
      } else if (signedIn) {
        await requestAccountActivation({ signal });
        setFeedback("Link enviado. Confira seu e-mail e a pasta de spam.");
      } else {
        await resendSignupConfirmation({ data: { email: value }, signal });
        setFeedback(
          "Se o cadastro estiver pendente, você receberá um link. Confira também o spam.",
        );
      }

      if (mode !== "send") {
        window.history.replaceState(window.history.state, "", window.location.pathname);
        setConfirmed(true);
      }
    } catch (failure) {
      setError(accountErrorMessage(failure, "Não foi possível concluir. Tente novamente."));
    } finally {
      setPending(false);
    }
  }

  if (confirmed || (!account.isPending && signedIn && activation && !activation.pending)) {
    return (
      <div className="space-y-4">
        <p role="status">{feedback || "Sua conta está ativada."}</p>
        {signedIn ? (
          <a href="/minha-conta" className={authButton}>
            Minha conta
          </a>
        ) : (
          <Link to="/entrar" className={authButton}>
            Entrar
          </Link>
        )}
      </div>
    );
  }

  if (!account.isPending && mode === "activate" && (!signedIn || account.data?.mfaRequired)) {
    return (
      <div className="space-y-4">
        <p>
          Entre com a conta que recebeu este link. Depois, volte a esta aba para concluir a
          ativação.
        </p>
        <a href="/entrar" target="_blank" rel="noopener" className={authButton}>
          Entrar em nova aba
        </a>
        <button type="button" onClick={() => void account.refetch()} className={authLink}>
          Já entrei. Continuar
        </button>
      </div>
    );
  }

  if (!account.isPending && signedIn && !activation && mode !== "legacy") {
    return <p role="status">Sua conta está com o acesso liberado.</p>;
  }

  return (
    <form
      method="post"
      noValidate
      className="space-y-4"
      onSubmit={onSubmit}
      aria-busy={!hydrated || pending || account.isPending}
    >
      {!hydrated || account.isPending ? <p role="status">Preparando formulário seguro…</p> : null}
      <noscript>Ative o JavaScript para confirmar seu e-mail com segurança.</noscript>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {feedback ? (
        <p role="status" className="text-sm">
          {feedback}
        </p>
      ) : null}
      {needsWhatsApp ? <p>Informe seu número de WhatsApp para concluir a ativação.</p> : null}
      <fieldset disabled={!hydrated || account.isPending || pending} className="min-w-0 space-y-4">
        {needsEmail || needsWhatsApp ? (
          <div>
            <label htmlFor="activation-contact" className="block text-sm font-semibold">
              {needsWhatsApp ? "Número de WhatsApp" : "E-mail"}
            </label>
            <input
              id="activation-contact"
              type={needsWhatsApp ? "tel" : "email"}
              autoComplete={needsWhatsApp ? "tel" : "email"}
              maxLength={needsWhatsApp ? 24 : 255}
              value={value}
              onChange={(event) => {
                setValue(event.target.value);
                setFieldError("");
              }}
              aria-invalid={Boolean(fieldError)}
              aria-describedby={fieldError ? "activation-contact-error" : undefined}
              className={authInput + " mt-2 w-full border px-3"}
            />
            {fieldError ? (
              <p
                id="activation-contact-error"
                role="alert"
                className="mt-2 text-sm text-destructive"
              >
                {fieldError}
              </p>
            ) : null}
          </div>
        ) : null}
        <button type="submit" className={authButton}>
          {pending
            ? "Aguarde…"
            : mode === "activate"
              ? "Ativar minha conta"
              : mode === "legacy"
                ? "Confirmar e-mail"
                : "Enviar link por e-mail"}
        </button>
        {mode === "activate" && error ? (
          <a href="/confirmar-email" className={authLink}>
            Solicitar outro link
          </a>
        ) : null}
      </fieldset>
    </form>
  );
}
