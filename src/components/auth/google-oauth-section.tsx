import { useId, useState } from "react";
import { Link } from "@tanstack/react-router";
import { LoaderCircle } from "lucide-react";

import { authLink } from "@/components/auth/auth-shell";
import { useAccount } from "@/hooks/use-account";
import { useHydrated } from "@/hooks/use-hydrated";
import { accountErrorMessage } from "@/lib/account-feedback";
import { cn } from "@/lib/utils";
import { startGoogleOAuth } from "@/services/account-service";

interface GoogleOAuthSectionProps {
  source: "signin" | "signup";
  next?: string;
  acceptedTerms?: boolean;
  onTermsRequired?: () => void | Promise<void>;
  disabled?: boolean;
}

export function GoogleOAuthSection({
  source,
  next,
  acceptedTerms = false,
  onTermsRequired,
  disabled = false,
}: GoogleOAuthSectionProps) {
  const hydrated = useHydrated();
  const account = useAccount();
  const termsId = useId();
  const [localTermsAccepted, setLocalTermsAccepted] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [starting, setStarting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (account.isPending || account.isError || !account.data?.configured) return null;

  const hasAcceptedTerms = source === "signin" ? localTermsAccepted : acceptedTerms;

  async function onContinueWithGoogle() {
    if (starting || disabled) return;
    if (!hasAcceptedTerms) {
      if (onTermsRequired) await onTermsRequired();
      else setTermsError(true);
      return;
    }

    setStarting(true);
    setErrorMessage(null);
    try {
      const result = await startGoogleOAuth({
        data: { next, source, acceptedTerms: true },
        signal: AbortSignal.timeout(30_000),
      });
      window.location.assign(result.url);
    } catch (error) {
      setErrorMessage(
        accountErrorMessage(
          error,
          "Não foi possível iniciar o acesso com o Google. Tente novamente.",
        ),
      );
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="space-y-4" aria-busy={starting || disabled}>
      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs font-medium text-muted-foreground">ou</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      {source === "signin" ? (
        <div className="space-y-2">
          <div className="flex items-start gap-3">
            <input
              id={termsId}
              type="checkbox"
              checked={localTermsAccepted}
              disabled={!hydrated || starting || disabled}
              onChange={(event) => {
                setLocalTermsAccepted(event.target.checked);
                setTermsError(false);
              }}
              className="mt-1 size-5 shrink-0 cursor-pointer accent-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-not-allowed"
            />
            <label
              htmlFor={termsId}
              className="min-h-11 cursor-pointer text-sm leading-relaxed text-foreground"
            >
              Li e aceito os termos de uso e a política de privacidade do pescapromo.com.
            </label>
          </div>
          <p className="flex flex-wrap gap-x-4 pl-8 text-sm">
            <Link to="/termos" className={authLink}>
              Ler termos de uso
            </Link>
            <Link to="/privacidade" className={authLink}>
              Ler política de privacidade
            </Link>
          </p>
          {termsError ? (
            <p role="alert" className="pl-8 text-sm text-destructive">
              É necessário aceitar os termos para continuar.
            </p>
          ) : null}
        </div>
      ) : null}

      <button
        type="button"
        onClick={onContinueWithGoogle}
        disabled={!hydrated || starting || disabled}
        aria-busy={starting}
        className={cn(
          "inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-full border border-border bg-card px-6 py-3 text-base font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60",
        )}
      >
        {starting ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <GoogleMark />}
        {starting ? "Conectando com o Google…" : "Continuar com Google"}
      </button>

      {errorMessage ? (
        <p role="alert" className="text-sm leading-relaxed text-destructive">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg className="size-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-1.9 4.7-4.1 6.2v5.2h6.6c3.9-3.6 6.1-8.9 6.1-15.1z"
      />
      <path
        fill="#34A853"
        d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.2c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.9-3.6-11.5-8.5H5.7v5.3C9.1 39.4 16 44 24 44z"
      />
      <path
        fill="#FBBC05"
        d="M12.5 27.3c-.4-1.2-.7-2.6-.7-4s.3-2.8.7-4v-5.3H5.7C4.3 16.7 3.5 20 3.5 23.3s.8 6.6 2.2 9.3l5.1-4 1.7-1.3z"
      />
      <path
        fill="#EA4335"
        d="M24 10.8c3 0 5.7 1 7.8 3l5.8-5.8C34.1 4.8 29.5 3 24 3 16 3 9.1 7.6 5.7 14l6.8 5.3C14.1 14.4 18.7 10.8 24 10.8z"
      />
    </svg>
  );
}
