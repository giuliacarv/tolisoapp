import { accountErrorMessage } from "@/lib/account-feedback";
import { useState } from "react";
import { createFileRoute, Link, type SearchSchemaInput } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Eye, EyeOff, LoaderCircle, Mail } from "lucide-react";
import { z } from "zod";

import { AuthShell, authInput, authLink, authButton } from "@/components/auth/auth-shell";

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

import { SITE_URL } from "@/config/site";
import { resendSignupConfirmation, signIn } from "@/services/account-service";
import { safeAccountReturn } from "@/domain/account";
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
  ): { next?: string; authError?: boolean } => ({
    next: search.next === undefined ? undefined : safeAccountReturn(search.next),
    authError:
      search.authError === "1" || search.authError === 1 || search.authError === true
        ? true
        : undefined,
  }),
  head: () => {
    const title = "Entrar | EconomizAI";
    const description = "Entre na sua conta para sincronizar perfil, favoritos e histórico.";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "robots", content: "noindex" },
        { property: "og:type", content: "website" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
      ],
      links: [{ rel: "canonical", href: `${SITE_URL}/entrar` }],
    };
  },
  component: SignInPage,
});

function SignInPage() {
  const hydrated = useHydrated();
  const search = Route.useSearch();
  const [showPassword, setShowPassword] = useState(false);
  const [resendingConfirmation, setResendingConfirmation] = useState(false);
  const [confirmationFeedback, setConfirmationFeedback] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { email: "", password: "" },
  });

  /** Credentials are validated again by the server function before reaching Auth. */
  async function onSubmit(values: SignInValues) {
    form.clearErrors("root");
    try {
      await signIn({
        data: { email: values.email, password: values.password },
        signal: AbortSignal.timeout(30000),
      });
      window.location.assign(safeAccountReturn(search.next));
    } catch (error) {
      form.setError("root", {
        message: accountErrorMessage(error, "Não foi possível entrar. Tente novamente."),
      });
    }
  }

  async function onResendConfirmation() {
    if (resendingConfirmation || !(await form.trigger("email", { shouldFocus: true }))) return;
    const email = form.getValues("email").trim();
    setResendingConfirmation(true);
    setConfirmationFeedback(null);
    try {
      await resendSignupConfirmation({
        data: { email },
        signal: AbortSignal.timeout(30_000),
      });
      setConfirmationFeedback({
        kind: "success",
        message:
          "Solicitação registrada. Se a conta ainda precisa de confirmação, um novo código será enviado. Confira também o spam.",
      });
    } catch (error) {
      setConfirmationFeedback({
        kind: "error",
        message: accountErrorMessage(
          error,
          "Não foi possível solicitar o reenvio. Tente novamente.",
        ),
      });
    } finally {
      setResendingConfirmation(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Sua conta"
      title="Bem-vindo de volta"
      description="Entre para acessar seu perfil, favoritos e histórico da conta. Produtos vistos enquanto você está conectado são sincronizados."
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
        {search.authError ? (
          <p
            role="alert"
            className="mb-5 rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-sm font-medium text-destructive"
          >
            A confirmação ou recuperação expirou ou é inválida. Solicite um novo código.
          </p>
        ) : null}
        <form
          method="post"
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-5"
          noValidate
          aria-busy={!hydrated || form.formState.isSubmitting || resendingConfirmation}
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
            disabled={!hydrated || form.formState.isSubmitting}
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
                      onChange={(event) => {
                        field.onChange(event);
                        setConfirmationFeedback(null);
                      }}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="voce@email.com"
                      maxLength={255}
                      className={authInput}
                    />
                  </FormControl>
                  <FormMessage />
                  <button
                    type="button"
                    onClick={onResendConfirmation}
                    disabled={!hydrated || resendingConfirmation || form.formState.isSubmitting}
                    className={cn(authLink, "mt-2 inline-flex items-center gap-2 text-fluid-xs")}
                  >
                    {resendingConfirmation ? (
                      <LoaderCircle className="size-4 animate-spin" aria-hidden />
                    ) : (
                      <Mail className="size-4" aria-hidden />
                    )}
                    {resendingConfirmation
                      ? "Solicitando reenvio…"
                      : "Não recebeu o e-mail? Reenviar confirmação"}
                  </button>
                  <Link to="/confirmar-email" className={authLink}>
                    Já tenho um código de confirmação
                  </Link>
                  {confirmationFeedback && (
                    <p
                      role={confirmationFeedback.kind === "error" ? "alert" : "status"}
                      aria-live="polite"
                      className={cn(
                        "mt-2 text-sm leading-relaxed",
                        confirmationFeedback.kind === "error"
                          ? "text-destructive"
                          : "text-foreground",
                      )}
                    >
                      {confirmationFeedback.message}
                    </p>
                  )}
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-fluid-xs font-medium text-foreground">Senha</FormLabel>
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
              className={cn(authButton, "w-full")}
            >
              <Check className="size-4 shrink-0" strokeWidth={2} aria-hidden />
              {form.formState.isSubmitting ? "Entrando…" : "Entrar"}
            </button>
          </fieldset>
        </form>
      </Form>
    </AuthShell>
  );
}
