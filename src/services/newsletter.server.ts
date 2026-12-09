import { createClient } from "@supabase/supabase-js";

import { NEWSLETTER_CONSENT_VERSION, type NewsletterSignup } from "@/domain/newsletter";
import { accountConfiguration } from "./account.server";

type FetchLike = (input: string, init: RequestInit) => Promise<Pick<Response, "ok" | "status">>;

export interface ResendContactSettings {
  apiKey?: string;
  segmentId?: string;
}

export function resendContactSettings(): ResendContactSettings {
  return {
    apiKey: process.env.RESEND_API_KEY?.trim() || undefined,
    segmentId: process.env.RESEND_NEWSLETTER_SEGMENT_ID?.trim() || undefined,
  };
}

/**
 * Copia o inscrito para os contatos do Resend (envio das campanhas).
 * É opcional e não bloqueia a inscrição: a lista no Supabase é a fonte de verdade.
 * Um contato já existente não é alterado, para respeitar quem saiu pela página do Resend.
 */
export async function syncResendContact(
  email: string,
  settings: ResendContactSettings,
  fetchImpl: FetchLike = fetch,
): Promise<"skipped" | "synced" | "failed"> {
  if (!settings.apiKey) return "skipped";
  try {
    const response = await fetchImpl("https://api.resend.com/contacts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${settings.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        unsubscribed: false,
        ...(settings.segmentId ? { segments: [{ id: settings.segmentId }] } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) return "synced";
    console.warn(`[newsletter] Resend recusou o contato (HTTP ${response.status}).`);
    return "failed";
  } catch {
    console.warn("[newsletter] Falha de rede ao sincronizar contato com o Resend.");
    return "failed";
  }
}

/** Grava a inscrição pela função pública do banco, sem revelar se o e-mail já existia. */
export async function recordNewsletterSignup(signup: NewsletterSignup) {
  const config = accountConfiguration();
  if (config.kind !== "configured")
    throw new Error("A newsletter ainda não está disponível. Tente novamente mais tarde.");

  const client = createClient(config.config.base, config.config.key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { error } = await client.rpc("subscribe_newsletter", {
    p_email: signup.email,
    p_source: signup.source,
    p_consent_version: NEWSLETTER_CONSENT_VERSION,
  });
  if (error) {
    console.warn(`[newsletter] Inscrição recusada pelo banco (${error.code ?? "sem código"}).`);
    throw new Error("Não foi possível concluir sua inscrição. Tente novamente.");
  }
}
