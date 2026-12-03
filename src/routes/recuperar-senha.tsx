import { accountErrorMessage } from "@/lib/account-feedback";
import { useState } from "react";
import { createFileRoute, Link, type SearchSchemaInput } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
import { z } from "zod";

import { AuthShell, authInput, authLink, authButton } from "@/components/auth/auth-shell";

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

import { SITE_URL } from "@/config/site";
import { recoverPassword } from "@/services/account-service";
import { useHydrated } from "@/hooks/use-hydrated";

const recoverSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, { message: "Informe seu e-mail." })
    .email({ message: "Informe um e-mail válido." })
    .max(255, { message: "O e-mail deve ter no máximo 255 caracteres." }),
});

type RecoverValues = z.infer<typeof recoverSchema>;

export const Route = createFileRoute("/recuperar-senha")({
  validateSearch: (
    search: Record<string, unknown> & SearchSchemaInput,
  ): { sessionExpired?: boolean } => ({
    sessionExpired:
      search.sessionExpired === "1" || search.sessionExpired === 1 || search.sessionExpired === true
        ? true
        : undefined,
  }),
  head: () => {
    const title = "Recuperar senha | EconomizAI";
    const description = "Solicite instruções para redefinir sua senha.";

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
      links: [{ rel: "canonical", href: `${SITE_URL}/recuperar-senha` }],
    };
  },
  component: RecoverPasswordPage,
});

function RecoverPasswordPage() {
  const search = Route.useSearch();
  const hydrated = useHydrated();
  const [sent, setSent] = useState(false);
  const form = useForm<RecoverValues>({
    resolver: zodResolver(recoverSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { email: "" },
  });

  /** The response does not reveal whether an email address has an account. */
  async function onSubmit(values: RecoverValues) {
    form.clearErrors("root");
    setSent(false);
    try {
      await recoverPassword({ data: values, signal: AbortSignal.timeout(30000) });
      setSent(true);
    } catch (error) {
      form.setError("root", {
        message: accountErrorMessage(
          error,
          "Não foi possível solicitar a recuperação. Tente novamente.",
        ),
      });
    }
  }

  return (
    <AuthShell
      eyebrow="Recuperar acesso"
      title="Esqueceu sua senha?"
      description="Informe o e-mail da conta para receber um código de redefinição."
      footer={
        <>
          Lembrou a senha?{" "}
          <Link to="/entrar" className={authLink}>
            Entrar
          </Link>
        </>
      }
    >
      <Form {...form}>
        <form
          method="post"
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-5"
          noValidate
          aria-busy={!hydrated || form.formState.isSubmitting}
        >
          {search.sessionExpired ? (
            <p
              role="alert"
              className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-sm font-medium text-destructive"
            >
              Sua sessão de recuperação expirou ou não foi iniciada. Solicite um novo código abaixo
              para alterar sua senha.
            </p>
          ) : null}
          {!hydrated ? <p role="status">Preparando formulário seguro…</p> : null}
          <noscript>Ative o JavaScript para recuperar sua senha com segurança.</noscript>
          {sent ? (
            <p
              role="status"
              className="rounded-2xl border border-saving/30 bg-saving/10 p-4 text-sm font-medium text-foreground"
            >
              Se houver uma conta para esse e-mail, você receberá as instruções. Confira também o
              spam.{" "}
              <Link to="/redefinir-senha" className={authLink}>
                Informar código e nova senha
              </Link>
            </p>
          ) : null}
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
                  <FormControl hasDescription>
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
                  <FormDescription className="text-muted-foreground">
                    Use o e-mail que você informou no cadastro.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <button type="submit" disabled={form.formState.isSubmitting} className={authButton}>
              <Check className="size-4 shrink-0" strokeWidth={2} aria-hidden />
              {form.formState.isSubmitting ? "Enviando…" : "Enviar instruções"}
            </button>
          </fieldset>
        </form>
      </Form>
    </AuthShell>
  );
}
