/**
 * EXTRATOR ESTRUTURADO DE HTML (JSON-LD -> OPEN GRAPH -> MICRODATA/HTML -> ADAPTADORES)
 * ---------------------------------------------------------------------------
 * Analisa HTML de forma segura com Cheerio (sem executar scripts), rastreia a
 * proveniência exata de cada campo, detecta divergências explícitas entre fontes
 * (FieldConflict[]) e nunca inventa preço de referência nem disponibilidade.
 */

import * as cheerio from "cheerio";
import { isSafeHttpsUrl } from "@/domain/catalog-links";
import { brlToCents, formatCentsBRL, parseBrazilianPriceString } from "@/domain/admin/pricing";
import type {
  FieldConflict,
  FieldConflictCandidate,
  FieldProvenanceEntry,
  FieldProvenanceSource,
  FreeOfferKind,
  OfferDraftPayload,
  ProductType,
} from "@/domain/admin/types";
import { calculateTitleSimilarity } from "@/domain/extraction/duplicate-detector";

export interface HtmlExtractionMeta {
  readonly jsonLdFound: boolean;
  readonly ogFound: boolean;
  readonly microdataFound: boolean;
  readonly adapterApplied: string | null;
  readonly canonicalUrl: string | null;
  readonly siteName: string | null;
  readonly currency: string | null;
  readonly highPrice: number | null;
  readonly gtinOrSku: string | null;
}

export interface HtmlExtractionResult {
  readonly payload: Partial<OfferDraftPayload>;
  readonly fieldProvenance: Record<string, FieldProvenanceEntry>;
  readonly fieldConflicts: readonly FieldConflict[];
  readonly extractionMethod: string;
  readonly steps: readonly string[];
  readonly candidates: {
    readonly titles: readonly FieldConflictCandidate[];
    readonly currentPrices: readonly FieldConflictCandidate[];
    readonly originalPrices: readonly FieldConflictCandidate[];
    readonly images: readonly string[];
  };
  readonly meta: HtmlExtractionMeta;
}

interface CandidateRecord<T> {
  readonly value: T;
  readonly source: FieldProvenanceSource;
  readonly method: string;
  readonly evidence?: string;
}

const PRICE_CONFLICT_THRESHOLD_BRL = 0.5;

const SOURCE_PRIORITY: Record<FieldProvenanceSource, number> = {
  manual: 100,
  extracted_jsonld: 80,
  extracted_adapter: 75,
  extracted_og: 60,
  extracted_html: 40,
  catalog_reused: 35,
  extracted_text: 25,
  ai_suggested: 10,
};

function stripControlChars(value: string): string {
  let out = "";
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code === 9 || code === 10 || code === 13) {
      out += " ";
      continue;
    }
    if (code <= 31 || (code >= 127 && code <= 159)) continue;
    out += value[i];
  }
  return out;
}

export function sanitizeExtractedText(raw: unknown, maxLength: number): string {
  if (typeof raw !== "string") return "";
  let text = raw;
  // Se vier HTML embutido em campos JSON-LD/meta, remove tags sem executar nada
  if (/<[a-z/!][^>]*>/i.test(text)) {
    text = cheerio.load(text).text();
  }
  const cleaned = stripControlChars(text).replace(/\s+/g, " ").trim();
  if (!cleaned) return "";
  return cleaned.length > maxLength ? `${cleaned.slice(0, maxLength - 1).trimEnd()}…` : cleaned;
}

function resolveSafeHttpsUrl(raw: unknown, baseUrl: string): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("data:") || trimmed.startsWith("javascript:")) return null;
  try {
    const resolved = new URL(trimmed, baseUrl).toString();
    return isSafeHttpsUrl(resolved) ? resolved : null;
  } catch {
    return null;
  }
}

function isLikelyDecorativeImageUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    /sprite|icon|favicon|pixel|spacer|blank\.gif|1x1|logo[-_.]|badge[-_.]|transparent-pixel|grey-pixel|loading\.gif/i.test(
      lower,
    ) || /\.svg(?:$|[?#])/i.test(lower)
  );
}

/**
 * Interpreta um atributo `srcset` (ex.: `url1 600w, url2 1200w` ou `url1 1x, url2 2x`)
 * e retorna a URL HTTPS válida de maior resolução (ignorando imagens decorativas).
 */
export function extractBestUrlFromSrcset(srcset: string, baseUrl: string): string | null {
  const trimmed = srcset.trim();
  if (!trimmed) return null;

  // Respeita vírgulas internas de transformações de CDN (ex.: c_scale,w_1200/img.jpg 1200w)
  const entries = trimmed
    .split(/(?<=\s\d+(?:\.\d+)?[wx]),\s*|,\s+(?=(?:https?:\/\/|\/\/|\/|\S))/i)
    .map((part) => part.trim())
    .filter(Boolean);

  let bestUrl: string | null = null;
  let bestScore = -1;

  for (const entry of entries) {
    const tokens = entry.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;

    const rawUrl = tokens[0];
    const descriptor = tokens[1] ?? "";
    const safeUrl = resolveSafeHttpsUrl(rawUrl, baseUrl);
    if (!safeUrl || isLikelyDecorativeImageUrl(safeUrl)) continue;

    let score = 1;
    const widthMatch = descriptor.match(/^(\d+(?:\.\d+)?)w$/i);
    const densityMatch = descriptor.match(/^(\d+(?:\.\d+)?)x$/i);
    if (widthMatch) {
      score = Number(widthMatch[1]);
    } else if (densityMatch) {
      score = Number(densityMatch[1]) * 1000;
    }

    if (Number.isFinite(score) && score > bestScore) {
      bestScore = score;
      bestUrl = safeUrl;
    }
  }

  return bestUrl;
}

function parseAvailabilitySignal(raw: unknown): boolean | null {
  if (typeof raw === "boolean") return raw;
  if (typeof raw !== "string") return null;
  const normalized = raw.trim().toLowerCase();
  if (!normalized) return null;

  if (
    /outofstock|out_of_stock|out of stock|soldout|sold_out|discontinued|esgotado|indispon[ií]vel/.test(
      normalized,
    )
  ) {
    return false;
  }
  if (
    /instock|in_stock|in stock|onlineonly|limitedavailability|preorder|dispon[ií]vel|em estoque/.test(
      normalized,
    )
  ) {
    return true;
  }
  return null;
}

function formatPriceDisplay(price: number): string {
  const cents = brlToCents(price);
  return cents !== null ? formatCentsBRL(cents) : `R$ ${price.toFixed(2)}`;
}

const GENERIC_STORE_TITLES = new Set([
  "mercado libre",
  "mercado livre",
  "mercadolivre",
  "mercadolibre",
  "amazon.com.br",
  "amazon.com",
  "amazon",
  "kabum",
  "kabum!",
  "magazine luiza",
  "magalu",
  "shopee",
  "shopee brasil",
  "steam",
  "udemy",
  "hotmart",
  "login",
  "entrar",
  "sign-in",
  "sign in",
  "access denied",
  "verificação de conta",
  "verificacao de conta",
  "just a moment...",
  "attention required!",
]);

function isGenericStoreTitle(title: string): boolean {
  const clean = normalizeStoreTitleSuffix(title).toLowerCase().trim();
  return !clean || GENERIC_STORE_TITLES.has(clean);
}

function normalizeStoreTitleSuffix(title: string): string {
  return title
    .replace(
      /\s*[:|\-–—]\s*(?:Amazon\.com\.br|Mercado\s*Livre|MercadoLivre|KaBuM!?|Magazine\s+Luiza|Magalu|Shopee\s+Brasil|Casas\s+Bahia|Americanas|Submarino|Udemy|Hotmart).*$/i,
      "",
    )
    .trim();
}

function extractTypesList(node: Record<string, unknown>): readonly string[] {
  const raw = node["@type"];
  if (typeof raw === "string") return [raw.toLowerCase()];
  if (Array.isArray(raw)) {
    return raw
      .filter((item): item is string => typeof item === "string")
      .map((s) => s.toLowerCase());
  }
  return [];
}

function flattenJsonLdNodes(
  value: unknown,
  out: Record<string, unknown>[] = [],
): Record<string, unknown>[] {
  if (!value || typeof value !== "object") return out;
  if (Array.isArray(value)) {
    for (const item of value) flattenJsonLdNodes(item, out);
    return out;
  }
  const record = value as Record<string, unknown>;
  out.push(record);
  if (Array.isArray(record["@graph"])) {
    for (const graphItem of record["@graph"]) {
      flattenJsonLdNodes(graphItem, out);
    }
  }
  if (record.mainEntity && typeof record.mainEntity === "object") {
    flattenJsonLdNodes(record.mainEntity, out);
  }
  if (Array.isArray(record.hasVariant)) {
    for (const variant of record.hasVariant) {
      flattenJsonLdNodes(variant, out);
    }
  }
  return out;
}

function extractImageUrlsFromJsonLd(rawImage: unknown, baseUrl: string): readonly string[] {
  const urls: string[] = [];
  const collect = (val: unknown) => {
    if (!val) return;
    if (typeof val === "string") {
      const safe = resolveSafeHttpsUrl(val, baseUrl);
      if (safe && !urls.includes(safe)) urls.push(safe);
      return;
    }
    if (Array.isArray(val)) {
      for (const item of val) collect(item);
      return;
    }
    if (typeof val === "object") {
      const obj = val as Record<string, unknown>;
      collect(obj.url ?? obj.contentUrl ?? obj["@id"]);
    }
  };
  collect(rawImage);
  return urls;
}

function extractBrandName(rawBrand: unknown): string {
  if (typeof rawBrand === "string") return sanitizeExtractedText(rawBrand, 120);
  if (rawBrand && typeof rawBrand === "object") {
    const obj = rawBrand as Record<string, unknown>;
    return sanitizeExtractedText(obj.name ?? obj.label ?? obj.alternateName, 120);
  }
  return "";
}

