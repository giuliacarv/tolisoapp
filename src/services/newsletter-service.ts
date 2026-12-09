import { createServerFn } from "@tanstack/react-start";

import { NEWSLETTER_ENABLED, newsletterSignupSchema } from "@/domain/newsletter";
import {
  recordNewsletterSignup,
  resendContactSettings,
  syncResendContact,
} from "./newsletter.server";

export const subscribeNewsletter = createServerFn({ method: "POST" })
  .validator(newsletterSignupSchema)
  .handler(async ({ data }) => {
    if (!NEWSLETTER_ENABLED)
      throw new Error("A newsletter ainda não está disponível. Tente novamente mais tarde.");
    // Robôs recebem a mesma resposta, sem gravar nada.
    if (data.website) return { ok: true as const };

    await recordNewsletterSignup(data);
    await syncResendContact(data.email, resendContactSettings());
    return { ok: true as const };
  });
