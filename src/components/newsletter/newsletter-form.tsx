import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";

import { authButton, authInput, authLink } from "@/components/auth/auth-shell";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { SITE_NAME } from "@/config/site";
import { newsletterSignupSchema, type NewsletterSignupInput } from "@/domain/newsletter";
import { useHydrated } from "@/hooks/use-hydrated";
import { subscribeNewsletter } from "@/services/newsletter-service";

/** Inscrição na newsletter com consentimento explícito e resposta neutra. */
export function NewsletterForm({ source = "site" }: { source?: string }) {
  const hydrated = useHydrated();
  const [done, setDone] = useState(false);
  const form = useForm<NewsletterSignupInput>({
    resolver: zodResolver(newsletterSignupSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { email: "", consent: false as unknown as true, website: "", source },
  });

  async function onSubmit(values: NewsletterSignupInput) {
    form.clearErrors("root");
    try {
      await subscribeNewsletter({ data: values, signal: AbortSignal.timeout(20000) });
      setDone(true);
    } catch (error) {
      const timedOut =
        error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError");
      form.setError("root", {
        message: timedOut
          ? "A solicitação demorou mais que o esperado. Confira sua conexão e tente novamente."
          : "Não foi possível concluir. Tente novamente.",
      });
    }
  }

  if (done) {
    return (
      <p
        role="status"
        className="rounded-2xl border border-saving/30 bg-saving/10 p-4 text-sm font-medium text-foreground"
      >
        Pronto! Seu e-mail está na lista. Quando os e-mails chegarem, confira também o spam e as
        promoções.
      </p>
    );
  }

  return (
    <Form {...form}>
      <form
        method="post"
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-5"
        noValidate
        aria-busy={!hydrated || form.formState.isSubmitting}
      >
        {!hydrated ? <p role="status">Preparando formulário seguro…</p> : null}
        <noscript>Ative o JavaScript para se inscrever na newsletter.</noscript>
        {form.formState.errors.root?.message ? (
          <p
            role="alert"
            className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-sm font-medium text-destructive"
          >
            {form.formState.errors.root.message}
          </p>
        ) : null}
        <fieldset disabled={!hydrated || form.formState.isSubmitting} className="min-w-0 space-y-5">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-fluid-xs font-medium text-foreground">E-mail</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="voce@email.com"
                    maxLength={254}
                    className={authInput}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {/* Campo-isca: fora da tela e da navegação por teclado. */}
          <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label>
              Site
              <input type="text" tabIndex={-1} autoComplete="off" {...form.register("website")} />
            </label>
          </div>
          <FormField
            control={form.control}
            name="consent"
            render={({ field }) => (
              <FormItem className="space-y-2">
                <div className="flex items-start gap-3">
                  <FormControl>
                    <input
                      type="checkbox"
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      checked={Boolean(field.value)}
                      onChange={(event) => field.onChange(event.target.checked)}
                      className="mt-1 size-5 shrink-0 cursor-pointer accent-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                    />
                  </FormControl>
                  <FormLabel className="min-h-11 cursor-pointer text-sm font-normal leading-relaxed text-foreground">
                    Quero receber por e-mail ofertas, cupons e novidades do {SITE_NAME}. Posso
                    cancelar a qualquer momento pelo link no fim de cada e-mail.
                  </FormLabel>
                </div>
                <p className="text-sm">
                  <Link to="/privacidade" className={authLink}>
                    Ler política de privacidade
                  </Link>
                </p>
                <FormMessage />
              </FormItem>
            )}
          />
          <button type="submit" disabled={form.formState.isSubmitting} className={authButton}>
            <Mail className="size-4 shrink-0" strokeWidth={2} aria-hidden />
            {form.formState.isSubmitting ? "Enviando…" : "Quero receber"}
          </button>
        </fieldset>
      </form>
    </Form>
  );
}
