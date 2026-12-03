import { createFileRoute, Link } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, LifeBuoy, ShieldAlert } from "lucide-react";
import { z } from "zod";

import { Shell, SolHeading, SolPageHero, SolPageShell, SolSection } from "@/components/home3/shell";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useHydrated } from "@/hooks/use-hydrated";
import { useComingSoon } from "@/hooks/use-coming-soon";

import { SITE_URL } from "@/config/site";

/** Categorias de atendimento oferecidas no formulário. */
const CONTACT_CATEGORIES = [
  "Dúvida",
  "Problema com oferta",
  "Problema com cupom",
  "Créditos",
  "Privacidade",
  "Parceria",
  "Outro",
] as const;

/**
 * Validação completa no frontend. O mesmo schema poderá ser reutilizado pelo
 * serviço de atendimento quando a integração existir.
 */
const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: "Informe seu nome (mínimo de 2 caracteres)." })
    .max(100, { message: "O nome deve ter no máximo 100 caracteres." }),
  email: z
    .string()
    .trim()
    .min(1, { message: "Informe seu e-mail." })
    .email({ message: "Informe um e-mail válido." })
    .max(255, { message: "O e-mail deve ter no máximo 255 caracteres." }),
  subject: z
    .string()
    .trim()
    .min(3, { message: "Descreva o assunto em pelo menos 3 caracteres." })
    .max(120, { message: "O assunto deve ter no máximo 120 caracteres." }),
  category: z.enum(CONTACT_CATEGORIES, {
    errorMap: () => ({ message: "Selecione uma categoria." }),
  }),
  message: z
    .string()
    .trim()
    .min(20, { message: "Detalhe sua mensagem em pelo menos 20 caracteres." })
    .max(1000, { message: "A mensagem deve ter no máximo 1000 caracteres." }),
});

type ContactValues = z.infer<typeof contactSchema>;

export const Route = createFileRoute("/contato")({
  head: () => {
    const title = "Contato | Tô Liso";
    const description =
      "Prévia demonstrativa do formulário de contato do EconomizAI. Os dados não são enviados nem armazenados.";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `${SITE_URL}/contato` },
        { property: "og:image", content: `${SITE_URL}/og-descontai.jpg` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: `${SITE_URL}/og-descontai.jpg` },
      ],
      links: [{ rel: "canonical", href: `${SITE_URL}/contato` }],
    };
  },
  component: ContactPage,
});

function ContactPage() {
  const hydrated = useHydrated();
  const form = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    mode: "onBlur",
    defaultValues: { name: "", email: "", subject: "", message: "" },
  });

  const messageLength = form.watch("message")?.length ?? 0;

  const notifyComingSoon = useComingSoon(
    "O atendimento ainda não está ativo. Os dados não foram enviados.",
  );

  /**
   * Ponto único de integração futura. Nada é enviado, armazenado ou processado:
   * apenas confirmamos que o formulário está válido.
   */
  function onSubmit(_values: ContactValues) {
    notifyComingSoon();
  }

  return (
    <SolPageShell>
      <SolPageHero
        eyebrow="Contato"
        title="Nosso atendimento ainda não está disponível por aqui."
        description="Enquanto preparamos o canal de atendimento, consulte a Central de ajuda para tirar dúvidas sobre o Tô Liso. O formulário abaixo é apenas uma demonstração e não envia mensagens."
      />

      <SolSection className="pt-4" aria-labelledby="formulario-contato">
        <Shell>
          <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:items-start lg:gap-14">
            <div>
              <SolHeading
                eyebrow="Demonstração"
                title={<span id="formulario-contato">Prévia do formulário</span>}
                description="Use apenas dados fictícios. Os campos demonstram a validação no navegador e nenhuma informação é enviada."
              />

              <div className="mt-8 space-y-4">
                <div className="sol-card flex items-start gap-3.5 border border-primary/25 p-5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
                    <ShieldAlert className="size-5" strokeWidth={2.2} aria-hidden />
                  </span>
                  <p className="text-xs leading-relaxed text-foreground">
                    Nunca informe senhas, códigos de verificação ou dados de cartão nesta ou em
                    qualquer outra mensagem. O EconomizAI jamais solicita esse tipo de informação.
                  </p>
                </div>

                <div className="sol-card flex items-start gap-3.5 p-5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
                    <LifeBuoy className="size-5" strokeWidth={2.2} aria-hidden />
                  </span>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Muitas dúvidas já estão respondidas na{" "}
                    <Link
                      to="/ajuda"
                      className="inline-flex min-h-11 items-center font-bold text-primary underline-offset-4 hover:underline"
                    >
                      Central de ajuda
                    </Link>
                    .
                  </p>
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground">
                  Use somente dados fictícios. Esta página não recebe solicitações e não salva as
                  informações preenchidas.
                </p>
              </div>
            </div>

            <div className="sol-card p-6 sm:p-8">
              <Form {...form}>
                <form
                  method="post"
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-5"
                  noValidate
                  aria-busy={!hydrated || form.formState.isSubmitting}
                >
                  {!hydrated ? (
                    <p role="status" className="text-sm">
                      Preparando a validação local…
                    </p>
                  ) : null}
                  <noscript>
                    Ative o JavaScript para testar a validação. Nenhum dado será enviado.
                  </noscript>
                  <fieldset
                    disabled={!hydrated || form.formState.isSubmitting}
                    className="space-y-5"
                  >
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-semibold text-foreground">
                            Nome
                          </FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              autoComplete="name"
                              placeholder="Seu nome"
                              maxLength={100}
                              className="min-h-12 rounded-2xl border-border bg-secondary px-4 shadow-none"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-semibold text-foreground">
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
                              className="min-h-12 rounded-2xl border-border bg-secondary px-4 shadow-none"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="subject"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-semibold text-foreground">
                            Assunto
                          </FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="Resumo em uma linha"
                              maxLength={120}
                              className="min-h-12 rounded-2xl border-border bg-secondary px-4 shadow-none"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-semibold text-foreground">
                            Categoria
                          </FormLabel>
                          <Select value={field.value} onValueChange={field.onChange}>
                            <FormControl>
                              <SelectTrigger className="min-h-12 rounded-2xl border-border bg-secondary px-4 shadow-none">
                                <SelectValue placeholder="Selecione uma categoria" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {CONTACT_CATEGORIES.map((category) => (
                                <SelectItem key={category} value={category}>
                                  {category}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-semibold text-foreground">
                            Mensagem
                          </FormLabel>
                          <FormControl hasDescription>
                            <Textarea
                              {...field}
                              rows={6}
                              maxLength={1000}
                              placeholder="Descreva sua dúvida ou o problema encontrado."
                              className="resize-y rounded-2xl border-border bg-secondary p-4 shadow-none"
                            />
                          </FormControl>
                          <FormDescription className="text-right tabular-nums">
                            {messageLength}/1000
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex flex-wrap gap-3">
                      <button type="submit" className="sol-pill flex-1 text-sm">
                        <Check className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
                        {form.formState.isSubmitting
                          ? "Validando…"
                          : "Testar validação (sem envio)"}
                      </button>
                      <button
                        type="button"
                        onClick={() => form.reset()}
                        className="sol-pill-ghost text-sm"
                      >
                        Limpar
                      </button>
                    </div>
                  </fieldset>
                </form>
              </Form>
            </div>
          </div>
        </Shell>
      </SolSection>
    </SolPageShell>
  );
}
