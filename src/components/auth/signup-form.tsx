import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Mail } from "lucide-react";
import { GoogleOAuthSection } from "@/components/auth/google-oauth-section";
import { useHydrated } from "@/hooks/use-hydrated";
import { Form } from "@/components/ui/form";
import { accountErrorMessage } from "@/lib/account-feedback";
import { signUp } from "@/services/account-service";
import { registrationFormSchema, type RegistrationFormValues } from "@/domain/account";
import { ConfirmEmailForm } from "@/components/auth/confirm-email-form";
import { SignUpFields } from "@/components/auth/signup-fields";
import { authButton, authLink } from "@/components/auth/auth-shell";

/** Cadastro: mesma validação e envio na página /criar-conta e no pop-up. */
export function SignUpForm({ oauthError = false }: { oauthError?: boolean }) {
  const hydrated = useHydrated();
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const form = useForm<RegistrationFormValues>({
    resolver: zodResolver(registrationFormSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  });
  const acceptedTerms = form.watch("acceptTerms");

  /** Sign-up may require email confirmation before any session is available. */
  async function onSubmit(values: RegistrationFormValues) {
    form.clearErrors("root");
    try {
      const result = await signUp({
        signal: AbortSignal.timeout(30_000),
        data: {
          email: values.email,
          password: values.password,
          fullName: values.fullName,
          acceptTerms: true,
        },
      });
      if (result.signedIn) {
        window.location.assign("/minha-conta");
        return;
      }
      setSubmittedEmail(values.email);
      form.reset();
    } catch (error) {
      form.setError("root", {
        message: accountErrorMessage(error, "Não foi possível cadastrar. Tente novamente."),
      });
    }
  }

  return submittedEmail ? (
    <div className="space-y-4 text-base leading-relaxed">
      <Mail className="size-8 text-primary" aria-hidden />
      <h2 className="text-xl font-bold">Confira seu e-mail.</h2>
      <p>
        Para ativar sua conta, digite o código recebido em{" "}
        <strong className="break-all">{submittedEmail}</strong>.
      </p>
      <p>Confira também o spam. Se já possui conta, entre ou recupere sua senha.</p>
      <ConfirmEmailForm initialEmail={submittedEmail} />
      <button type="button" onClick={() => setSubmittedEmail(null)} className={authLink}>
        Usar outro e-mail
      </button>
    </div>
  ) : (
    <Form {...form}>
      {oauthError ? (
        <p
          role="alert"
          className="mb-5 rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-sm font-medium text-destructive"
        >
          Não foi possível entrar com o Google. Tente novamente.
        </p>
      ) : null}
      <form
        method="post"
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
        aria-busy={!hydrated || form.formState.isSubmitting}
      >
        {!hydrated && (
          <p role="status" className="mb-4 text-sm">
            Preparando formulário seguro…
          </p>
        )}
        <noscript>Ative o JavaScript para criar sua conta com segurança.</noscript>
        {form.formState.errors.root && (
          <p
            role="alert"
            className="mb-5 rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-sm font-medium text-destructive"
          >
            {form.formState.errors.root.message}
          </p>
        )}
        {form.formState.submitCount > 0 &&
          !form.formState.isValid &&
          Object.keys(form.formState.errors).some((key) => key !== "root") && (
            <p role="alert" className="mb-5 text-sm font-medium text-destructive">
              Confira os campos indicados abaixo para continuar.
            </p>
          )}
        <fieldset disabled={!hydrated || form.formState.isSubmitting} className="min-w-0 space-y-5">
          <SignUpFields />

          <button
            type="submit"
            disabled={!hydrated || form.formState.isSubmitting}
            className={authButton}
          >
            <Check className="size-4 shrink-0" strokeWidth={2} aria-hidden />
            {!hydrated
              ? "Carregando…"
              : form.formState.isSubmitting
                ? "Criando conta…"
                : "Criar minha conta"}
          </button>
          <GoogleOAuthSection
            source="signup"
            next="/minha-conta"
            acceptedTerms={acceptedTerms}
            onTermsRequired={async (): Promise<void> => {
              await form.trigger("acceptTerms", { shouldFocus: true });
            }}
            disabled={form.formState.isSubmitting}
          />
        </fieldset>
      </form>
    </Form>
  );
}
