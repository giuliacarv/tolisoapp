import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
      className="mt-5 max-w-lg"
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
      {!hydrated ? <p role="status">Preparando formulário seguro…</p> : null}
      <noscript>Ative o JavaScript para atualizar seu perfil com segurança.</noscript>
      <fieldset disabled={!hydrated || mutation.isPending} className="grid min-w-0 gap-4">
        <label className="text-sm font-semibold">
          Nome
          <input
            required
            maxLength={100}
            autoComplete="name"
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? "profile-name-error" : undefined}
            className="mt-2 min-h-11 w-full rounded-xl border border-border bg-background px-3"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setNameIsDirty(true);
              mutation.reset();
            }}
          />
        </label>
        {nameError ? (
          <p id="profile-name-error" role="alert" className="text-sm text-destructive">
            {nameError}
          </p>
        ) : null}
        <div>
          <span className="text-sm font-semibold">E-mail</span>
          <p className="mt-2 break-all text-muted-foreground">{email}</p>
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
            className="rounded-2xl border border-saving/30 bg-saving/10 p-4 text-sm font-medium text-saving"
          >
            Perfil atualizado.
          </p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="sol-pill" disabled={mutation.isPending}>
            {mutation.isPending ? "Salvando…" : "Salvar perfil"}
          </button>
          <Link className="sol-pill-ghost" to="/recuperar-senha">
            Trocar senha
          </Link>
        </div>
      </fieldset>
    </form>
  );
}
