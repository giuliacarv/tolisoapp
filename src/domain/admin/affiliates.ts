import { z } from "zod";
import { isSafeHttpsUrl, matchesStoreUrl } from "@/domain/catalog-links";
import type { AdminStoreRecord } from "./types";

export const affiliateProviderIds = ["shopee", "mercadolivre"] as const;
export type AffiliateProviderId = (typeof affiliateProviderIds)[number];
export const affiliateModes = ["none", "manual", "automatic"] as const;
export const affiliateGenerationSchema = z.object({
  provider: z.enum(affiliateProviderIds),
  configurationId: z.string().max(80),
  generatedAt: z.string().datetime(),
  proof: z.string().max(300),
});
export type AffiliateGeneration = z.infer<typeof affiliateGenerationSchema>;

const targets = {
  shopee: {
    label: "Shopee Afiliados",
    method: "affiliate_open_api",
    hosts: ["shopee.com.br", "www.shopee.com.br"],
    shorts: ["s.shopee.com.br", "br.shp.ee", "shope.ee"],
  },
  mercadolivre: {
    label: "Mercado Livre Afiliados",
    method: "url_parameterization",
    hosts: ["mercadolivre.com.br", "www.mercadolivre.com.br", "produto.mercadolivre.com.br"],
    shorts: ["meli.la", "mercadolivre.com", "www.mercadolivre.com"],
  },
} as const;
export const affiliateProviders = targets;

export function getAffiliateOriginalUrl(payload: {
  destinationUrl: string;
  affiliateOriginalUrl?: string | null;
}) {
  return payload.affiliateOriginalUrl || payload.destinationUrl;
}

export function parseAffiliateUrl(value: string): URL | null {
  if (
    value.length > 2000 ||
    !value.startsWith("https://") ||
    value.includes("\\") ||
    !isSafeHttpsUrl(value)
  ) {
    return null;
  }
  return new URL(value);
}

export function detectAffiliateProvider(url: URL): AffiliateProviderId | undefined {
  return affiliateProviderIds.find((id) => {
    const { hosts, shorts } = targets[id];
    return [...hosts, ...shorts].some((host) => host === url.hostname);
  });
}

export function providerForStore(
  store: AdminStoreRecord | undefined,
): AffiliateProviderId | undefined {
  return affiliateProviderIds.find((id) =>
    targets[id].hosts.some((host) => matchesStoreUrl("https://" + host, store?.domains ?? [])),
  );
}

export function suggestAffiliateStore(value: string, stores: readonly AdminStoreRecord[]) {
  const url = parseAffiliateUrl(value);
  if (!url) return undefined;
  const provider = detectAffiliateProvider(url);
  const matching = stores.filter(
    (store) =>
      store.active &&
      (provider ? providerForStore(store) === provider : matchesStoreUrl(value, store.domains)),
  );
  return matching.length === 1 ? matching[0] : undefined;
}

export function isAffiliateShortUrl(provider: AffiliateProviderId, url: URL) {
  if (!targets[provider].shorts.some((host) => host === url.hostname)) return false;
  return url.hostname === "mercadolivre.com" || url.hostname === "www.mercadolivre.com"
    ? /^\/sec\/[\w-]+\/?$/.test(url.pathname)
    : /^\/[\w-]+\/?$/.test(url.pathname);
}

export function isAffiliateProductUrl(provider: AffiliateProviderId, url: URL) {
  if (!targets[provider].hosts.some((host) => host === url.hostname)) return false;
  if (provider === "shopee") {
    return /^\/product\/\d+\/\d+\/?$|^\/[^/]+-i\.\d+\.\d+\/?$/i.test(url.pathname);
  }
  return url.hostname === "produto.mercadolivre.com.br"
    ? /^\/MLB-\d+(?:-[^/]+)?_JM\/?$/i.test(url.pathname)
    : /^\/(?:[^/]+\/)?p\/MLB\d+\/?$/i.test(url.pathname) &&
        !/^\/(?:social|loja|categoria|ofertas)\//i.test(url.pathname);
}

export const mercadoTrackingKeys = [
  "matt_word",
  "matt_tool",
  "tag",
  "affiliate_id",
  "aff_id",
] as const;
const shopeeTrackingKeys = ["affiliate_id", "aff_id", "af_id", "uls_trackid", "sub_id"];
export function hasAffiliateTracking(provider: AffiliateProviderId, url: URL) {
  const keys: readonly string[] = provider === "shopee" ? shopeeTrackingKeys : mercadoTrackingKeys;
  return (
    [...url.searchParams.keys()].some((key) => keys.includes(key.toLowerCase())) ||
    (provider === "shopee" && url.searchParams.get("utm_source")?.startsWith("an_") === true)
  );
}

