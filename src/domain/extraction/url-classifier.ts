/**
 * CLASSIFICADOR E CANONICALIZADOR DETERMINÍSTICO DE URLS (ZERO REDE)
 * ---------------------------------------------------------------------------
 * Identifica domínio, loja conhecida, identificadores externos (ASIN, MLB, SKU),
 * parâmetros de afiliação, URL canônica limpa e tipo provável de produto.
 */

import type { AdminStoreRecord, ProductType } from "@/domain/admin/types";

const TRACKING_PARAMS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "utm_id",
  "fbclid",
  "gclid",
  "gbraid",
  "wbraid",
  "msclkid",
  "yclid",
  "mc_cid",
  "mc_eid",
  "ref",
  "ref_",
  "pf_rd_p",
  "pf_rd_r",
  "pd_rd_w",
  "pd_rd_wg",
  "pd_rd_r",
  "qid",
  "sr",
  "crid",
  "sprefix",
  "dib",
  "dib_tag",
  "psc",
  "th",
  "matt_tool",
  "matt_word",
  "pdp_filters",
]);

const AFFILIATE_PARAM_KEYS = new Set([
  "tag",
  "ascsubtag",
  "aff_id",
  "affiliate_id",
  "awinmid",
  "awinaffid",
  "clickid",
  "hotmart_aff",
  "ref_code",
  "coupon",
  "af",
]);

const DIGITAL_DOMAINS = [
  "udemy.com",
  "hotmart.com",
  "kiwify.com.br",
  "coursera.org",
  "alura.com.br",
  "store.steampowered.com",
  "epicgames.com",
  "nuuvem.com",
  "gog.com",
  "gumroad.com",
  "domestika.org",
];

const SUBSCRIPTION_DOMAINS = [
  "notion.so",
  "figma.com",
  "openai.com",
  "claude.ai",
  "canva.com",
  "spotify.com",
  "netflix.com",
  "primevideo.com",
  "adobe.com",
  "microsoft.com",
  "1password.com",
  "nordvpn.com",
];

export interface UrlClassification {
  readonly valid: boolean;
  readonly reason?: string;
  readonly originalUrl: string;
  readonly normalizedUrl: string | null;
  readonly canonicalUrl: string | null;
  readonly hostname: string | null;
  readonly detectedStoreId: string | null;
  readonly detectedStoreName: string | null;
  readonly externalId: string | null;
  readonly inferredProductType: ProductType;
  readonly suggestedCategoryId: string | null;
  readonly hasAffiliateParams: boolean;
  readonly extractionAllowedByStore: boolean;
}

function hostMatchesDomain(hostname: string, domain: string): boolean {
  const h = hostname.toLowerCase();
  const d = domain.toLowerCase();
  return h === d || h.endsWith(`.${d}`);
}

export function extractExternalProductId(url: URL): string | null {
  const host = url.hostname.toLowerCase();
  const pathname = url.pathname;

  // Amazon ASIN: /dp/B0XXXXXXX ou /gp/product/B0XXXXXXX
  if (hostMatchesDomain(host, "amazon.com.br") || hostMatchesDomain(host, "amazon.com")) {
    const asinMatch = pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})(?:\/|$|\?)/i);
    if (asinMatch?.[1]) return `ASIN:${asinMatch[1].toUpperCase()}`;
  }

  // Mercado Livre MLB / MLBU ID: /p/MLB12345678, /up/MLBU12345678, /MLB-1234567890 ou #...wid=MLB123
  if (
    hostMatchesDomain(host, "mercadolivre.com.br") ||
    hostMatchesDomain(host, "mercadolibre.com")
  ) {
    const mlbMatch =
      pathname.match(/(MLBU?-?\d{6,14})/i) ??
      `${url.search}${url.hash}`.match(/wid=(MLB-?\d{6,14})/i);
    if (mlbMatch?.[1]) return mlbMatch[1].toUpperCase().replace("-", "");
  }

  // KaBuM! /produto/123456
  if (hostMatchesDomain(host, "kabum.com.br")) {
    const kabumMatch = pathname.match(/\/produto\/(\d{4,12})/i);
    if (kabumMatch?.[1]) return `KABUM:${kabumMatch[1]}`;
  }

  // Steam /app/123456
  if (hostMatchesDomain(host, "store.steampowered.com")) {
    const steamMatch = pathname.match(/\/app\/(\d{2,10})/i);
    if (steamMatch?.[1]) return `STEAM:${steamMatch[1]}`;
  }

  // Magazine Luiza /p/abc12345/
  if (hostMatchesDomain(host, "magazineluiza.com.br") || hostMatchesDomain(host, "magalu.com.br")) {
    const magaluMatch = pathname.match(/\/p\/([a-z0-9]{6,14})\//i);
    if (magaluMatch?.[1]) return `MAGALU:${magaluMatch[1].toLowerCase()}`;
  }

  return null;
}