function extractSellerName(rawSeller: unknown): string {
  if (typeof rawSeller === "string") return sanitizeExtractedText(rawSeller, 140);
  if (rawSeller && typeof rawSeller === "object") {
    const obj = rawSeller as Record<string, unknown>;
    return sanitizeExtractedText(obj.name ?? obj.legalName, 140);
  }
  return "";
}

interface ParsedOfferNode {
  readonly currentPrice: number | null;
  readonly originalPrice: number | null;
  readonly highPrice: number | null;
  readonly currency: string | null;
  readonly available: boolean | null;
  readonly seller: string;
  readonly url: string | null;
  readonly method: string;
}

function parseOfferNode(offer: Record<string, unknown>, baseUrl: string): ParsedOfferNode {
  const types = extractTypesList(offer);
  const isAggregate = types.some((t) => t.includes("aggregateoffer"));

  const directPrice = parseBrazilianPriceString(
    typeof offer.price === "number" || typeof offer.price === "string" ? offer.price : null,
  );
  const lowPrice = parseBrazilianPriceString(
    typeof offer.lowPrice === "number" || typeof offer.lowPrice === "string"
      ? offer.lowPrice
      : null,
  );
  const highPrice = parseBrazilianPriceString(
    typeof offer.highPrice === "number" || typeof offer.highPrice === "string"
      ? offer.highPrice
      : null,
  );

  let currentPrice = isAggregate ? (lowPrice ?? directPrice) : (directPrice ?? lowPrice);
  let originalPrice: number | null = null;

  // Verifica priceSpecification explícito (ListPrice / SRP / StrikethroughPrice)
  const specs = Array.isArray(offer.priceSpecification)
    ? offer.priceSpecification
    : offer.priceSpecification && typeof offer.priceSpecification === "object"
      ? [offer.priceSpecification]
      : [];

  for (const spec of specs) {
    if (!spec || typeof spec !== "object") continue;
    const specObj = spec as Record<string, unknown>;
    const specPrice = parseBrazilianPriceString(
      typeof specObj.price === "number" || typeof specObj.price === "string" ? specObj.price : null,
    );
    if (specPrice === null) continue;
    const priceType = String(specObj.priceType ?? "").toLowerCase();
    if (/listprice|srp|strikethrough|msrp|original/.test(priceType)) {
      originalPrice = specPrice;
    } else if (currentPrice === null) {
      currentPrice = specPrice;
    }
  }

  if (originalPrice !== null && currentPrice !== null && originalPrice <= currentPrice) {
    originalPrice = null;
  }

  const currency =
    typeof offer.priceCurrency === "string" && offer.priceCurrency.trim()
      ? offer.priceCurrency.trim().toUpperCase()
      : null;

  return {
    currentPrice,
    originalPrice,
    highPrice,
    currency,
    available: parseAvailabilitySignal(offer.availability),
    seller: extractSellerName(offer.seller ?? offer.offeredBy),
    url: resolveSafeHttpsUrl(offer.url, baseUrl),
    method: isAggregate ? "jsonld:AggregateOffer" : "jsonld:Offer",
  };
}

function parseOfferCollection(rawOffers: unknown, baseUrl: string): ParsedOfferNode | null {
  const offerNodes: Record<string, unknown>[] = [];
  const collect = (item: unknown) => {
    if (!item || typeof item !== "object") return;
    if (Array.isArray(item)) {
      for (const entry of item) collect(entry);
      return;
    }
    const obj = item as Record<string, unknown>;
    offerNodes.push(obj);
    if (obj.offers) collect(obj.offers);
  };
  collect(rawOffers);

  if (offerNodes.length === 0) return null;

  const parsedOffers = offerNodes
    .map((node) => parseOfferNode(node, baseUrl))
    .filter((o) => o.currentPrice !== null || o.available !== null || o.seller !== "");

  if (parsedOffers.length === 0) return null;

  // Prefere oferta em BRL disponível com menor preço válido
  const sorted = [...parsedOffers].sort((a, b) => {
    const aBrl = a.currency === "BRL" || a.currency === null ? 0 : 1;
    const bBrl = b.currency === "BRL" || b.currency === null ? 0 : 1;
    if (aBrl !== bBrl) return aBrl - bBrl;
    const aAvail = a.available === false ? 1 : 0;
    const bAvail = b.available === false ? 1 : 0;
    if (aAvail !== bAvail) return aAvail - bAvail;
    const aPrice = a.currentPrice ?? Number.MAX_SAFE_INTEGER;
    const bPrice = b.currentPrice ?? Number.MAX_SAFE_INTEGER;
    return aPrice - bPrice;
  });

  return sorted[0] ?? null;
}

function detectDomainHost(pageUrl: string): string {
  try {
    return new URL(pageUrl).hostname.toLowerCase();
  } catch {
    return "";
  }
}

function hostMatches(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

function detectDigitalOrSubscriptionSignals(
  $: cheerio.CheerioAPI,
  pageUrl: string,
  jsonLdTypes: ReadonlySet<string>,
  combinedText: string,
): {
  readonly productType: ProductType | null;
  readonly priceMode: "paid" | "free" | null;
  readonly freeOfferKind: FreeOfferKind | null;
  readonly subscriptionBillingCycle: string;
  readonly accessOrLicenseTerms: string;
} {
  const host = detectDomainHost(pageUrl);
  const lower = combinedText.toLowerCase();

  let productType: ProductType | null = null;
  const priceMode: "paid" | "free" | null = null;
  let freeOfferKind: FreeOfferKind | null = null;
  let subscriptionBillingCycle = "";
  let accessOrLicenseTerms = "";

  if (jsonLdTypes.has("course")) {
    productType = "digital";
    accessOrLicenseTerms =
      "Curso online — confira prazo de acesso e certificado na página oficial.";
  } else if (jsonLdTypes.has("softwareapplication")) {
    productType = "digital";
    accessOrLicenseTerms =
      "Software/aplicativo digital — confira licença e plataformas suportadas.";
  }

  if (
    hostMatches(host, "udemy.com") ||
    hostMatches(host, "hotmart.com") ||
    hostMatches(host, "kiwify.com.br") ||
    hostMatches(host, "alura.com.br") ||
    hostMatches(host, "coursera.org") ||
    hostMatches(host, "store.steampowered.com") ||
    hostMatches(host, "nuuvem.com")
  ) {
    productType = productType ?? "digital";
  }

  if (
    /plano\s+anual|cobran[çc]a\s+anual|\/ano\b|per\s+year/i.test(lower) &&
    /assinatura|plano|mensalidade|subscription|saas/i.test(lower)
  ) {
    productType = "subscription";
    subscriptionBillingCycle = "Anual";
  } else if (
    /plano\s+mensal|cobran[çc]a\s+mensal|\/m[êe]s\b|por\s+m[êe]s|per\s+month/i.test(lower) &&
    /assinatura|plano|mensalidade|subscription|saas/i.test(lower)
  ) {
    productType = "subscription";
    subscriptionBillingCycle = "Mensal";
  }

  const pageTitle = $("title").text().toLowerCase();
  const signalText = `${pageTitle} ${lower}`;
  if (/teste\s+gr[aá]tis|free\s+trial|\d+\s+dias\s+gr[aá]tis/i.test(signalText)) {
    freeOfferKind = "free_trial";
  } else if (/plano\s+gratuito|freemium/i.test(signalText)) {
    freeOfferKind = "freemium";
  } else if (/incluso\s+no\s+prime|gr[aá]tis\s+para\s+assinantes/i.test(signalText)) {
    freeOfferKind = "free_with_subscription";
  }

  return {
    productType,
    priceMode,
    freeOfferKind,
    subscriptionBillingCycle,
    accessOrLicenseTerms,
  };
}

function buildPriceConflicts(candidates: readonly CandidateRecord<number>[]): FieldConflict | null {
  if (candidates.length < 2) return null;

  // Deduplica por (source + valor aproximado em centavos)
  const unique: CandidateRecord<number>[] = [];
  for (const cand of candidates) {
    const alreadyExists = unique.some(
      (existing) => existing.source === cand.source && Math.abs(existing.value - cand.value) < 0.01,
    );
    if (!alreadyExists) unique.push(cand);
  }

  if (unique.length < 2) return null;

  // Verifica se há divergência > R$ 0,50 entre fontes distintas
  let hasDivergence = false;
  for (let i = 0; i < unique.length; i += 1) {
    for (let j = i + 1; j < unique.length; j += 1) {
      if (Math.abs(unique[i].value - unique[j].value) > PRICE_CONFLICT_THRESHOLD_BRL) {
        hasDivergence = true;
        break;
      }
    }
    if (hasDivergence) break;
  }

  if (!hasDivergence) return null;

  return {
    field: "currentPrice",
    label: "Preço atual",
    resolved: false,
    candidates: unique.map((c) => ({
      value: c.value,
      displayValue: formatPriceDisplay(c.value),
      source: c.source,
      method: c.method,
      evidence: c.evidence,
    })),
  };
}

function buildTitleConflicts(candidates: readonly CandidateRecord<string>[]): FieldConflict | null {
  if (candidates.length < 2) return null;

  const unique: CandidateRecord<string>[] = [];
  for (const cand of candidates) {
    const clean = normalizeStoreTitleSuffix(cand.value);
    if (clean.length < 4) continue;
    const exists = unique.some(
      (u) => normalizeStoreTitleSuffix(u.value).toLowerCase() === clean.toLowerCase(),
    );
    if (!exists) unique.push({ ...cand, value: clean });
  }

  if (unique.length < 2) return null;

  const primary = unique[0];
  const divergent: CandidateRecord<string>[] = [primary];

  for (let i = 1; i < unique.length; i += 1) {
    const other = unique[i];
    const aLower = primary.value.toLowerCase();
    const bLower = other.value.toLowerCase();
    // Se um título for apenas versão mais completa/truncada do outro, não é conflito real
    if (aLower.includes(bLower) || bLower.includes(aLower)) continue;
    const similarity = calculateTitleSimilarity(primary.value, other.value);
    if (similarity < 0.5) {
      divergent.push(other);
    }
  }

  if (divergent.length < 2) return null;

  return {
    field: "name",
    label: "Nome do produto",
    resolved: false,
    candidates: divergent.map((c) => ({
      value: c.value,
      displayValue: c.value,
      source: c.source,
      method: c.method,
      evidence: c.evidence,
    })),
  };
}

function buildAvailabilityConflicts(
  candidates: readonly CandidateRecord<boolean>[],
): FieldConflict | null {
  if (candidates.length < 2) return null;
  const hasTrue = candidates.some((c) => c.value === true);
  const hasFalse = candidates.some((c) => c.value === false);
  if (!hasTrue || !hasFalse) return null;

  const firstTrue = candidates.find((c) => c.value === true)!;
  const firstFalse = candidates.find((c) => c.value === false)!;

  return {
    field: "available",
    label: "Disponibilidade em estoque",
    resolved: false,
    candidates: [
      {
        value: "true",
        displayValue: "Disponível",
        source: firstTrue.source,
        method: firstTrue.method,
        evidence: firstTrue.evidence,
      },
      {
        value: "false",
        displayValue: "Indisponível / Esgotado",
        source: firstFalse.source,
        method: firstFalse.method,
        evidence: firstFalse.evidence,
      },
    ],
  };
}

const MAX_NEXT_DATA_BYTES = 512 * 1024;
const MAX_NEXT_DATA_DEPTH = 6;
const MAX_NEXT_DATA_NODES = 400;
const MAX_INLINE_SCRIPT_SCAN_CHARS = 512 * 1024;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function extractAmazonDynamicImages(
  rawAttr: string | undefined,
  baseUrl: string,
): readonly string[] {
  if (!rawAttr || rawAttr.length > 131_072) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawAttr);
  } catch {
    return [];
  }
  if (!isPlainRecord(parsed)) return [];

  const scored: { url: string; area: number }[] = [];
  for (const [rawUrl, dims] of Object.entries(parsed)) {
    const safeUrl = resolveSafeHttpsUrl(rawUrl, baseUrl);
    if (!safeUrl || isLikelyDecorativeImageUrl(safeUrl)) continue;
    let area = 0;
    if (
      Array.isArray(dims) &&
      dims.length >= 2 &&
      typeof dims[0] === "number" &&
      typeof dims[1] === "number" &&
      Number.isFinite(dims[0]) &&
      Number.isFinite(dims[1])
    ) {
      area = Math.max(0, dims[0]) * Math.max(0, dims[1]);
    }
    scored.push({ url: safeUrl, area });
  }

  scored.sort((a, b) => b.area - a.area);
  const unique: string[] = [];
  for (const entry of scored) {
    if (!unique.includes(entry.url)) unique.push(entry.url);
  }
  return unique;
}

