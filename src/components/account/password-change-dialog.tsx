import { useEffect, useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, KeyRound, LoaderCircle } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { changePasswordFormSchema } from "@/domain/account";
import { useHydrated } from "@/hooks/use-hydrated";
import { accountErrorMessage } from "@/lib/account-feedback";
import { changePassword } from "@/services/account-service";

interface PasswordChangeDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

type PasswordField = "currentPassword" | "password" | "confirmPassword";
type PasswordFieldErrors = Partial<Record<PasswordField, string>>;

/** Change a signed-in user's password after verifying the current password on the server. */
export function PasswordChangeDialog({ open, onOpenChange }: PasswordChangeDialogProps) {
  const hydrated = useHydrated();
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<PasswordFieldErrors>({});

  const mutation = useMutation({
    mutationFn: (values: { currentPassword: string; password: string }) =>
      changePassword({ data: values, signal: AbortSignal.timeout(30000) }),
    onSuccess: () => {
      setCurrentPassword("");
      setPassword("");
      setConfirmPassword("");
    },
  });

  useEffect(() => {
    if (open) return;
    setCurrentPassword("");
    setPassword("");
    setConfirmPassword("");
    setFieldErrors({});
    mutation.reset();
    // Reset secrets and feedback only when the dialog closes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hydrated || mutation.isPending) return;

    const parsed = changePasswordFormSchema.safeParse({
      currentPassword,
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      const messageFor = (field: PasswordField) =>
        parsed.error.issues.find((issue) => issue.path[0] === field)?.message;
      setFieldErrors({
        currentPassword: messageFor("currentPassword"),
        password: messageFor("password"),
        confirmPassword: messageFor("confirmPassword"),
      });
      mutation.reset();
      return;
    }

    setFieldErrors({});
    mutation.reset();
    mutation.mutate({
      currentPassword: parsed.data.currentPassword,
      password: parsed.data.password,
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => (!mutation.isPending ? onOpenChange(nextOpen) : null)}
    >
      <DialogContent className="theme-solaris sol-inner-page max-w-md rounded-[2rem] border border-border bg-card p-6 text-foreground shadow-float sm:p-7">
        <DialogHeader className="text-left">
          <span className="mb-3 inline-grid size-11 place-items-center rounded-2xl bg-primary/10 text-[var(--sol-strong)]">
            <KeyRound className="size-5" strokeWidth={2.2} aria-hidden />
          </span>
          <DialogTitle className="text-xl font-extrabold tracking-[-0.02em] text-foreground">
            Alterar senha
          </DialogTitle>
          <DialogDescription className="pt-1 text-sm leading-relaxed text-muted-foreground">
            Confirme sua senha atual e informe uma senha nova.
          </DialogDescription>
        </DialogHeader>

        <form
          method="post"
          noValidate
          className="space-y-4"
          aria-busy={!hydrated || mutation.isPending}
          onSubmit={handleSubmit}
        >
          {!hydrated ? <p role="status">Preparando formulário seguro…</p> : null}
          <noscript>Ative o JavaScript para alterar sua senha com segurança.</noscript>

          <fieldset
            disabled={!hydrated || mutation.isPending || mutation.isSuccess}
            className="space-y-4"
          >
            <div>
              <label
                htmlFor="account-current-password"
                className="block text-sm font-bold text-foreground"
              >
                Senha atual
              </label>
              <input
                id="account-current-password"
                type="password"
                required
                autoComplete="current-password"
                maxLength={128}
                value={currentPassword}
                aria-invalid={Boolean(fieldErrors.currentPassword)}
                aria-describedby={
                  fieldErrors.currentPassword ? "account-current-password-error" : undefined
                }
                onChange={(event) => {
                  setCurrentPassword(event.target.value);
                  setFieldErrors((errors) => ({ ...errors, currentPassword: undefined }));
                  mutation.reset();
                }}
                className="mt-2 min-h-12 w-full rounded-2xl border border-border bg-background px-4 text-sm font-medium text-foreground"
              />
              {fieldErrors.currentPassword ? (
                <p
                  id="account-current-password-error"
                  role="alert"
                  className="mt-1.5 text-xs font-semibold text-destructive"
                >
                  {fieldErrors.currentPassword}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="account-new-password"
                className="block text-sm font-bold text-foreground"
              >
                Nova senha
              </label>
              <input
                id="account-new-password"
                type="password"
                required
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                value={password}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? "account-new-password-error" : undefined}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setFieldErrors((errors) => ({ ...errors, password: undefined }));
                  mutation.reset();
                }}
                className="mt-2 min-h-12 w-full rounded-2xl border border-border bg-background px-4 text-sm font-medium text-foreground"
              />
              {fieldErrors.password ? (
                <p
                  id="account-new-password-error"
                  role="alert"
                  className="mt-1.5 text-xs font-semibold text-destructive"
                >
                  {fieldErrors.password}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="account-confirm-password"
                className="block text-sm font-bold text-foreground"
              >
                Repita a nova senha
              </label>
              <input
                id="account-confirm-password"
                type="password"
                required
                autoComplete="new-password"
                maxLength={128}
                value={confirmPassword}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={
                  fieldErrors.confirmPassword ? "account-confirm-password-error" : undefined
                }
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  setFieldErrors((errors) => ({ ...errors, confirmPassword: undefined }));
                  mutation.reset();
                }}
                className="mt-2 min-h-12 w-full rounded-2xl border border-border bg-background px-4 text-sm font-medium text-foreground"
              />
              {fieldErrors.confirmPassword ? (
                <p
                  id="account-confirm-password-error"
                  role="alert"
                  className="mt-1.5 text-xs font-semibold text-destructive"
                >
                  {fieldErrors.confirmPassword}
                </p>
              ) : null}
            </div>
          </fieldset>

          {mutation.error ? (
            <p
              role="alert"
              className="rounded-2xl border border-destructive/25 bg-destructive/5 p-3.5 text-xs font-semibold text-destructive"
            >
              {accountErrorMessage(
                mutation.error,
                "Não foi possível alterar sua senha. Tente novamente.",
              )}
            </p>
          ) : null}

          {mutation.isSuccess ? (
            <p
              role="status"
              className="flex items-start gap-2 rounded-2xl border border-[oklch(0.55_0.13_158/0.3)] bg-[oklch(0.55_0.13_158/0.1)] p-3.5 text-xs font-semibold text-[oklch(0.38_0.12_158)]"
            >
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>Senha alterada.</span>
            </p>
          ) : null}

          <DialogFooter className="flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end sm:space-x-0">
            <button
              type="button"
              disabled={mutation.isPending}
              onClick={() => onOpenChange(false)}
              className="sol-pill-ghost w-full text-sm sm:w-auto"
            >
              Fechar
            </button>
            <button
              type="submit"
              disabled={!hydrated || mutation.isPending || mutation.isSuccess}
              aria-busy={mutation.isPending}
              className="sol-pill w-full text-sm sm:w-auto"
            >
              {mutation.isPending ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : null}
              {mutation.isPending ? "Alterando…" : "Salvar nova senha"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