function inferTypeAndCategory(url: URL): { productType: ProductType; categoryId: string | null } {
  const host = url.hostname.toLowerCase();
  const full = `${host}${url.pathname}`.toLowerCase();

  if (SUBSCRIPTION_DOMAINS.some((d) => hostMatchesDomain(host, d))) {
    return { productType: "subscription", categoryId: "informatica" };
  }
  if (DIGITAL_DOMAINS.some((d) => hostMatchesDomain(host, d))) {
    return { productType: "digital", categoryId: "informatica" };
  }
  if (/curso|ebook|software|licenca|assinatura|saas|plugin|template|app/.test(full)) {
    return { productType: "digital", categoryId: "informatica" };
  }
  if (/notebook|laptop|teclado|mouse|monitor|ssd|placa-de-video|gpu|processador|ram/.test(full)) {
    return { productType: "physical", categoryId: "informatica" };
  }
  if (
    /fone|headphone|smartwatch|celular|smartphone|iphone|galaxy|tv|caixa-de-som|kindle/.test(full)
  ) {
    return { productType: "physical", categoryId: "eletronicos" };
  }
  if (
    /cafeteira|air-fryer|airfryer|fritadeira|aspirador|liquidificador|panela|cozinha|luminaria/.test(
      full,
    )
  ) {
    return { productType: "physical", categoryId: "casa" };
  }
  if (/perfume|serum|shampoo|skincare|hidratante|maquiagem|protetor-solar/.test(full)) {
    return { productType: "physical", categoryId: "beleza" };
  }
  if (/tenis|camiseta|jaqueta|vestido|calca|mochila|bolsa/.test(full)) {
    return { productType: "physical", categoryId: "moda" };
  }
  if (/relogio|carteira|oculos|cinto/.test(full)) {
    return { productType: "physical", categoryId: "acessorios" };
  }
  return { productType: "physical", categoryId: null };
}

