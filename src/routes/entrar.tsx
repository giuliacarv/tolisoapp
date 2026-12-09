import { accountErrorMessage } from "@/lib/account-feedback";
import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, type SearchSchemaInput } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { z } from "zod";

import { AuthShell, authInput, authLink, authButton } from "@/components/auth/auth-shell";
import { GoogleOAuthSection } from "@/components/auth/google-oauth-section";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { buildNoIndexHead } from "@/lib/seo";
import { signIn, verifyMfaChallenge } from "@/services/account-service";
import { mfaCodeSchema } from "@/domain/account";
import { safeAccountReturn } from "@/domain/account";
import { useAccount } from "@/hooks/use-account";
import { useHydrated } from "@/hooks/use-hydrated";

/**
 * Contrato de validação da tela de acesso. Fica isolado para que a futura
 * integração de contas reaproveite exatamente o mesmo schema.
 */
const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, { message: "Informe seu e-mail." })
    .email({ message: "Informe um e-mail válido." })
    .max(255, { message: "O e-mail deve ter no máximo 255 caracteres." }),
  password: z
    .string()
    .min(1, { message: "Informe sua senha." })
    .max(128, { message: "A senha deve ter no máximo 128 caracteres." }),
});

type SignInValues = z.infer<typeof signInSchema>;

export const Route = createFileRoute("/entrar")({
  validateSearch: (
    search: Record<string, unknown> & SearchSchemaInput,
  ): {
    next?: string;
    authError?: boolean;
    oauthError?: boolean;
    mfa?: boolean;
    activateWithPassword?: boolean;
  } => ({
    activateWithPassword: ["1", "true"].includes(String(search.activateWithPassword))
      ? true
      : undefined,
    next: search.next === undefined ? undefined : safeAccountReturn(search.next),
    mfa: search.mfa === "1" || search.mfa === 1 || search.mfa === true ? true : undefined,
    authError:
      search.authError === "1" || search.authError === 1 || search.authError === true
        ? true
        : undefined,
    oauthError:
      search.oauthError === "1" || search.oauthError === 1 || search.oauthError === true
        ? true
        : undefined,
  }),
  head: () =>
    buildNoIndexHead(
      "Entrar",
      "Entre na sua conta PescaOferta para sincronizar perfil, favoritos e histórico.",
    ),
  component: SignInPage,
});

