import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useHydrated } from "@/hooks/use-hydrated";
import { accountKeys } from "@/hooks/use-account";
import { accountErrorMessage } from "@/lib/account-feedback";
import {
  beginMfaEnrollment,
  disableMfa,
  getMfaStatus,
  verifyMfaEnrollment,
} from "@/services/account-service";

interface AccountMfaSectionProps {
  readonly userId: string;
}

interface MfaEnrollment {
  readonly factorId: string;
  readonly qrCode: string;
  readonly secret: string;
}

const mfaQueryKey = (userId: string) => ["account-private", userId, "mfa-status"] as const;

/** Lets an authenticated user enroll, verify, and remove a TOTP factor. */
export function AccountMfaSection({ userId }: AccountMfaSectionProps) {
  const hydrated = useHydrated();
  const queryClient = useQueryClient();
  const openRef = useRef(false);
  const [open, setOpen] = useState(false);
  const [enrollment, setEnrollment] = useState<MfaEnrollment | null>(null);
  const [code, setCode] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);

  const status = useQuery({
    queryKey: mfaQueryKey(userId),
    queryFn: () => getMfaStatus({ signal: AbortSignal.timeout(30000) }),
    enabled: Boolean(userId),
    refetchOnWindowFocus: true,
  });

  const begin = useMutation({
    mutationFn: () => beginMfaEnrollment({ signal: AbortSignal.timeout(30000) }),
    onSuccess: (result) => {
      if (openRef.current) setEnrollment(result);
    },
  });

  const refreshAccount = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: mfaQueryKey(userId) }),
      queryClient.invalidateQueries({ queryKey: accountKeys.session }),
    ]);
  };

  const verifyEnrollment = useMutation({
    mutationFn: (values: { factorId: string; code: string }) =>
      verifyMfaEnrollment({ data: values, signal: AbortSignal.timeout(30000) }),
    onSuccess: async () => {
      handleOpenChange(false);
      await refreshAccount();
      toast.success("Verificação em duas etapas ativada.");
    },
  });

  const removeFactor = useMutation({
    mutationFn: (values: { factorId: string; code: string }) =>
      disableMfa({ data: values, signal: AbortSignal.timeout(30000) }),
    onSuccess: async () => {
      handleOpenChange(false);
      await refreshAccount();
      toast.success("Verificação em duas etapas desativada.");
    },
  });

  const enabled = status.data?.enabled === true;
  const factorId = status.data?.factorId ?? null;
  const pending = begin.isPending || verifyEnrollment.isPending || removeFactor.isPending;
  const serverError = begin.error ?? verifyEnrollment.error ?? removeFactor.error;

  function handleOpenChange(nextOpen: boolean) {
    openRef.current = nextOpen;
    setOpen(nextOpen);
    if (!nextOpen) {
      setEnrollment(null);
      setCode("");
      setFieldError(null);
      begin.reset();
      verifyEnrollment.reset();
      removeFactor.reset();
      return;
    }
    setCode("");
    setFieldError(null);
    if (!enabled) {
      setEnrollment(null);
      begin.mutate();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hydrated || pending) return;
    if (!/^\d{6}$/.test(code)) {
      setFieldError("Informe o código de 6 dígitos do autenticador.");
      return;
    }
    if (enabled && factorId) {
      removeFactor.mutate({ factorId, code });
      return;
    }
    if (!enrollment) {
      setFieldError("A configuração expirou. Feche e inicie novamente.");
      return;
    }
    verifyEnrollment.mutate({ factorId: enrollment.factorId, code });
  }

  return (
    <section aria-labelledby="account-mfa-heading" className="mt-5 border-t border-border pt-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-xl">
          <h3 id="account-mfa-heading" className="text-sm font-bold text-foreground">
            Verificação em duas etapas (2FA)
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Use um app autenticador. Depois de ativar, o código será solicitado nos próximos
            acessos.
          </p>
        </div>
        {status.isPending ? (
          <span role="status" className="text-xs text-muted-foreground">
            Verificando…
          </span>
        ) : status.isError ? (
          <button
            type="button"
            onClick={() => void status.refetch()}
            className="text-xs font-bold text-destructive underline underline-offset-4"
          >
            Tentar novamente
          </button>
        ) : (
          <span
            role="status"
            className="rounded-full border border-border bg-card px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.08em] text-muted-foreground"
          >
            {enabled ? "Ativa" : "Desativada"}
          </span>
        )}
      </div>
      {status.isError ? (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {accountErrorMessage(
            status.error,
            "Não foi possível verificar sua configuração de segurança.",
          )}
        </p>
      ) : null}
      <button
        type="button"
        disabled={!hydrated || status.isPending || status.isError || pending}
        onClick={() => handleOpenChange(true)}
        className="sol-pill-ghost mt-3 w-full justify-between text-sm disabled:cursor-not-allowed disabled:opacity-55"
      >
        <span className="inline-flex items-center gap-2">
          {pending ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <ShieldCheck className="size-4" aria-hidden />
          )}
          {enabled ? "Desativar verificação em duas etapas" : "Ativar verificação em duas etapas"}
        </span>
      </button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {enabled
                ? "Desativar verificação em duas etapas"
                : "Ativar verificação em duas etapas"}
            </DialogTitle>
            <DialogDescription>
              {enabled
                ? "Confirme com o código atual do autenticador para remover esta proteção."
                : "Adicione a conta a um app autenticador e confirme o primeiro código para ativar."}
            </DialogDescription>
          </DialogHeader>

          {!enabled && enrollment ? (
            <div className="space-y-3 rounded-2xl border border-border bg-secondary/50 p-4">
              <img
                src={enrollment.qrCode}
                alt="QR code para configurar o autenticador"
                className="mx-auto size-44 rounded-xl bg-white p-2"
              />
              <p className="text-xs leading-relaxed text-muted-foreground">
                Se não puder escanear o QR code, cadastre este código manualmente:
              </p>
              <code className="block break-all rounded-xl bg-card p-3 text-center text-sm font-bold tracking-wider text-foreground">
                {enrollment.secret}
              </code>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Cadastre o autenticador em um dispositivo reserva antes de ativar. O pescapromo.com
                não gera códigos de recuperação.
              </p>
            </div>
          ) : null}

          {begin.isPending ? (
            <p role="status" className="text-sm text-muted-foreground">
              Preparando a configuração segura…
            </p>
          ) : null}
          {!enabled && begin.isError ? (
            <p role="alert" className="text-sm text-destructive">
              {accountErrorMessage(begin.error, "Não foi possível iniciar a configuração.")}
            </p>
          ) : null}
          {enabled && !factorId ? (
            <p role="alert" className="text-sm text-destructive">
              Não foi possível localizar o autenticador desta conta.
            </p>
          ) : null}

          {enabled || enrollment ? (
            <form
              method="post"
              noValidate
              aria-busy={!hydrated || pending}
              onSubmit={handleSubmit}
              className="space-y-4"
            >
              {!hydrated ? <p role="status">Preparando formulário seguro…</p> : null}
              <noscript>Ative o JavaScript para configurar a verificação em duas etapas.</noscript>
              <fieldset disabled={!hydrated || pending} className="space-y-4">
                <div>
                  <label
                    htmlFor="account-mfa-enrollment-code"
                    className="block text-sm font-bold text-foreground"
                  >
                    Código de 6 dígitos
                  </label>
                  <input
                    id="account-mfa-enrollment-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={code}
                    onChange={(event) => {
                      setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                      setFieldError(null);
                      verifyEnrollment.reset();
                      removeFactor.reset();
                    }}
                    aria-invalid={Boolean(fieldError)}
                    aria-describedby={fieldError ? "account-mfa-code-error" : undefined}
                    className="mt-1 min-h-12 w-full rounded-xl border border-border bg-card px-3 text-center text-lg font-bold tracking-[0.3em] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  {fieldError ? (
                    <p
                      id="account-mfa-code-error"
                      role="alert"
                      className="mt-1 text-xs text-destructive"
                    >
                      {fieldError}
                    </p>
                  ) : null}
                </div>
                {serverError ? (
                  <p role="alert" aria-live="polite" className="text-sm text-destructive">
                    {accountErrorMessage(
                      serverError,
                      "Não foi possível validar o código. Tente novamente.",
                    )}
                  </p>
                ) : null}
                <DialogFooter>
                  <button
                    type="button"
                    onClick={() => handleOpenChange(false)}
                    className="sol-pill-ghost text-sm"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={!hydrated || pending || (enabled && !factorId)}
                    className="sol-pill-primary text-sm disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {pending
                      ? "Verificando…"
                      : enabled
                        ? "Confirmar e desativar"
                        : "Confirmar e ativar"}
                  </button>
                </DialogFooter>
              </fieldset>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