function extractAmazonScriptImages($: cheerio.CheerioAPI, baseUrl: string): readonly string[] {
  const hiResUrls: string[] = [];
  const largeUrls: string[] = [];

  $("script").each((_, el) => {
    if (hiResUrls.length >= 12 && largeUrls.length >= 12) return false;
    const text = $(el).contents().text();
    if (!text || text.length > MAX_INLINE_SCRIPT_SCAN_CHARS || !text.includes("media-amazon.com")) {
      return;
    }

    const hiResRegex =
      /"hiRes"\s*:\s*"(https?:\\?\/\\?\/m\.media-amazon\.com\\?\/images\\?\/I\\?\/[^"]+)"/g;
    for (const match of text.matchAll(hiResRegex)) {
      if (hiResUrls.length >= 12) break;
      const unescaped = match[1].replace(/\\\//g, "/");
      const safeUrl = resolveSafeHttpsUrl(unescaped, baseUrl);
      if (safeUrl && !isLikelyDecorativeImageUrl(safeUrl) && !hiResUrls.includes(safeUrl)) {
        hiResUrls.push(safeUrl);
      }
    }

    const largeRegex =
      /"large"\s*:\s*"(https?:\\?\/\\?\/m\.media-amazon\.com\\?\/images\\?\/I\\?\/[^"]+)"/g;
    for (const match of text.matchAll(largeRegex)) {
      if (largeUrls.length >= 12) break;
      const unescaped = match[1].replace(/\\\//g, "/");
      const safeUrl = resolveSafeHttpsUrl(unescaped, baseUrl);
      if (safeUrl && !isLikelyDecorativeImageUrl(safeUrl) && !largeUrls.includes(safeUrl)) {
        largeUrls.push(safeUrl);
      }
    }
  });

  const combined: string[] = [];
  for (const url of [...hiResUrls, ...largeUrls]) {
    if (!combined.includes(url)) combined.push(url);
  }
  return combined;
}

function extractMercadoLivreScriptImages(
  $: cheerio.CheerioAPI,
  baseUrl: string,
): readonly string[] {
  const preferred: string[] = [];
  const fallback: string[] = [];

  const scanText = (text: string) => {
    if (
      !text ||
      text.length > MAX_INLINE_SCRIPT_SCAN_CHARS ||
      !text.includes("http2.mlstatic.com")
    ) {
      return;
    }
    const regex = /https?:\\?\/\\?\/http2\.mlstatic\.com\\?\/D_NQ_NP_[^"'\s\\<>)}]+/gi;
    for (const match of text.matchAll(regex)) {
      if (preferred.length + fallback.length >= 24) break;
      const unescaped = match[0].replace(/\\\//g, "/");
      const safeUrl = resolveSafeHttpsUrl(unescaped, baseUrl);
      if (!safeUrl || isLikelyDecorativeImageUrl(safeUrl)) continue;
      if (/-(?:O|F)\.(?:webp|jpe?g|png)(?:$|\?)/i.test(safeUrl)) {
        if (!preferred.includes(safeUrl)) preferred.push(safeUrl);
      } else if (!fallback.includes(safeUrl)) {
        fallback.push(safeUrl);
      }
    }
  };

  const preloaded = $("#__PRELOADED_STATE__").first().contents().text();
  if (preloaded) scanText(preloaded);

  $("script").each((_, el) => {
    if (preferred.length >= 12) return false;
    if ($(el).attr("id") === "__PRELOADED_STATE__") return;
    scanText($(el).contents().text());
  });

  const combined: string[] = [];
  for (const url of [...preferred, ...fallback]) {
    if (!combined.includes(url)) combined.push(url);
  }
  return combined;
}

interface NextDataProductMetadata {
  readonly name: string;
  readonly brand: string;
  readonly description: string;
  readonly currentPrice: number | null;
  readonly originalPrice: number | null;
  readonly available: boolean | null;
  readonly sellerName: string;
  readonly images: readonly string[];
}

function extractImageUrlsFromNextData(raw: unknown, baseUrl: string, depth = 0): readonly string[] {
  if (!raw || depth > 4) return [];
  const urls: string[] = [];
  const pushUnique = (candidate: string | null) => {
    if (candidate && !isLikelyDecorativeImageUrl(candidate) && !urls.includes(candidate)) {
      urls.push(candidate);
    }
  };

  if (typeof raw === "string") {
    pushUnique(resolveSafeHttpsUrl(raw, baseUrl));
    return urls;
  }

  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (urls.length >= 12) break;
      for (const found of extractImageUrlsFromNextData(item, baseUrl, depth + 1)) {
        pushUnique(found);
      }
    }
    return urls;
  }

  if (isPlainRecord(raw)) {
    // Se o objeto agrupa arrays por resolução (ex.: KaBuM! { gg: [...], g: [...], p: [...] }),
    // prioriza o array de maior resolução para não duplicar a mesma foto em tamanhos menores.
    const arrayResolutionKeys = [
      "gg",
      "large",
      "original",
      "full",
      "zoom",
      "images",
      "photos",
      "gallery",
      "g",
      "urls",
      "items",
    ];
    for (const key of arrayResolutionKeys) {
      const candidate = raw[key];
      if (Array.isArray(candidate) && candidate.length > 0) {
        const extracted = extractImageUrlsFromNextData(candidate, baseUrl, depth + 1);
        if (extracted.length > 0) return extracted;
      }
    }

    // Se o objeto representa uma única imagem em múltiplas resoluções, pega apenas a maior URL.
    const singleUrlKeys = [
      "gg",
      "original",
      "zoom",
      "large",
      "full",
      "hiRes",
      "url",
      "contentUrl",
      "src",
      "g",
      "medium",
      "image",
    ];
    for (const key of singleUrlKeys) {
      const candidate = raw[key];
      if (typeof candidate === "string") {
        const safe = resolveSafeHttpsUrl(candidate, baseUrl);
        if (safe && !isLikelyDecorativeImageUrl(safe)) {
          return [safe];
        }
      }
    }
  }

  return urls;
}

function parseScalarPrice(raw: unknown): number | null {
  if (typeof raw === "number" || typeof raw === "string") {
    return parseBrazilianPriceString(raw);
  }
  return null;
}

