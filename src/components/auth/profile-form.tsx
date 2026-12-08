import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, KeyRound, LoaderCircle, Mail } from "lucide-react";

import { profileSchema } from "@/domain/account";
import { accountKeys } from "@/hooks/use-account";
import { useHydrated } from "@/hooks/use-hydrated";
import { saveProfile } from "@/services/account-service";
import { accountErrorMessage } from "@/lib/account-feedback";

export function ProfileForm({
  fullName,
  email,
  userId,
}: {
  readonly fullName: string;
  readonly email: string;
  readonly userId: string;
}) {
  const hydrated = useHydrated();
  const [name, setName] = useState(fullName);
  const [nameIsDirty, setNameIsDirty] = useState(false);
  const [nameError, setNameError] = useState<string>();
  const client = useQueryClient();

  useEffect(() => {
    if (!nameIsDirty) setName(fullName);
  }, [fullName, nameIsDirty]);

  const mutation = useMutation({
    mutationFn: (values: { fullName: string }) =>
      saveProfile({ data: values, signal: AbortSignal.timeout(30000) }),
    onSuccess: (_, values) => {
      setName(values.fullName);
      setNameIsDirty(false);
      return client.invalidateQueries({ queryKey: accountKeys.profile(userId) });
    },
  });

  return (
    <form
      method="post"
      noValidate
      className="mt-6 max-w-xl"
      aria-busy={!hydrated || mutation.isPending}
      onSubmit={(event) => {
        event.preventDefault();
        if (mutation.isPending) return;
        const parsed = profileSchema.safeParse({ fullName: name });
        setNameError(parsed.success ? undefined : parsed.error.issues[0]?.message);
        mutation.reset();
        if (parsed.success) mutation.mutate(parsed.data);
      }}
    >
      {!hydrated ? (
        <p role="status" className="mb-4 text-xs font-semibold text-muted-foreground">
          Preparando formulário seguro…
        </p>
      ) : null}
      <noscript>Ative o JavaScript para atualizar seu perfil com segurança.</noscript>

      <fieldset disabled={!hydrated || mutation.isPending} className="grid min-w-0 gap-5">
        <div>
          <label htmlFor="profile-full-name" className="block text-sm font-bold text-foreground">
            Nome
          </label>
          <input
            id="profile-full-name"
            required
            maxLength={100}
            autoComplete="name"
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? "profile-name-error" : "profile-name-hint"}
            className="mt-2 min-h-12 w-full rounded-2xl border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors focus:border-primary"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setNameIsDirty(true);
              setNameError(undefined);
              mutation.reset();
            }}
          />
          {nameError ? (
            <p
              id="profile-name-error"
              role="alert"
              className="mt-2 text-xs font-semibold text-destructive"
            >
              {nameError}
            </p>
          ) : (
            <p id="profile-name-hint" className="mt-1.5 text-xs text-muted-foreground">
              Como você prefere ser identificado na sua conta (até 100 caracteres).
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-secondary/60 px-4 py-3.5">
          <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
            <Mail className="size-3.5 text-[var(--sol-strong)]" aria-hidden />
            E-mail da conta
          </span>
          <p className="mt-1.5 break-all text-sm font-semibold text-foreground">{email}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Usado para entrar e receber códigos de confirmação e recuperação de senha.
          </p>
        </div>

        {mutation.error ? (
          <p
            role="alert"
            className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-sm font-medium text-destructive"
          >
            {accountErrorMessage(
              mutation.error,
              "Não foi possível salvar o perfil. Tente novamente.",
            )}
          </p>
        ) : null}

        {mutation.isSuccess ? (
          <p
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-[oklch(0.55_0.13_158/0.3)] bg-[oklch(0.55_0.13_158/0.1)] p-4 text-sm font-semibold text-[oklch(0.38_0.12_158)]"
          >
            <CheckCircle2 className="size-4 shrink-0" aria-hidden />
            Perfil atualizado.
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            className="sol-pill text-sm"
            disabled={mutation.isPending}
            aria-busy={mutation.isPending}
          >
            {mutation.isPending ? (
              <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden />
            ) : null}
            {mutation.isPending ? "Salvando…" : "Salvar alterações"}
          </button>

          <Link className="sol-pill-ghost text-sm" to="/recuperar-senha">
            <KeyRound className="size-4 shrink-0 text-[var(--sol-strong)]" aria-hidden />
            Trocar senha
          </Link>
        </div>
      </fieldset>
    </form>
  );
}
