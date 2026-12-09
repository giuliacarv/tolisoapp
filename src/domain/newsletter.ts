import { z } from "zod";

/** Versão do texto de consentimento gravada com cada inscrição (LGPD). */
export const NEWSLETTER_CONSENT_VERSION = "newsletter-2026-12-09";

/** A newsletter só aparece quando a captura estiver ativa no ambiente. */
export const NEWSLETTER_ENABLED = import.meta.env.VITE_NEWSLETTER_ENABLED === "true";

export const newsletterSourceSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9-]{1,40}$/)
  .catch("site");

export const newsletterSignupSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, { message: "Informe seu e-mail." })
    .email({ message: "Informe um e-mail válido." })
    .max(254, { message: "O e-mail deve ter no máximo 254 caracteres." })
    .transform((value) => value.toLowerCase()),
  consent: z.literal(true, {
    errorMap: () => ({ message: "Confirme que deseja receber os e-mails." }),
  }),
  /** Campo-isca invisível: pessoas deixam vazio, robôs costumam preencher. */
  website: z.string().max(200).optional().default(""),
  source: newsletterSourceSchema.optional().default("site"),
});

export type NewsletterSignupInput = z.input<typeof newsletterSignupSchema>;
export type NewsletterSignup = z.output<typeof newsletterSignupSchema>;