function extractNextDataPrices(node: Record<string, unknown>): {
  readonly currentPrice: number | null;
  readonly originalPrice: number | null;
} {
  let currentPrice: number | null = null;
  let originalPrice: number | null = null;

  const directCurrentKeys = [
    "priceWithDiscount",
    "bestPrice",
    "salePrice",
    "spotPrice",
    "currentPrice",
    "finalPrice",
    "price",
  ];
  for (const key of directCurrentKeys) {
    const parsed = parseScalarPrice(node[key]);
    if (parsed !== null && parsed > 0) {
      currentPrice = parsed;
      break;
    }
  }

  const directOriginalKeys = ["oldPrice", "originalPrice", "listPrice", "fullPrice"];
  for (const key of directOriginalKeys) {
    const parsed = parseScalarPrice(node[key]);
    if (parsed !== null && parsed > 0) {
      originalPrice = parsed;
      break;
    }
  }

  // Suporta objeto aninhado `price` / `prices` (padrão Magazine Luiza / VTEX / Next.js)
  const nestedPriceObj = isPlainRecord(node.price)
    ? node.price
    : isPlainRecord(node.prices)
      ? node.prices
      : null;

  if (nestedPriceObj) {
    if (currentPrice === null) {
      for (const key of [
        "priceWithDiscount",
        "bestPrice",
        "paymentMethodPrice",
        "salePrice",
        "spotPrice",
        "currentPrice",
        "price",
      ]) {
        const parsed = parseScalarPrice(nestedPriceObj[key]);
        if (parsed !== null && parsed > 0) {
          currentPrice = parsed;
          break;
        }
      }
    }
    if (originalPrice === null) {
      for (const key of ["fullPrice", "oldPrice", "originalPrice", "listPrice"]) {
        const parsed = parseScalarPrice(nestedPriceObj[key]);
        if (parsed !== null && parsed > 0) {
          originalPrice = parsed;
          break;
        }
      }
    }
  }

  // Nunca inventa ou mantém preço de referência <= preço atual
  if (originalPrice !== null && (currentPrice === null || originalPrice <= currentPrice)) {
    originalPrice = null;
  }

  return { currentPrice, originalPrice };
}

function scoreNextDataProductCandidate(obj: Record<string, unknown>): number {
  const titleRaw = obj.name ?? obj.title ?? obj.friendlyName;
  const title = typeof titleRaw === "string" ? sanitizeExtractedText(titleRaw, 240) : "";
  if (title.length < 4) return 0;

  const hasPrice =
    "price" in obj ||
    "priceWithDiscount" in obj ||
    "oldPrice" in obj ||
    "salePrice" in obj ||
    "bestPrice" in obj ||
    "currentPrice" in obj ||
    "prices" in obj;
  const hasImages =
    "images" in obj || "photos" in obj || "gallery" in obj || "image" in obj || "media" in obj;

  if (!hasPrice && !hasImages) return 0;
  let score = 1;
  if (hasPrice) score += 2;
  if (hasImages) score += 2;
  if ("brand" in obj || "manufacturer" in obj) score += 1;
  if ("description" in obj) score += 1;
  return score;
}

function findNextDataProductObject(parsed: unknown): Record<string, unknown> | null {
  if (!isPlainRecord(parsed)) return null;
  const props = isPlainRecord(parsed.props) ? parsed.props : null;
  const pageProps = props && isPlainRecord(props.pageProps) ? props.pageProps : null;

  const directCandidates: unknown[] = [];
  if (pageProps) {
    directCandidates.push(pageProps.product);
    if (isPlainRecord(pageProps.data)) {
      directCandidates.push(pageProps.data.product, pageProps.data);
    }
    if (isPlainRecord(pageProps.initialState)) {
      const init = pageProps.initialState;
      directCandidates.push(init.product, init.productDetail);
      if (isPlainRecord(init.data)) {
        directCandidates.push(init.data.product, init.data);
      }
      directCandidates.push(init);
    }
    directCandidates.push(pageProps);
  }

  for (const candidate of directCandidates) {
    if (isPlainRecord(candidate) && scoreNextDataProductCandidate(candidate) >= 3) {
      return candidate;
    }
  }

  // Busca em largura rasa (profundidade <= 6, máximo de 400 nós)
  const root: unknown = pageProps ?? parsed;
  const queue: { node: unknown; depth: number }[] = [{ node: root, depth: 0 }];
  let visited = 0;
  let bestNode: Record<string, unknown> | null = null;
  let bestScore = 0;

  while (queue.length > 0 && visited < MAX_NEXT_DATA_NODES) {
    const current = queue.shift()!;
    visited += 1;

    if (isPlainRecord(current.node)) {
      const score = scoreNextDataProductCandidate(current.node);
      if (score > bestScore) {
        bestScore = score;
        bestNode = current.node;
        if (score >= 6) break;
      }

      if (current.depth < MAX_NEXT_DATA_DEPTH) {
        for (const value of Object.values(current.node)) {
          if (value && typeof value === "object") {
            queue.push({ node: value, depth: current.depth + 1 });
          }
        }
      }
    } else if (Array.isArray(current.node) && current.depth < MAX_NEXT_DATA_DEPTH) {
      for (const item of current.node.slice(0, 12)) {
        if (item && typeof item === "object") {
          queue.push({ node: item, depth: current.depth + 1 });
        }
      }
    }
  }

  return bestScore >= 3 ? bestNode : null;
}

function extractNextDataProductMetadata(
  rawJson: string,
  baseUrl: string,
): NextDataProductMetadata | null {
  const trimmed = rawJson.trim();
  if (!trimmed || trimmed.length > MAX_NEXT_DATA_BYTES) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return null;
  }

  const productObj = findNextDataProductObject(parsed);
  if (!productObj) return null;

  const rawName = productObj.name ?? productObj.title ?? productObj.friendlyName;
  const name = rawName ? normalizeStoreTitleSuffix(sanitizeExtractedText(rawName, 240)) : "";
  const brand = extractBrandName(productObj.brand ?? productObj.manufacturer);
  const description = sanitizeExtractedText(
    productObj.description ?? productObj.shortDescription ?? productObj.metaDescription,
    2000,
  );
  const { currentPrice, originalPrice } = extractNextDataPrices(productObj);
  const available = parseAvailabilitySignal(
    productObj.available ?? productObj.inStock ?? productObj.availability,
  );
  const sellerName = extractSellerName(productObj.seller ?? productObj.sellerName);

  const images: string[] = [];
  for (const key of ["images", "photos", "gallery", "image", "media"]) {
    if (!(key in productObj)) continue;
    for (const url of extractImageUrlsFromNextData(productObj[key], baseUrl)) {
      if (!images.includes(url)) images.push(url);
    }
  }

  if (!name && currentPrice === null && images.length === 0 && !brand && !description) {
    return null;
  }

  return {
    name,
    brand,
    description,
    currentPrice,
    originalPrice,
    available,
    sellerName,
    images,
  };
}

/**
 * Extrai metadados estruturados de uma página HTML com rastreamento de proveniência
 * e detecção explícita de divergências entre camadas.
 */