export function parameterizeMercadoLivre(url: URL, config: { mattWord: string; mattTool: string }) {
  const result = new URL(url);
  for (const key of [...result.searchParams.keys()]) {
    if (mercadoTrackingKeys.some((tracked) => tracked === key.toLowerCase())) {
      result.searchParams.delete(key);
    }
  }
  result.searchParams.set("matt_word", config.mattWord);
  result.searchParams.set("matt_tool", config.mattTool);
  return result.href;
}

export type AffiliateErrorCode =
  | "invalid_url"
  | "wrong_marketplace"
  | "not_product"
  | "tracked_source"
  | "redirect_blocked"
  | "unavailable"
  | "not_configured"
  | "disabled"
  | "pending_validation"
  | "rate_limited"
  | "in_progress"
  | "configuration_changed"
  | "unauthorized"
  | "provider_rejected"
  | "upstream"
  | "storage";

export const affiliateErrors: Record<AffiliateErrorCode, string> = {
  invalid_url: "Informe uma URL HTTPS completa e válida.",
  wrong_marketplace: "O endereço precisa corresponder à loja selecionada.",
  not_product: "Informe o endereço de um produto ou anúncio individual.",
  tracked_source:
    "A origem já contém rastreamento. Use o endereço original do produto para gerar outro link.",
  redirect_blocked:
    "Não foi possível resolver o link curto com segurança. Cole a URL completa do produto.",
  unavailable: "O destino retornou como indisponível.",
  not_configured: "Configure a integração de afiliados antes de gerar.",
  disabled: "A geração está desabilitada para esta integração.",
  pending_validation:
    "A geração automática aguarda homologação. Use um link oficial ou salve sem monetização.",
  rate_limited: "O limite de geração foi atingido. Aguarde antes de tentar novamente.",
  in_progress: "Já existe uma geração em andamento. Aguarde e tente novamente.",
  configuration_changed: "A configuração da integração mudou. Gere o link novamente.",
  unauthorized: "Sua sessão não tem permissão para esta operação.",
  provider_rejected:
    "A Shopee recusou a solicitação. Confira a permissão da API, as credenciais e a URL.",
  upstream: "A Shopee está indisponível ou retornou uma resposta inválida. Tente novamente.",
  storage: "Não foi possível acessar a configuração de afiliados. Tente novamente.",
};

export type AffiliateLinkResult =
  | { success: false; errorCode: AffiliateErrorCode }
  | {
      success: true;
      provider: AffiliateProviderId;
      originalUrl: string;
      resolvedUrl: string;
      affiliateUrl: string;
      generatedAt: string;
      configurationId: string;
      generationMethod: (typeof targets)[AffiliateProviderId]["method"];
      generationStatus: "generated" | "experimental";
      validationStatus: "provider_response" | "syntax_only" | "commercially_reviewed";
    };

export const affiliateRequestSchema = z.object({
  storeId: z.string().max(80),
  originalUrl: z.string().max(2000),
  purpose: z.enum(["offer", "preview", "connection"]),
  refresh: z.boolean().optional(),
});
export type AffiliateRequest = z.infer<typeof affiliateRequestSchema>;

export const affiliateSettingsSchema = z.discriminatedUnion("provider", [
  z.object({
    provider: z.literal("shopee"),
    enabled: z.boolean(),
    appId: z
      .string()
      .trim()
      .regex(/^\d{0,32}$/),
    secret: z.string().trim().max(512).optional(),
    removeCredentials: z.boolean().optional(),
    subIds: z
      .array(
        z
          .string()
          .trim()
          .min(1)
          .max(64)
          .regex(/^[\w.-]+$/),
      )
      .max(5),
  }),
  z.object({
    provider: z.literal("mercadolivre"),
    enabled: z.boolean(),
    profile: z
      .string()
      .trim()
      .regex(/^[\w.-]{1,80}$/),
    mattWord: z
      .string()
      .trim()
      .regex(/^[\w.-]{1,80}$/),
    mattTool: z
      .string()
      .trim()
      .regex(/^\d{1,32}$/),
    officialReference: z.string().trim().max(2000),
    evidence: z.string().trim().max(1000),
    approved: z.boolean(),
  }),
]);
export type AffiliateSettingsInput = z.infer<typeof affiliateSettingsSchema>;
