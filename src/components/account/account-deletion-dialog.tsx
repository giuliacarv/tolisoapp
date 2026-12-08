import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, LoaderCircle, Mail, Trash2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { accountDeletionSchema } from "@/domain/account";
import { accountKeys } from "@/hooks/use-account";
import { useHydrated } from "@/hooks/use-hydrated";
import { accountErrorMessage } from "@/lib/account-feedback";
import { clearAccountLocalData } from "@/lib/account-deletion-client";
import { deleteAccount, requestAccountDeletionCode } from "@/services/account-service";

interface AccountDeletionDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly userId: string;
  readonly email: string;
}

type DeletionField = "token" | "confirmation";
type DeletionFieldErrors = Partial<Record<DeletionField, string>>;

/** Delete the current account after email confirmation and explicit confirmation. */
export function AccountDeletionDialog({
  open,
  onOpenChange,
  userId,
  email,
}: AccountDeletionDialogProps) {
  const hydrated = useHydrated();
  const queryClient = useQueryClient();
  const [codeSent, setCodeSent] = useState(false);
  const [token, setToken] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [fieldErrors, setFieldErrors] = useState<DeletionFieldErrors>({});

  const sendCodeMutation = useMutation({
    mutationFn: () => requestAccountDeletionCode({ signal: AbortSignal.timeout(30000) }),
    onSuccess: () => {
      setCodeSent(true);
      setToken("");
      setFieldErrors({});
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (values: { token: string; confirmation: "EXCLUIR MINHA CONTA" }) =>
      deleteAccount({ data: values, signal: AbortSignal.timeout(30000) }),
    onSuccess: async () => {
      clearAccountLocalData(userId);
      await queryClient.cancelQueries({ queryKey: accountKeys.private });
      queryClient.removeQueries({ queryKey: accountKeys.private });
      await queryClient.cancelQueries({ queryKey: accountKeys.session });
      queryClient.removeQueries({ queryKey: accountKeys.session });
      setToken("");
      setConfirmation("");
      setFieldErrors({});
    },
    onError: (error) => {
      if (error instanceof Error && /código inválido ou expirado/i.test(error.message)) {
        setFieldErrors({ token: "Código inválido ou expirado. Solicite um novo código." });
      }
    },
  });

  const isPending = sendCodeMutation.isPending || deleteMutation.isPending;

  useEffect(() => {
    if (open) return;
    setCodeSent(false);
    setToken("");
    setConfirmation("");
    setFieldErrors({});
    sendCodeMutation.reset();
    deleteMutation.reset();
    // Reset the one-time code and confirmation text only when the dialog closes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hydrated || isPending) return;

    const parsed = accountDeletionSchema.safeParse({ token, confirmation });
    if (!parsed.success) {
      const messageFor = (field: DeletionField) =>
        parsed.error.issues.find((issue) => issue.path[0] === field)?.message;
      setFieldErrors({
        token: messageFor("token"),
        confirmation: messageFor("confirmation"),
      });
      deleteMutation.reset();
      return;
    }

    setFieldErrors({});
    deleteMutation.reset();
    deleteMutation.mutate(parsed.data);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (isPending) return;
        if (deleteMutation.isSuccess) {
          if (!nextOpen) window.location.assign("/");
          return;
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="theme-solaris sol-inner-page max-h-[calc(100dvh-2rem)] max-w-md overflow-y-auto rounded-[2rem] border border-border bg-card p-6 text-foreground shadow-float sm:p-7">
        <DialogHeader className="text-left">
          <span className="mb-3 inline-grid size-11 place-items-center rounded-2xl bg-destructive/10 text-destructive">
            <AlertTriangle className="size-5" strokeWidth={2.2} aria-hidden />
          </span>
          <DialogTitle className="text-xl font-extrabold tracking-[-0.02em] text-foreground">
            Excluir conta
          </DialogTitle>
          <DialogDescription className="pt-1 text-sm leading-relaxed text-muted-foreground">
            A exclusão é definitiva. O perfil, os favoritos e o histórico salvos na conta serão
            removidos. Dados locais deste navegador serão removidos quando o armazenamento estiver
            acessível; outros dispositivos mantêm suas preferências locais. Registros sujeitos a
            retenção legal e cópias de segurança seguem os períodos aplicáveis.
          </DialogDescription>
        </DialogHeader>

        {deleteMutation.isSuccess ? (
          <div className="space-y-4">
            <p
              role="status"
              className="flex items-start gap-2 rounded-2xl border border-[oklch(0.55_0.13_158/0.3)] bg-[oklch(0.55_0.13_158/0.1)] p-4 text-sm font-semibold text-[oklch(0.38_0.12_158)]"
            >
              <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden />
              <span>Conta excluída. Os dados ativos vinculados foram removidos.</span>
            </p>
            <button
              type="button"
              onClick={() => window.location.assign("/")}
              className="sol-pill w-full justify-center text-sm"
            >
              Voltar ao início
            </button>
          </div>
        ) : null}

        <div className="space-y-3" hidden={deleteMutation.isSuccess}>
          {!hydrated ? <p role="status">Preparando formulário seguro…</p> : null}
          <noscript>Ative o JavaScript para confirmar a exclusão da conta.</noscript>
          <div className="rounded-2xl bg-secondary/70 p-4 text-xs leading-relaxed text-muted-foreground">
            <p className="font-bold text-foreground">Confirme o acesso por e-mail</p>
            <p className="mt-1">
              Vamos enviar um código para <span className="font-semibold">{email}</span>. Depois,
              informe o código e digite <strong>EXCLUIR MINHA CONTA</strong>.
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            <Link
              to="/privacidade"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[var(--sol-strong)] underline underline-offset-4"
            >
              Leia a política de privacidade
            </Link>
          </p>

          {sendCodeMutation.error ? (
            <p role="alert" className="text-xs font-semibold text-destructive">
              {accountErrorMessage(
                sendCodeMutation.error,
                "Não foi possível enviar o código de confirmação. Tente novamente.",
              )}
            </p>
          ) : null}

          <button
            type="button"
            disabled={!hydrated || isPending}
            aria-busy={sendCodeMutation.isPending}
            onClick={() => {
              deleteMutation.reset();
              sendCodeMutation.reset();
              sendCodeMutation.mutate();
            }}
            className="sol-pill-ghost w-full justify-center text-sm"
          >
            {sendCodeMutation.isPending ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <Mail className="size-4" aria-hidden />
            )}
            {sendCodeMutation.isPending
              ? "Enviando código…"
              : codeSent
                ? "Enviar novo código"
                : "Enviar código de confirmação"}
          </button>
          {codeSent && sendCodeMutation.isSuccess ? (
            <p role="status" className="text-xs font-semibold text-foreground">
              Código enviado para {email}. Use o código mais recente recebido.
            </p>
          ) : null}
        </div>

        {codeSent ? (
          <form
            hidden={deleteMutation.isSuccess}
            method="post"
            noValidate
            className="space-y-4"
            aria-busy={!hydrated || deleteMutation.isPending}
            onSubmit={handleSubmit}
          >
            <fieldset disabled={!hydrated || isPending} className="space-y-4">
              <div>
                <label
                  htmlFor="account-deletion-code"
                  className="block text-sm font-bold text-foreground"
                >
                  Código recebido por e-mail
                </label>
                <input
                  id="account-deletion-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  maxLength={8}
                  value={token}
                  aria-invalid={Boolean(fieldErrors.token)}
                  aria-describedby={fieldErrors.token ? "account-deletion-code-error" : undefined}
                  onChange={(event) => {
                    setToken(event.target.value);
                    setFieldErrors((errors) => ({ ...errors, token: undefined }));
                    deleteMutation.reset();
                  }}
                  className="mt-2 min-h-12 w-full rounded-2xl border border-border bg-background px-4 text-sm font-medium text-foreground"
                />
                {fieldErrors.token ? (
                  <p
                    id="account-deletion-code-error"
                    role="alert"
                    className="mt-1.5 text-xs font-semibold text-destructive"
                  >
                    {fieldErrors.token}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="account-deletion-confirmation"
                  className="block text-sm font-bold text-foreground"
                >
                  Digite EXCLUIR MINHA CONTA
                </label>
                <input
                  id="account-deletion-confirmation"
                  type="text"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  required
                  maxLength={32}
                  value={confirmation}
                  aria-invalid={Boolean(fieldErrors.confirmation)}
                  aria-describedby={
                    fieldErrors.confirmation ? "account-deletion-confirmation-error" : undefined
                  }
                  onChange={(event) => {
                    setConfirmation(event.target.value);
                    setFieldErrors((errors) => ({ ...errors, confirmation: undefined }));
                    deleteMutation.reset();
                  }}
                  className="mt-2 min-h-12 w-full rounded-2xl border border-border bg-background px-4 text-sm font-medium text-foreground"
                />
                {fieldErrors.confirmation ? (
                  <p
                    id="account-deletion-confirmation-error"
                    role="alert"
                    className="mt-1.5 text-xs font-semibold text-destructive"
                  >
                    {fieldErrors.confirmation}
                  </p>
                ) : null}
              </div>
            </fieldset>

            {deleteMutation.error && !fieldErrors.token ? (
              <p
                role="alert"
                className="rounded-2xl border border-destructive/25 bg-destructive/5 p-3.5 text-xs font-semibold text-destructive"
              >
                {accountErrorMessage(
                  deleteMutation.error,
                  "Não foi possível concluir a exclusão. Tente novamente.",
                )}
              </p>
            ) : null}

            <DialogFooter className="flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end sm:space-x-0">
              <button
                type="button"
                disabled={isPending}
                onClick={() => onOpenChange(false)}
                className="sol-pill-ghost w-full text-sm sm:w-auto"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!hydrated || isPending}
                aria-busy={deleteMutation.isPending}
                className="sol-pill w-full bg-destructive text-destructive-foreground hover:bg-destructive/90 sm:w-auto"
              >
                {deleteMutation.isPending ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Trash2 className="size-4" aria-hidden />
                )}
                {deleteMutation.isPending ? "Excluindo…" : "Excluir minha conta"}
              </button>
            </DialogFooter>
          </form>
        ) : (
          <DialogFooter className="pt-1" hidden={deleteMutation.isSuccess}>
            <button
              type="button"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
              className="sol-pill-ghost w-full text-sm sm:w-auto"
            >
              Cancelar
            </button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