function SignInPage() {
  const hydrated = useHydrated();
  const account = useAccount();
  const search = Route.useSearch();
  const [showPassword, setShowPassword] = useState(false);
  const [pendingMfaFactorId, setPendingMfaFactorId] = useState<string>();
  const [mfaCode, setMfaCode] = useState("");
  const [mfaFeedback, setMfaFeedback] = useState<string | null>(null);
  const [isVerifyingMfa, setIsVerifyingMfa] = useState(false);
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { email: "", password: "" },
  });
  const activeMfaFactorId =
    pendingMfaFactorId ??
    (account.data?.mfaRequired ? (account.data.mfaFactorId ?? undefined) : undefined);

  useEffect(() => {
    if (account.data?.mfaRequired && account.data.mfaFactorId)
      setPendingMfaFactorId(account.data.mfaFactorId);
  }, [account.data?.mfaFactorId, account.data?.mfaRequired]);

  /** Credentials are validated again by the server function before reaching Auth. */
  async function onSubmit(values: SignInValues) {
    form.clearErrors("root");
    try {
      const result = await signIn({
        data: { email: values.email, password: values.password },
        signal: AbortSignal.timeout(30000),
      });
      if (result.mfaRequired) {
        if (!result.factorId)
          throw new Error("Não foi possível localizar o segundo fator desta conta.");
        setPendingMfaFactorId(result.factorId);
        setMfaCode("");
        setMfaFeedback(null);
        return;
      }
      window.location.assign(safeAccountReturn(search.next));
    } catch (error) {
      form.setError("root", {
        message: accountErrorMessage(error, "Não foi possível entrar. Tente novamente."),
      });
    }
  }

  async function onSubmitMfa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hydrated || isVerifyingMfa) return;
    const parsed = mfaCodeSchema.safeParse(mfaCode);
    if (!parsed.success) {
      setMfaFeedback(parsed.error.issues[0]?.message ?? "Informe o código do autenticador.");
      return;
    }
    if (!activeMfaFactorId) {
      setMfaFeedback("Não foi possível localizar o segundo fator desta conta. Entre novamente.");
      return;
    }
    setIsVerifyingMfa(true);
    setMfaFeedback(null);
    try {
      await verifyMfaChallenge({
        data: { factorId: activeMfaFactorId, code: parsed.data },
        signal: AbortSignal.timeout(30000),
      });
      window.location.assign(safeAccountReturn(search.next));
    } catch (error) {
      setMfaFeedback(accountErrorMessage(error, "Código inválido ou expirado. Tente novamente."));
    } finally {
      setIsVerifyingMfa(false);
    }
  }

  return (
    <AuthShell
      tab={activeMfaFactorId ? undefined : "entrar"}
      eyebrow="Sua conta"
      title="Bem-vindo de volta."
      description={
        activeMfaFactorId
          ? "Confirme sua identidade para continuar com segurança."
          : "Entre na sua conta para acessar seus favoritos, perfil e histórico."
      }
      footer={
        <>
          Ainda não tem conta?{" "}
          <Link to="/criar-conta" className={authLink}>
            Criar conta
          </Link>
        </>
      }
    >
      <Form {...form}>
        {search.activateWithPassword ? (
          <p role="status" className="mb-5 text-sm">
            Entre com e-mail e senha para concluir a ativação da sua conta.
          </p>
        ) : null}
        {!activeMfaFactorId && search.oauthError ? (
          <p
            role="alert"
            className="mb-5 rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-sm font-medium text-destructive"
          >
            Não foi possível entrar com o Google. Tente novamente.
          </p>
        ) : null}
        {!activeMfaFactorId && search.authError ? (
          <p
            role="alert"
            className="mb-5 rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-sm font-medium text-destructive"
          >
            A confirmação ou recuperação expirou ou é inválida. Solicite um novo código.
          </p>
        ) : null}
        {activeMfaFactorId ? (
          <form
            method="post"
            noValidate
            className="space-y-5"
            aria-busy={!hydrated || isVerifyingMfa}
            onSubmit={onSubmitMfa}
          >
            <p className="text-sm font-bold text-foreground">Verificação em duas etapas</p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Digite o código de 6 dígitos do segundo fator desta conta.
            </p>
            {!hydrated ? <p role="status">Preparando formulário seguro…</p> : null}
            <noscript>Ative o JavaScript para confirmar sua identidade com segurança.</noscript>
            {mfaFeedback ? (
              <p role="alert" aria-live="polite" className="text-sm text-destructive">
                {mfaFeedback}
              </p>
            ) : null}
            <div>
              <label
                htmlFor="account-mfa-code"
                className="block text-fluid-xs font-medium text-foreground"
              >
                Código do autenticador
              </label>
              <Input
                id="account-mfa-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={mfaCode}
                onChange={(event) => {
                  setMfaCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                  setMfaFeedback(null);
                }}
                aria-invalid={Boolean(mfaFeedback)}
                className={authInput}
              />
            </div>
            <button
              type="submit"
              disabled={!hydrated || isVerifyingMfa}
              className={cn(
                authButton,
                "w-full disabled:cursor-not-allowed disabled:border disabled:border-border disabled:bg-secondary disabled:text-muted-foreground disabled:opacity-100 disabled:shadow-none disabled:hover:bg-secondary",
              )}
            >
              {isVerifyingMfa ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <Check className="size-4 shrink-0" strokeWidth={2} aria-hidden />
              )}
              {isVerifyingMfa ? "Verificando…" : "Confirmar código"}
            </button>
          </form>
        ) : null}
        {!activeMfaFactorId ? (
          <form
            method="post"
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-5"
            noValidate
            aria-busy={!hydrated || account.isPending || form.formState.isSubmitting}
          >
            {!hydrated ? <p role="status">Preparando formulário seguro…</p> : null}
            <noscript>Ative o JavaScript para entrar com segurança.</noscript>
            {form.formState.errors.root?.message ? (
              <p
                role="alert"
                className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-sm font-medium text-destructive"
              >
                {form.formState.errors.root.message}
              </p>
            ) : null}
            <fieldset
              disabled={
                !hydrated ||
                account.isPending ||
                account.data?.configured !== true ||
                form.formState.isSubmitting
              }
              className="min-w-0 space-y-5"
            >
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-fluid-xs font-medium text-foreground">
                      E-mail
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        placeholder="voce@email.com"
                        maxLength={255}
                        className={authInput}
                      />
                    </FormControl>
                    <FormMessage />
                    {form.formState.errors.root?.message?.includes("cadastro anterior") ? (
                      <Link to="/confirmar-email" className={authLink}>
                        Solicitar link de confirmação
                      </Link>
                    ) : null}
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-fluid-xs font-medium text-foreground">
                      Senha
                    </FormLabel>
                    <div className="relative">
                      <FormControl>
                        <Input
                          {...field}
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          placeholder="Sua senha"
                          maxLength={128}
                          className={cn(authInput, "pr-12")}
                        />
                      </FormControl>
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
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link to="/recuperar-senha" className={cn(authLink, "text-fluid-xs")}>
                  Esqueci minha senha
                </Link>
              </div>

              <button
                type="submit"
                disabled={form.formState.isSubmitting}
                className={cn(
                  authButton,
                  "w-full disabled:cursor-not-allowed disabled:border disabled:border-border disabled:bg-secondary disabled:text-muted-foreground disabled:opacity-100 disabled:shadow-none disabled:hover:bg-secondary",
                )}
              >
                <Check className="size-4 shrink-0" strokeWidth={2} aria-hidden />
                {form.formState.isSubmitting ? "Entrando…" : "Entrar"}
              </button>
              <GoogleOAuthSection
                source="signin"
                next={search.next}
                disabled={form.formState.isSubmitting}
              />
            </fieldset>
          </form>
        ) : null}
      </Form>
    </AuthShell>
  );
}