export function classifyAndCanonicalizeUrl(
  rawUrl: string,
  knownStores: readonly AdminStoreRecord[] = [],
): UrlClassification {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      valid: false,
      reason: "URL vazia.",
      originalUrl: rawUrl,
      normalizedUrl: null,
      canonicalUrl: null,
      hostname: null,
      detectedStoreId: null,
      detectedStoreName: null,
      externalId: null,
      inferredProductType: "physical",
      suggestedCategoryId: null,
      hasAffiliateParams: false,
      extractionAllowedByStore: false,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      reason: "Endereço inválido. Informe uma URL completa começando com https://.",
      originalUrl: trimmed,
      normalizedUrl: null,
      canonicalUrl: null,
      hostname: null,
      detectedStoreId: null,
      detectedStoreName: null,
      externalId: null,
      inferredProductType: "physical",
      suggestedCategoryId: null,
      hasAffiliateParams: false,
      extractionAllowedByStore: false,
    };
  }

  if (parsed.protocol !== "https:") {
    return {
      valid: false,
      reason: "Somente endereços HTTPS são permitidos por segurança.",
      originalUrl: trimmed,
      normalizedUrl: null,
      canonicalUrl: null,
      hostname: parsed.hostname || null,
      detectedStoreId: null,
      detectedStoreName: null,
      externalId: null,
      inferredProductType: "physical",
      suggestedCategoryId: null,
      hasAffiliateParams: false,
      extractionAllowedByStore: false,
    };
  }

  if (parsed.username || parsed.password || parsed.port) {
    return {
      valid: false,
      reason: "URLs com credenciais ou portas personalizadas não são permitidas.",
      originalUrl: trimmed,
      normalizedUrl: null,
      canonicalUrl: null,
      hostname: parsed.hostname,
      detectedStoreId: null,
      detectedStoreName: null,
      externalId: null,
      inferredProductType: "physical",
      suggestedCategoryId: null,
      hasAffiliateParams: false,
      extractionAllowedByStore: false,
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^\d+\.\d+\.\d+\.\d+$/.test(host) ||
    host.startsWith("[")
  ) {
    return {
      valid: false,
      reason: "Hosts locais ou endereços IP diretos são bloqueados por proteção contra SSRF.",
      originalUrl: trimmed,
      normalizedUrl: null,
      canonicalUrl: null,
      hostname: host,
      detectedStoreId: null,
      detectedStoreName: null,
      externalId: null,
      inferredProductType: "physical",
      suggestedCategoryId: null,
      hasAffiliateParams: false,
      extractionAllowedByStore: false,
    };
  }

  // Verifica presença de parâmetros de afiliação na URL original
  let hasAffiliateParams = false;
  for (const key of parsed.searchParams.keys()) {
    if (AFFILIATE_PARAM_KEYS.has(key.toLowerCase())) {
      hasAffiliateParams = true;
      break;
    }
  }

  // Identifica loja cadastrada
  const matchedStore = knownStores.find((store) =>
    store.domains.some((domain) => hostMatchesDomain(host, domain)),
  );

  // Extrai identificador externo e constrói URL canônica limpa
  const externalId = extractExternalProductId(parsed);
  const cleanUrl = new URL(parsed.toString());
  cleanUrl.hash = "";
  for (const key of [...cleanUrl.searchParams.keys()]) {
    const lower = key.toLowerCase();
    if (TRACKING_PARAMS.has(lower) || AFFILIATE_PARAM_KEYS.has(lower)) {
      cleanUrl.searchParams.delete(key);
    }
  }

  let canonicalUrl = cleanUrl.toString();
  if (externalId?.startsWith("ASIN:") && hostMatchesDomain(host, "amazon.com.br")) {
    canonicalUrl = `https://www.amazon.com.br/dp/${externalId.slice(5)}`;
  } else if (externalId?.startsWith("MLB") && hostMatchesDomain(host, "mercadolivre.com.br")) {
    // Mantém caminho sem query para URLs canônicas do ML
    canonicalUrl = `${cleanUrl.origin}${cleanUrl.pathname}`;
  } else if (cleanUrl.search === "") {
    canonicalUrl = `${cleanUrl.origin}${cleanUrl.pathname}`;
  }

  const { productType, categoryId } = inferTypeAndCategory(parsed);

  return {
    valid: true,
    originalUrl: trimmed,
    normalizedUrl: parsed.toString(),
    canonicalUrl,
    hostname: host,
    detectedStoreId: matchedStore?.id ?? null,
    detectedStoreName: matchedStore?.name ?? null,
    externalId,
    inferredProductType: productType,
    suggestedCategoryId: categoryId,
    hasAffiliateParams,
    extractionAllowedByStore: matchedStore
      ? matchedStore.extractionAllowed && Boolean(matchedStore.permissionReference?.trim())
      : false,
  };
}