export function extractStructuredMetadataFromHtml(
  html: string,
  pageUrl: string,
  storeId: string | null,
): HtmlExtractionResult {
  const $ = cheerio.load(html);
  const extractedAt = new Date().toISOString();
  const host = detectDomainHost(pageUrl);

  const payload: Partial<OfferDraftPayload> = {};
  const fieldProvenance: Record<string, FieldProvenanceEntry> = {};
  const steps: string[] = [];

  const titleCandidates: CandidateRecord<string>[] = [];
  const currentPriceCandidates: CandidateRecord<number>[] = [];
  const originalPriceCandidates: CandidateRecord<number>[] = [];
  const availabilityCandidates: CandidateRecord<boolean>[] = [];
  const imageCandidateEntries: CandidateRecord<string>[] = [];

  let jsonLdFound = false;
  let ogFound = false;
  let microdataFound = false;
  let adapterApplied: string | null = null;
  let canonicalUrl: string | null = null;
  let siteName: string | null = null;
  let currency: string | null = null;
  let highPrice: number | null = null;
  let gtinOrSku: string | null = null;
  const jsonLdTypes = new Set<string>();

  const setField = <K extends keyof OfferDraftPayload>(
    key: K,
    value: OfferDraftPayload[K],
    source: FieldProvenanceSource,
    method: string,
  ) => {
    if (value === undefined || value === null) return;
    if (typeof value === "string" && !value.trim()) return;
    if (Array.isArray(value) && value.length === 0) return;

    const existingProv = fieldProvenance[key as string];
    if (existingProv && SOURCE_PRIORITY[existingProv.source] > SOURCE_PRIORITY[source]) {
      return;
    }

    payload[key] = value;
    const rawValue =
      typeof value === "string" || typeof value === "number" || typeof value === "boolean"
        ? value
        : Array.isArray(value)
          ? value.join(", ").slice(0, 240)
          : null;

    fieldProvenance[key as string] = {
      source,
      method,
      sourceUrl: pageUrl,
      extractedAt,
      rawValue,
      humanLocked: false,
      accepted: true,
    };
  };

  const addImageCandidate = (
    url: string | null,
    source: FieldProvenanceSource,
    method: string,
  ): boolean => {
    if (!url || isLikelyDecorativeImageUrl(url)) return false;
    const existingIdx = imageCandidateEntries.findIndex((entry) => entry.value === url);
    if (existingIdx !== -1) {
      const existing = imageCandidateEntries[existingIdx];
      if (SOURCE_PRIORITY[source] > SOURCE_PRIORITY[existing.source]) {
        imageCandidateEntries.splice(existingIdx, 1);
        imageCandidateEntries.push({ value: url, source, method });
        return true;
      }
      return false;
    }
    imageCandidateEntries.push({ value: url, source, method });
    return true;
  };

  // =========================================================================
  // CAMADA A: JSON-LD (script[type="application/ld+json"])
  // =========================================================================
  const jsonLdScripts = $('script[type="application/ld+json"]');
  const relevantTypes = new Set([
    "product",
    "productgroup",
    "offer",
    "aggregateoffer",
    "course",
    "softwareapplication",
  ]);

  jsonLdScripts.each((_, el) => {
    const rawJson = $(el).contents().text().trim();
    if (!rawJson) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      return;
    }

    const nodes = flattenJsonLdNodes(parsed);
    for (const node of nodes) {
      const types = extractTypesList(node);
      for (const t of types) jsonLdTypes.add(t);

      const isRelevant = types.some((t) => relevantTypes.has(t));
      if (!isRelevant) continue;

      jsonLdFound = true;
      const primaryType = types.find((t) => relevantTypes.has(t)) ?? "Product";

      const name = sanitizeExtractedText(node.name, 240);
      if (name && primaryType !== "offer" && primaryType !== "aggregateoffer") {
        const cleanName = normalizeStoreTitleSuffix(name);
        titleCandidates.push({
          value: cleanName,
          source: "extracted_jsonld",
          method: `jsonld:${primaryType}.name`,
          evidence: name,
        });
        setField("name", cleanName, "extracted_jsonld", `jsonld:${primaryType}.name`);
      }

      const description = sanitizeExtractedText(node.description, 2000);
      if (description) {
        setField(
          "description",
          description,
          "extracted_jsonld",
          `jsonld:${primaryType}.description`,
        );
      }

      const brand = extractBrandName(node.brand ?? node.manufacturer ?? node.provider);
      if (brand) {
        setField("brand", brand, "extracted_jsonld", `jsonld:${primaryType}.brand`);
      }

      const skuOrGtin = sanitizeExtractedText(
        node.gtin13 ??
          node.gtin14 ??
          node.gtin12 ??
          node.gtin8 ??
          node.gtin ??
          node.sku ??
          node.mpn,
        120,
      );
      if (skuOrGtin && !gtinOrSku) {
        gtinOrSku = skuOrGtin;
      }

      const images = extractImageUrlsFromJsonLd(node.image, pageUrl);
      for (const imgUrl of images) {
        addImageCandidate(imgUrl, "extracted_jsonld", `jsonld:${primaryType}.image`);
      }

      const nodeUrl = resolveSafeHttpsUrl(node.url, pageUrl);
      if (nodeUrl && !canonicalUrl) {
        canonicalUrl = nodeUrl;
      }

      // Oferta embutida ou o próprio nó Offer/AggregateOffer
      const offerSource =
        primaryType === "offer" || primaryType === "aggregateoffer" ? node : node.offers;

      const parsedOffer = parseOfferCollection(offerSource, pageUrl);
      if (parsedOffer) {
        if (parsedOffer.currency && !currency) currency = parsedOffer.currency;
        if (parsedOffer.highPrice !== null && highPrice === null) highPrice = parsedOffer.highPrice;

        if (parsedOffer.currentPrice !== null) {
          // Só assume valor BRL quando moeda é BRL ou ausente (evita confundir USD com R$)
          if (parsedOffer.currency === null || parsedOffer.currency === "BRL") {
            currentPriceCandidates.push({
              value: parsedOffer.currentPrice,
              source: "extracted_jsonld",
              method: parsedOffer.method,
              evidence: `${parsedOffer.currency ?? "BRL"} ${parsedOffer.currentPrice}`,
            });
            setField(
              "currentPrice",
              parsedOffer.currentPrice,
              "extracted_jsonld",
              parsedOffer.method,
            );
          }
        }

        if (parsedOffer.originalPrice !== null) {
          if (parsedOffer.currency === null || parsedOffer.currency === "BRL") {
            originalPriceCandidates.push({
              value: parsedOffer.originalPrice,
              source: "extracted_jsonld",
              method: `${parsedOffer.method}.priceSpecification`,
            });
            setField(
              "originalPrice",
              parsedOffer.originalPrice,
              "extracted_jsonld",
              `${parsedOffer.method}.priceSpecification`,
            );
          }
        }

        if (parsedOffer.available !== null) {
          availabilityCandidates.push({
            value: parsedOffer.available,
            source: "extracted_jsonld",
            method: `${parsedOffer.method}.availability`,
            evidence: parsedOffer.available ? "InStock" : "OutOfStock",
          });
          setField(
            "available",
            parsedOffer.available,
            "extracted_jsonld",
            `${parsedOffer.method}.availability`,
          );
        }

        if (parsedOffer.seller) {
          setField(
            "sellerName",
            parsedOffer.seller,
            "extracted_jsonld",
            `${parsedOffer.method}.seller`,
          );
        }

        if (parsedOffer.url && !canonicalUrl) {
          canonicalUrl = parsedOffer.url;
        }
      }
    }
  });

  if (jsonLdFound) {
    steps.push("Metadados JSON-LD estruturados lidos da página.");
  }

  // =========================================================================
  // CAMADA B: OPEN GRAPH, TWITTER META TAGS E LINK CANONICAL
  // =========================================================================
  const getMeta = (selector: string): string => $(selector).first().attr("content")?.trim() ?? "";

  const canonicalHref = $('link[rel="canonical"]').first().attr("href")?.trim();
  const safeCanonical = resolveSafeHttpsUrl(canonicalHref, pageUrl);
  if (safeCanonical) {
    canonicalUrl = safeCanonical;
    setField("canonicalUrl", safeCanonical, "extracted_og", 'link[rel="canonical"]');
  }

  const ogSiteName = sanitizeExtractedText(getMeta('meta[property="og:site_name"]'), 120);
  if (ogSiteName) siteName = ogSiteName;

  const ogTitle = sanitizeExtractedText(
    getMeta('meta[property="og:title"]') || getMeta('meta[name="twitter:title"]'),
    240,
  );
  if (ogTitle) {
    ogFound = true;
    const cleanOgTitle = normalizeStoreTitleSuffix(ogTitle);
    titleCandidates.push({
      value: cleanOgTitle,
      source: "extracted_og",
      method: "meta:og:title",
      evidence: ogTitle,
    });
    setField("name", cleanOgTitle, "extracted_og", "meta:og:title");
  }

  const ogDescription = sanitizeExtractedText(
    getMeta('meta[property="og:description"]') ||
      getMeta('meta[name="twitter:description"]') ||
      getMeta('meta[name="description"]'),
    2000,
  );
  if (ogDescription) {
    ogFound = true;
    setField("description", ogDescription, "extracted_og", "meta:og:description");
  }

  const ogImageMetaSelectors: readonly { selector: string; attr: string; method: string }[] = [
    {
      selector: 'meta[property="og:image:secure_url"]',
      attr: "content",
      method: "meta:og:image:secure_url",
    },
    { selector: 'meta[property="og:image:url"]', attr: "content", method: "meta:og:image:url" },
    { selector: 'meta[property="og:image"]', attr: "content", method: "meta:og:image" },
    { selector: 'meta[name="twitter:image"]', attr: "content", method: "meta:twitter:image" },
    {
      selector: 'meta[name="twitter:image:src"]',
      attr: "content",
      method: "meta:twitter:image:src",
    },
    { selector: 'link[rel="image_src"]', attr: "href", method: "link:image_src" },
  ];

  for (const { selector, attr, method } of ogImageMetaSelectors) {
    $(selector).each((_, el) => {
      const rawImg = $(el).attr(attr)?.trim();
      const safeImg = resolveSafeHttpsUrl(rawImg, pageUrl);
      if (safeImg) {
        if (selector.startsWith("meta[")) ogFound = true;
        addImageCandidate(safeImg, "extracted_og", method);
      }
    });
  }

  $('link[rel="preload"][as="image"]').each((_, el) => {
    const imgSrcset = $(el).attr("imagesrcset")?.trim();
    const fromSrcset = imgSrcset ? extractBestUrlFromSrcset(imgSrcset, pageUrl) : null;
    const fromHref = resolveSafeHttpsUrl($(el).attr("href"), pageUrl);
    const safeImg = fromSrcset ?? fromHref;
    if (safeImg) {
      addImageCandidate(safeImg, "extracted_og", "link:preload:image");
    }
  });

  const ogCurrency = (
    getMeta('meta[property="product:price:currency"]') ||
    getMeta('meta[property="og:price:currency"]')
  ).toUpperCase();
  if (ogCurrency && !currency) currency = ogCurrency;

  const ogPriceRaw =
    getMeta('meta[property="product:price:amount"]') ||
    getMeta('meta[property="og:price:amount"]') ||
    (/pre[çc]o|price/i.test(getMeta('meta[name="twitter:label1"]'))
      ? getMeta('meta[name="twitter:data1"]')
      : "");
  const ogPrice = parseBrazilianPriceString(ogPriceRaw);
  if (ogPrice !== null && (!ogCurrency || ogCurrency === "BRL")) {
    ogFound = true;
    currentPriceCandidates.push({
      value: ogPrice,
      source: "extracted_og",
      method: "meta:product:price:amount",
      evidence: ogPriceRaw,
    });
    setField("currentPrice", ogPrice, "extracted_og", "meta:product:price:amount");
  }

  const ogOriginalPriceRaw =
    getMeta('meta[property="product:original_price:amount"]') ||
    getMeta('meta[property="product:standard_price:amount"]');
  const ogOriginalPrice = parseBrazilianPriceString(ogOriginalPriceRaw);
  if (ogOriginalPrice !== null && (!ogCurrency || ogCurrency === "BRL")) {
    originalPriceCandidates.push({
      value: ogOriginalPrice,
      source: "extracted_og",
      method: "meta:product:original_price:amount",
      evidence: ogOriginalPriceRaw,
    });
    setField(
      "originalPrice",
      ogOriginalPrice,
      "extracted_og",
      "meta:product:original_price:amount",
    );
  }

  const ogAvailability = parseAvailabilitySignal(
    getMeta('meta[property="product:availability"]') || getMeta('meta[property="og:availability"]'),
  );
  if (ogAvailability !== null) {
    ogFound = true;
    availabilityCandidates.push({
      value: ogAvailability,
      source: "extracted_og",
      method: "meta:product:availability",
    });
    setField("available", ogAvailability, "extracted_og", "meta:product:availability");
  }

  const ogBrand = sanitizeExtractedText(getMeta('meta[property="product:brand"]'), 120);
  if (ogBrand) {
    setField("brand", ogBrand, "extracted_og", "meta:product:brand");
  }

  if (ogFound) {
    steps.push("Meta tags Open Graph / Twitter lidas.");
  }

  // =========================================================================
  // CAMADA C: MICRODATA ([itemscope] [itemprop=...]) E HTML SEMÂNTICO
  // =========================================================================
  const microScope = $('[itemscope][itemtype*="Product"], [itemscope]').first();
  if (microScope.length > 0) {
    const microName = sanitizeExtractedText(
      microScope.find('[itemprop="name"]').first().attr("content") ||
        microScope.find('[itemprop="name"]').first().text(),
      240,
    );
    if (microName) {
      microdataFound = true;
      const cleanMicroName = normalizeStoreTitleSuffix(microName);
      titleCandidates.push({
        value: cleanMicroName,
        source: "extracted_html",
        method: 'microdata:[itemprop="name"]',
      });
      setField("name", cleanMicroName, "extracted_html", 'microdata:[itemprop="name"]');
    }

    const microPriceEl = microScope.find('[itemprop="price"]').first();
    const microPriceRaw = microPriceEl.attr("content") || microPriceEl.text();
    const microPrice = parseBrazilianPriceString(microPriceRaw);
    if (microPrice !== null) {
      microdataFound = true;
      currentPriceCandidates.push({
        value: microPrice,
        source: "extracted_html",
        method: 'microdata:[itemprop="price"]',
        evidence: sanitizeExtractedText(microPriceRaw, 60),
      });
      setField("currentPrice", microPrice, "extracted_html", 'microdata:[itemprop="price"]');
    }

    const microBrand = sanitizeExtractedText(
      microScope.find('[itemprop="brand"]').first().attr("content") ||
        microScope.find('[itemprop="brand"]').first().text(),
      120,
    );
    if (microBrand) {
      microdataFound = true;
      setField("brand", microBrand, "extracted_html", 'microdata:[itemprop="brand"]');
    }

    const microDesc = sanitizeExtractedText(
      microScope.find('[itemprop="description"]').first().attr("content") ||
        microScope.find('[itemprop="description"]').first().text(),
      2000,
    );
    if (microDesc) {
      microdataFound = true;
      setField("description", microDesc, "extracted_html", 'microdata:[itemprop="description"]');
    }

    const microImgEl = microScope.find('[itemprop="image"]').first();
    const microImg = resolveSafeHttpsUrl(
      microImgEl.attr("content") || microImgEl.attr("src") || microImgEl.attr("href"),
      pageUrl,
    );
    if (microImg) {
      microdataFound = true;
      addImageCandidate(microImg, "extracted_html", 'microdata:[itemprop="image"]');
    }

    const microAvailEl = microScope.find('[itemprop="availability"]').first();
    const microAvail = parseAvailabilitySignal(
      microAvailEl.attr("href") || microAvailEl.attr("content") || microAvailEl.text(),
    );
    if (microAvail !== null) {
      microdataFound = true;
      availabilityCandidates.push({
        value: microAvail,
        source: "extracted_html",
        method: 'microdata:[itemprop="availability"]',
      });
      setField("available", microAvail, "extracted_html", 'microdata:[itemprop="availability"]');
    }

    const microSku = sanitizeExtractedText(
      microScope.find('[itemprop="sku"]').first().attr("content") ||
        microScope.find('[itemprop="sku"]').first().text(),
      120,
    );
    if (microSku && !gtinOrSku) gtinOrSku = microSku;
  }

  // Fallback semântico: <h1> e <title>
  const h1Text = sanitizeExtractedText($("h1").first().text(), 240);
  if (h1Text && h1Text.length >= 4 && !isGenericStoreTitle(h1Text)) {
    const cleanH1 = normalizeStoreTitleSuffix(h1Text);
    if (!titleCandidates.some((c) => c.value.toLowerCase() === cleanH1.toLowerCase())) {
      titleCandidates.push({
        value: cleanH1,
        source: "extracted_html",
        method: "html:h1",
      });
    }
    setField("name", cleanH1, "extracted_html", "html:h1");
  }

  const pageTitle = sanitizeExtractedText($("title").first().text(), 240);
  if (pageTitle && !payload.name && !isGenericStoreTitle(pageTitle)) {
    const cleanTitle = normalizeStoreTitleSuffix(pageTitle);
    if (cleanTitle.length >= 4) {
      setField("name", cleanTitle, "extracted_html", "html:title");
    }
  }

  // Fallback de imagens principais no HTML (<picture><source> e <img>)
  let htmlFallbackImageCount = 0;

  $("picture source[srcset], picture source[data-srcset]").each((_, el) => {
    if (htmlFallbackImageCount >= 8) return false;
    const mimeType = ($(el).attr("type") ?? "").toLowerCase();
    if (mimeType.includes("svg")) return;
    const rawSrcset = $(el).attr("data-srcset") || $(el).attr("srcset") || "";
    const bestUrl = extractBestUrlFromSrcset(rawSrcset, pageUrl);
    if (!bestUrl) return;
    if (addImageCandidate(bestUrl, "extracted_html", "html:picture-source")) {
      htmlFallbackImageCount += 1;
    }
  });

  $("img").each((_, el) => {
    if (htmlFallbackImageCount >= 8) return false;
    const widthAttr = Number($(el).attr("width") ?? 0);
    const heightAttr = Number($(el).attr("height") ?? 0);
    if ((widthAttr > 0 && widthAttr < 120) || (heightAttr > 0 && heightAttr < 120)) return;

    const $el = $(el);
    const directCandidates = [
      $el.attr("data-old-hires"),
      $el.attr("data-zoom"),
      $el.attr("data-original"),
      $el.attr("data-lazy"),
      $el.attr("data-src"),
    ];

    let safeUrl: string | null = null;
    for (const candidate of directCandidates) {
      const resolved = resolveSafeHttpsUrl(candidate, pageUrl);
      if (resolved && !isLikelyDecorativeImageUrl(resolved)) {
        safeUrl = resolved;
        break;
      }
    }

    if (!safeUrl) {
      const dataSrcset = $el.attr("data-srcset") || "";
      safeUrl = dataSrcset ? extractBestUrlFromSrcset(dataSrcset, pageUrl) : null;
    }

    if (!safeUrl) {
      const srcset = $el.attr("srcset") || "";
      safeUrl = srcset ? extractBestUrlFromSrcset(srcset, pageUrl) : null;
    }

    if (!safeUrl) {
      const resolved = resolveSafeHttpsUrl($el.attr("src"), pageUrl);
      if (resolved && !isLikelyDecorativeImageUrl(resolved)) {
        safeUrl = resolved;
      }
    }

    if (!safeUrl) return;
    if (addImageCandidate(safeUrl, "extracted_html", "html:img")) {
      htmlFallbackImageCount += 1;
    }
  });

  // Fallback de preço em seletores semânticos genéricos (se ainda não encontrado)
  if (currentPriceCandidates.length === 0) {
    const genericPriceSelectors = [
      '[data-testid*="price"]',
      "[data-price]",
      ".product-price",
      ".sale-price",
      ".price-current",
      ".price",
    ];
    for (const selector of genericPriceSelectors) {
      const el = $(selector).first();
      if (el.length === 0) continue;
      const raw = el.attr("data-price") || el.text();
      const match = raw.match(/R\$\s*([\d.,]+)/i) ?? [raw, raw];
      const parsed = parseBrazilianPriceString(match[1]);
      if (parsed !== null && parsed > 0) {
        currentPriceCandidates.push({
          value: parsed,
          source: "extracted_html",
          method: `html:${selector}`,
          evidence: sanitizeExtractedText(raw, 60),
        });
        setField("currentPrice", parsed, "extracted_html", `html:${selector}`);
        break;
      }
    }
  }

  if (microdataFound) {
    steps.push("Microdata semântica da página analisada.");
  }

  // =========================================================================
  // CAMADA D: ADAPTADORES LEVES DE DOMÍNIO (Amazon BR, Mercado Livre, Next.js, Digital)
  // =========================================================================
  const isAmazon =
    storeId === "str_amazon" ||
    storeId === "amazon" ||
    hostMatches(host, "amazon.com.br") ||
    hostMatches(host, "amazon.com");

  if (isAmazon) {
    adapterApplied = "amazon_br";
    const asinInput =
      $('input[name="ASIN"]').first().attr("value") ||
      $("[data-asin]").first().attr("data-asin") ||
      "";
    const asinClean = asinInput.trim().toUpperCase();
    if (/^[A-Z0-9]{10}$/.test(asinClean)) {
      setField("externalId", `ASIN:${asinClean}`, "extracted_adapter", "adapter:amazon.asin");
      if (!canonicalUrl) {
        canonicalUrl = `https://www.amazon.com.br/dp/${asinClean}`;
        setField("canonicalUrl", canonicalUrl, "extracted_adapter", "adapter:amazon.canonical");
      }
    }

    const amzTitle = sanitizeExtractedText($("#productTitle").first().text(), 240);
    if (amzTitle) {
      titleCandidates.push({
        value: amzTitle,
        source: "extracted_adapter",
        method: "adapter:amazon.#productTitle",
      });
      setField("name", amzTitle, "extracted_adapter", "adapter:amazon.#productTitle");
    }

    let amzPriceRaw = "";
    let amzPrice: number | null = null;

    const priceToPayEls = $(
      "#corePriceDisplay_desktop_feature_div .priceToPay, #apex_desktop .priceToPay, .a-price.priceToPay",
    );
    priceToPayEls.each((_, el) => {
      const $el = $(el);
      const offscreenText = $el.find(".a-offscreen").first().text();
      const parsedOffscreen = parseBrazilianPriceString(offscreenText);
      if (parsedOffscreen !== null && parsedOffscreen > 0) {
        amzPriceRaw = offscreenText;
        amzPrice = parsedOffscreen;
        return false;
      }
      const wholeRaw = $el.find(".a-price-whole").first().text().trim().replace(/[,.]$/, "");
      const fractionRaw =
        $el.find(".a-price-fraction").first().text().trim().replace(/\D/g, "") || "00";
      if (wholeRaw) {
        const combined = `${wholeRaw},${fractionRaw.slice(0, 2).padEnd(2, "0")}`;
        const parsedCombined = parseBrazilianPriceString(combined);
        if (parsedCombined !== null && parsedCombined > 0) {
          amzPriceRaw = combined;
          amzPrice = parsedCombined;
          return false;
        }
      }
    });

    if (amzPrice === null) {
      const fallbackSelectors = [
        "#corePriceDisplay_desktop_feature_div .a-price:not(.a-text-price) .a-offscreen",
        "#corePrice_feature_div .a-offscreen",
        "#desktop_buybox .a-price .a-offscreen",
        "#buybox .a-price .a-offscreen",
        ".apexPriceToPay .a-offscreen",
        "#price_inside_buybox",
        "#priceblock_ourprice",
      ];
      for (const selector of fallbackSelectors) {
        const candidateRaw = $(selector).first().text();
        const candidatePrice = parseBrazilianPriceString(candidateRaw);
        if (candidatePrice !== null && candidatePrice > 0) {
          amzPriceRaw = candidateRaw;
          amzPrice = candidatePrice;
          break;
        }
      }
    }

    if (amzPrice === null) {
      const twisterRaw = $("#twister-plus-price-data-price").first().attr("value") ?? "";
      const twisterPrice = parseBrazilianPriceString(twisterRaw);
      if (twisterPrice !== null && twisterPrice > 0) {
        amzPriceRaw = twisterRaw;
        amzPrice = twisterPrice;
      }
    }

    if (amzPrice !== null && amzPrice > 0) {
      currentPriceCandidates.push({
        value: amzPrice,
        source: "extracted_adapter",
        method: "adapter:amazon.buyboxPrice",
        evidence: sanitizeExtractedText(amzPriceRaw, 60),
      });
      setField("currentPrice", amzPrice, "extracted_adapter", "adapter:amazon.buyboxPrice");
    }

    const amzBasisPriceRaw = $(
      '#corePriceDisplay_desktop_feature_div .basisPrice .a-offscreen, #corePriceDisplay_desktop_feature_div .a-text-price[data-a-strike="true"] .a-offscreen, #corePrice_feature_div .basisPrice .a-offscreen, #apex_desktop .basisPrice .a-offscreen, body > .basisPrice .a-offscreen, #listPrice',
    )
      .first()
      .text();
    const amzBasisPrice = parseBrazilianPriceString(amzBasisPriceRaw);
    if (amzBasisPrice !== null && amzBasisPrice > 0) {
      originalPriceCandidates.push({
        value: amzBasisPrice,
        source: "extracted_adapter",
        method: "adapter:amazon.basisPrice",
        evidence: sanitizeExtractedText(amzBasisPriceRaw, 60),
      });
      setField("originalPrice", amzBasisPrice, "extracted_adapter", "adapter:amazon.basisPrice");
    }

    const landingImageEl = $("#landingImage").first();
    const amzOldHiRes = resolveSafeHttpsUrl(landingImageEl.attr("data-old-hires"), pageUrl);
    if (amzOldHiRes) {
      addImageCandidate(amzOldHiRes, "extracted_adapter", "adapter:amazon.#landingImage");
    }

    const amzDynamicImages = extractAmazonDynamicImages(
      landingImageEl.attr("data-a-dynamic-image"),
      pageUrl,
    );
    for (const dynImg of amzDynamicImages) {
      addImageCandidate(dynImg, "extracted_adapter", "adapter:amazon.dynamicImage");
    }

    const amzScriptImages = extractAmazonScriptImages($, pageUrl);
    for (const scriptImg of amzScriptImages) {
      addImageCandidate(scriptImg, "extracted_adapter", "adapter:amazon.scriptGallery");
    }

    const amzFallbackImg = resolveSafeHttpsUrl(landingImageEl.attr("src"), pageUrl);
    if (amzFallbackImg) {
      addImageCandidate(amzFallbackImg, "extracted_adapter", "adapter:amazon.#landingImage");
    }

    const amzHighlights: string[] = [];
    $("#feature-bullets li").each((_, el) => {
      if (amzHighlights.length >= 6) return false;
      const cls = ($(el).attr("class") ?? "").toLowerCase();
      if (cls.includes("aok-hidden") || cls.includes("a-hidden")) return;
      const text = sanitizeExtractedText($(el).text(), 220);
      if (
        text.length < 6 ||
        /^(?:ver mais detalhes|certifique-se de que|clique para)/i.test(text)
      ) {
        return;
      }
      if (!amzHighlights.some((item) => item.toLowerCase() === text.toLowerCase())) {
        amzHighlights.push(text);
      }
    });
    if (amzHighlights.length > 0) {
      setField("highlights", amzHighlights, "extracted_adapter", "adapter:amazon.#feature-bullets");
    }

    const amzSeller = sanitizeExtractedText(
      $("#sellerProfileTriggerId").first().text() || $("#merchant-info").first().text(),
      140,
    );
    if (amzSeller) {
      setField("sellerName", amzSeller, "extracted_adapter", "adapter:amazon.seller");
    }

    const amzDeliveryText = sanitizeExtractedText(
      $("#mir-layout-DELIVERY_BLOCK, #deliveryBlockMessage").text(),
      240,
    );
    if (/frete\s+gr[aá]tis|entrega\s+gr[aá]tis/i.test(amzDeliveryText)) {
      setField("freeShipping", true, "extracted_adapter", "adapter:amazon.delivery");
      setField(
        "shippingInfo",
        "Frete grátis elegível (conferir CEP/Prime)",
        "extracted_adapter",
        "adapter:amazon.delivery",
      );
    }

    steps.push("Adaptador leve Amazon BR aplicado.");
  }

  const isMercadoLivre =
    storeId === "str_mercado_livre" ||
    storeId === "mercadolivre" ||
    hostMatches(host, "mercadolivre.com.br") ||
    hostMatches(host, "mercadolibre.com");

  if (isMercadoLivre) {
    adapterApplied = "mercadolivre_br";
    const mlTitle = sanitizeExtractedText($(".ui-pdp-title").first().text(), 240);
    if (mlTitle) {
      titleCandidates.push({
        value: mlTitle,
        source: "extracted_adapter",
        method: "adapter:mercadolivre.title",
      });
      setField("name", mlTitle, "extracted_adapter", "adapter:mercadolivre.title");
    }

    const mlFraction = $(".ui-pdp-price__second-line .andes-money-amount__fraction")
      .first()
      .text()
      .trim();
    const mlCents = $(".ui-pdp-price__second-line .andes-money-amount__cents")
      .first()
      .text()
      .trim();
    if (mlFraction) {
      const mlRaw = mlCents ? `${mlFraction},${mlCents}` : mlFraction;
      const mlPrice = parseBrazilianPriceString(mlRaw);
      if (mlPrice !== null && mlPrice > 0) {
        currentPriceCandidates.push({
          value: mlPrice,
          source: "extracted_adapter",
          method: "adapter:mercadolivre.price",
          evidence: `R$ ${mlRaw}`,
        });
        setField("currentPrice", mlPrice, "extracted_adapter", "adapter:mercadolivre.price");
      }
    }

    const mlOrigFraction = $("s.andes-money-amount .andes-money-amount__fraction")
      .first()
      .text()
      .trim();
    const mlOrigCents = $("s.andes-money-amount .andes-money-amount__cents").first().text().trim();
    if (mlOrigFraction) {
      const mlOrigRaw = mlOrigCents ? `${mlOrigFraction},${mlOrigCents}` : mlOrigFraction;
      const mlOrigPrice = parseBrazilianPriceString(mlOrigRaw);
      if (mlOrigPrice !== null && mlOrigPrice > 0) {
        originalPriceCandidates.push({
          value: mlOrigPrice,
          source: "extracted_adapter",
          method: "adapter:mercadolivre.originalPrice",
          evidence: `R$ ${mlOrigRaw}`,
        });
        setField(
          "originalPrice",
          mlOrigPrice,
          "extracted_adapter",
          "adapter:mercadolivre.originalPrice",
        );
      }
    }

    const mlInstallments = sanitizeExtractedText(
      $(".ui-pdp-payment--md, .ui-pdp-price__subtitles").first().text(),
      200,
    );
    if (/\d{1,2}x/i.test(mlInstallments)) {
      setField(
        "installmentsInfo",
        mlInstallments,
        "extracted_adapter",
        "adapter:mercadolivre.installments",
      );
    }

    const mlShippingText = sanitizeExtractedText(
      $(".ui-pdp-color--GREEN, .ui-pdp-media__title").text(),
      240,
    );
    if (/frete\s+gr[aá]tis|chegar[aá]\s+gr[aá]tis/i.test(mlShippingText)) {
      setField("freeShipping", true, "extracted_adapter", "adapter:mercadolivre.shipping");
      setField(
        "shippingInfo",
        "Frete grátis (confirmar CEP no anúncio)",
        "extracted_adapter",
        "adapter:mercadolivre.shipping",
      );
    }

    $(".ui-pdp-gallery__figure img[data-zoom], .ui-pdp-image[data-zoom]").each((_, el) => {
      const zoomUrl = resolveSafeHttpsUrl($(el).attr("data-zoom"), pageUrl);
      if (zoomUrl) {
        addImageCandidate(zoomUrl, "extracted_adapter", "adapter:mercadolivre.galleryZoom");
      }
    });

    $(".ui-pdp-gallery__figure img[src], .ui-pdp-gallery__figure img[data-src]").each((_, el) => {
      const srcUrl = resolveSafeHttpsUrl(
        $(el).attr("data-zoom") || $(el).attr("data-src") || $(el).attr("src"),
        pageUrl,
      );
      if (srcUrl) {
        addImageCandidate(srcUrl, "extracted_adapter", "adapter:mercadolivre.gallery");
      }
    });

    const mlScriptImages = extractMercadoLivreScriptImages($, pageUrl);
    for (const scriptImg of mlScriptImages) {
      addImageCandidate(scriptImg, "extracted_adapter", "adapter:mercadolivre.preloadedGallery");
    }

    const mlHighlights: string[] = [];
    $(".ui-pdp-features__item, .ui-vpp-highlighted-specs__features-list li").each((_, el) => {
      if (mlHighlights.length >= 6) return false;
      const text = sanitizeExtractedText($(el).text(), 220);
      if (text.length < 4) return;
      if (!mlHighlights.some((item) => item.toLowerCase() === text.toLowerCase())) {
        mlHighlights.push(text);
      }
    });
    if (mlHighlights.length > 0) {
      setField("highlights", mlHighlights, "extracted_adapter", "adapter:mercadolivre.features");
    }

    const mlSeller = sanitizeExtractedText(
      $(".ui-pdp-seller__header__title, .ui-pdp-seller__link-trigger").first().text(),
      140,
    );
    if (mlSeller) {
      setField("sellerName", mlSeller, "extracted_adapter", "adapter:mercadolivre.seller");
    }

    const mlAppUrl = $('meta[name="twitter:app:url:iphone"]').first().attr("content") ?? "";
    const mlbMatch = `${pageUrl} ${mlAppUrl}`.match(/(MLB-?\d{6,14})/i);
    if (mlbMatch?.[1]) {
      setField(
        "externalId",
        mlbMatch[1].toUpperCase().replace("-", ""),
        "extracted_adapter",
        "adapter:mercadolivre.mlb",
      );
    }

    steps.push("Adaptador leve Mercado Livre aplicado.");
  }

  // Adaptador Next.js / SPA (__NEXT_DATA__, usado por KaBuM!, Magalu, etc.)
  const nextDataRaw = $('script#__NEXT_DATA__[type="application/json"]').first().contents().text();
  if (nextDataRaw) {
    const nextData = extractNextDataProductMetadata(nextDataRaw, pageUrl);
    if (nextData) {
      if (!adapterApplied) adapterApplied = "next_data";

      if (nextData.name) {
        titleCandidates.push({
          value: nextData.name,
          source: "extracted_adapter",
          method: "adapter:next_data.name",
        });
        setField("name", nextData.name, "extracted_adapter", "adapter:next_data.name");
      }

      if (nextData.brand) {
        setField("brand", nextData.brand, "extracted_adapter", "adapter:next_data.brand");
      }

      if (nextData.description) {
        setField(
          "description",
          nextData.description,
          "extracted_adapter",
          "adapter:next_data.description",
        );
      }

      if (nextData.currentPrice !== null) {
        currentPriceCandidates.push({
          value: nextData.currentPrice,
          source: "extracted_adapter",
          method: "adapter:next_data.price",
          evidence: `BRL ${nextData.currentPrice}`,
        });
        setField(
          "currentPrice",
          nextData.currentPrice,
          "extracted_adapter",
          "adapter:next_data.price",
        );
      }

      if (nextData.originalPrice !== null) {
        originalPriceCandidates.push({
          value: nextData.originalPrice,
          source: "extracted_adapter",
          method: "adapter:next_data.oldPrice",
          evidence: `BRL ${nextData.originalPrice}`,
        });
        setField(
          "originalPrice",
          nextData.originalPrice,
          "extracted_adapter",
          "adapter:next_data.oldPrice",
        );
      }

      if (nextData.available !== null) {
        availabilityCandidates.push({
          value: nextData.available,
          source: "extracted_adapter",
          method: "adapter:next_data.availability",
        });
        setField(
          "available",
          nextData.available,
          "extracted_adapter",
          "adapter:next_data.availability",
        );
      }

      if (nextData.sellerName) {
        setField(
          "sellerName",
          nextData.sellerName,
          "extracted_adapter",
          "adapter:next_data.seller",
        );
      }

      for (const imgUrl of nextData.images) {
        addImageCandidate(imgUrl, "extracted_adapter", "adapter:next_data.image");
      }

      steps.push("Metadados Next.js (__NEXT_DATA__) lidos da página.");
    }
  }

  // Detecção digital / curso / assinatura / gratuito
  const combinedSignals = `${payload.name ?? ""} ${payload.description ?? ""} ${pageTitle}`;
  const digitalSignals = detectDigitalOrSubscriptionSignals(
    $,
    pageUrl,
    jsonLdTypes,
    combinedSignals,
  );
  if (digitalSignals.productType) {
    setField(
      "productType",
      digitalSignals.productType,
      "extracted_adapter",
      "adapter:digital_signals",
    );
    if (!adapterApplied) adapterApplied = "digital_classifier";
  }
  if (digitalSignals.freeOfferKind) {
    setField(
      "freeOfferKind",
      digitalSignals.freeOfferKind,
      "extracted_adapter",
      "adapter:digital_signals",
    );
  }
  if (digitalSignals.subscriptionBillingCycle) {
    setField(
      "subscriptionBillingCycle",
      digitalSignals.subscriptionBillingCycle,
      "extracted_adapter",
      "adapter:digital_signals",
    );
  }
  if (digitalSignals.accessOrLicenseTerms) {
    setField(
      "accessOrLicenseTerms",
      digitalSignals.accessOrLicenseTerms,
      "extracted_adapter",
      "adapter:digital_signals",
    );
  }

  // Se preço atual extraído for exatamente 0 em produto digital/curso/gratuito, sinaliza priceMode free
  if (payload.currentPrice === 0 && (payload.productType === "digital" || payload.freeOfferKind)) {
    setField("priceMode", "free", "extracted_adapter", "adapter:zero_price");
    setField("productType", "free", "extracted_adapter", "adapter:zero_price");
    if (!payload.freeOfferKind) {
      setField("freeOfferKind", "free_forever", "extracted_adapter", "adapter:zero_price");
    }
  }

  // Garante que originalPrice só exista junto de um currentPrice válido e estritamente menor
  if (
    payload.originalPrice !== null &&
    payload.originalPrice !== undefined &&
    (payload.currentPrice === null ||
      payload.currentPrice === undefined ||
      payload.originalPrice <= payload.currentPrice)
  ) {
    delete payload.originalPrice;
    delete fieldProvenance.originalPrice;
  }

  // Imagem principal e galeria adicional (até 8 URLs HTTPS únicas do parceiro, sem duplicar imageUrl em gallery)
  const sortedImageEntries = [...imageCandidateEntries].sort(
    (a, b) => SOURCE_PRIORITY[b.source] - SOURCE_PRIORITY[a.source],
  );
  const topImageEntries = sortedImageEntries.slice(0, 8);
  const imageCandidates = topImageEntries.map((entry) => entry.value);

  if (topImageEntries.length > 0) {
    const primaryImage = topImageEntries[0];
    setField("imageUrl", primaryImage.value, primaryImage.source, primaryImage.method);
    const additionalGallery = imageCandidates.slice(1, 8);
    payload.gallery = additionalGallery;
    if (additionalGallery.length > 0) {
      const firstGalleryEntry = topImageEntries[1];
      fieldProvenance.gallery = {
        source: firstGalleryEntry.source,
        method: firstGalleryEntry.method,
        sourceUrl: pageUrl,
        extractedAt,
        rawValue: additionalGallery.join(", ").slice(0, 240),
        humanLocked: false,
        accepted: true,
      };
    }
    if (payload.name && !payload.imageAlt) {
      setField(
        "imageAlt",
        payload.name.slice(0, 240),
        fieldProvenance.name?.source ?? "extracted_html",
        "derived:imageAlt",
      );
    }
  }

  // Detecção explícita de conflitos entre fontes
  const fieldConflicts: FieldConflict[] = [];
  const priceConflict = buildPriceConflicts(currentPriceCandidates);
  if (priceConflict) {
    fieldConflicts.push(priceConflict);
    steps.push(
      "Divergência de preço detectada entre fontes da página — marcada para revisão humana.",
    );
  }

  const titleConflict = buildTitleConflicts(titleCandidates);
  if (titleConflict) {
    fieldConflicts.push(titleConflict);
    steps.push(
      "Divergência de título detectada entre fontes da página — marcada para revisão humana.",
    );
  }

  const availConflict = buildAvailabilityConflicts(availabilityCandidates);
  if (availConflict) {
    fieldConflicts.push(availConflict);
    steps.push("Divergência de disponibilidade detectada — marcada para revisão humana.");
  }

  const methodsUsed: string[] = [];
  if (jsonLdFound) methodsUsed.push("jsonld");
  if (ogFound) methodsUsed.push("opengraph");
  if (microdataFound) methodsUsed.push("microdata");
  if (adapterApplied) methodsUsed.push(`adapter:${adapterApplied}`);
  if (methodsUsed.length === 0) methodsUsed.push("html_fallback");

  return {
    payload,
    fieldProvenance,
    fieldConflicts,
    extractionMethod: methodsUsed.join("+"),
    steps,
    candidates: {
      titles: titleCandidates.map((c) => ({
        value: c.value,
        displayValue: c.value,
        source: c.source,
        method: c.method,
        evidence: c.evidence,
      })),
      currentPrices: currentPriceCandidates.map((c) => ({
        value: c.value,
        displayValue: formatPriceDisplay(c.value),
        source: c.source,
        method: c.method,
        evidence: c.evidence,
      })),
      originalPrices: originalPriceCandidates.map((c) => ({
        value: c.value,
        displayValue: formatPriceDisplay(c.value),
        source: c.source,
        method: c.method,
        evidence: c.evidence,
      })),
      images: imageCandidates,
    },
    meta: {
      jsonLdFound,
      ogFound,
      microdataFound,
      adapterApplied,
      canonicalUrl,
      siteName,
      currency,
      highPrice,
      gtinOrSku,
    },
  };
}
