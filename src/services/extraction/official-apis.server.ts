import { safeFetchDocument, type DnsLookupFn } from "./url-security.server";
/**
 * ADAPTADORES DE APIS OFICIAIS GRATUITAS E AUTORIZADAS
 * ---------------------------------------------------------------------------
 * Consulta APIs públicas ou autenticadas por token do servidor antes do HTML:
 * 1. Steam Store API (`store.steampowered.com/api/appdetails`) — 100% pública.
 * 2. Mercado Livre API (`api.mercadolibre.com`) — opcional quando o servidor
 *    possui `MERCADOLIVRE_ACCESS_TOKEN` configurado.
 */

import { isSafeHttpsUrl } from "@/domain/catalog-links";
import type { OfferDraftPayload } from "@/domain/admin/types";

export interface OfficialApiExtractionResult {
  readonly matched: boolean;
  readonly method: string;
  readonly step: string;
  readonly payload: Partial<OfferDraftPayload>;
}

function stripTags(raw: unknown, maxLen: number): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

async function fetchSteamOfficialAppDetails(
  appId: string,
  fetcher: typeof fetch | undefined,
  dnsLookup?: DnsLookupFn,
): Promise<OfficialApiExtractionResult | null> {
  const endpoint = `https://store.steampowered.com/api/appdetails?appids=${encodeURIComponent(appId)}&cc=br&l=portuguese`;
  const response = await safeFetchDocument(endpoint, {
    format: "json",
    fetcher,
    dnsLookup,
    timeoutMs: 8000,
    maxBytes: 1_000_000,
    maxRedirects: 0,
  });
  if (!response.ok) return null;
  let json: unknown;
  try {
    json = JSON.parse(response.text);
  } catch {
    return null;
  }

  const entry = (json as Record<string, { success?: boolean; data?: Record<string, unknown> }>)[
    appId
  ];
  if (!entry?.success || !entry.data) return null;

  const data = entry.data;
  const name = stripTags(data.name, 240);
  const description = stripTags(data.short_description, 2000);
  const isFree = data.is_free === true;

  const priceOverview = data.price_overview as
    | { initial?: number; final?: number; currency?: string }
    | undefined;

  let currentPrice: number | undefined;
  let originalPrice: number | undefined;
  if (isFree) {
    currentPrice = 0;
  } else if (priceOverview && typeof priceOverview.final === "number" && priceOverview.final > 0) {
    currentPrice = Math.round(priceOverview.final) / 100;
    if (typeof priceOverview.initial === "number" && priceOverview.initial > priceOverview.final) {
      originalPrice = Math.round(priceOverview.initial) / 100;
    }
  }

  const images: string[] = [];
  if (typeof data.header_image === "string" && isSafeHttpsUrl(data.header_image)) {
    images.push(data.header_image);
  }
  if (Array.isArray(data.screenshots)) {
    for (const shot of data.screenshots) {
      if (images.length >= 8) break;
      const fullUrl =
        shot && typeof shot === "object" ? (shot as { path_full?: unknown }).path_full : undefined;
      if (typeof fullUrl === "string" && isSafeHttpsUrl(fullUrl) && !images.includes(fullUrl)) {
        images.push(fullUrl);
      }
    }
  }

  const developers = Array.isArray(data.developers)
    ? data.developers.filter((d): d is string => typeof d === "string")
    : [];

  const payload: Partial<OfferDraftPayload> = {
    ...(name ? { name } : {}),
    ...(description ? { description } : {}),
    ...(developers[0] ? { brand: stripTags(developers[0], 120) } : {}),
    productType: isFree ? "free" : "digital",
    ...(isFree ? { priceMode: "free", freeOfferKind: "free_forever" } : { priceMode: "paid" }),
    categoryId: "informatica",
    ...(currentPrice !== undefined ? { currentPrice } : {}),
    ...(originalPrice !== undefined ? { originalPrice } : {}),
    ...(images[0] ? { imageUrl: images[0], imageAlt: name } : {}),
    ...(images.length > 1 ? { gallery: images.slice(1, 8) } : {}),
    available: true,
    accessOrLicenseTerms: "Ativação digital na conta Steam",
  };

  return {
    matched: true,
    method: "official_api:steam_appdetails",
    step: `Dados e ${images.length} imagem(ns) obtidos via API oficial da Steam (app ${appId}).`,
    payload,
  };
}

async function fetchMercadoLivreOfficialApi(
  input: { readonly externalId?: string | null; readonly originalUrl?: string | null },
  fetcher: typeof fetch | undefined,
  dnsLookup?: DnsLookupFn,
): Promise<OfficialApiExtractionResult | null> {
  const token =
    typeof process !== "undefined" ? process.env?.MERCADOLIVRE_ACCESS_TOKEN?.trim() : undefined;
  if (!token) return null;

  // Prioriza o `wid=MLB...` (anúncio real com preço e fotos) quando presente na URL
  const widMatch = input.originalUrl?.match(/wid=(MLB-?\d{6,14})/i);
  const itemId = widMatch?.[1]?.toUpperCase().replace("-", "") ?? null;
  const fallbackId = input.externalId?.match(/^(MLB\d{6,14})$/i)?.[1]?.toUpperCase() ?? null;
  const targetItemId = itemId ?? fallbackId;

  if (!targetItemId) return null;

  const tryEndpoints = [
    `https://api.mercadolibre.com/items/${encodeURIComponent(targetItemId)}`,
    `https://api.mercadolibre.com/products/${encodeURIComponent(targetItemId)}`,
  ];

  for (const endpoint of tryEndpoints) {
    try {
      const response = await safeFetchDocument(endpoint, {
        format: "json",
        fetcher,
        dnsLookup,
        timeoutMs: 8000,
        maxBytes: 1_000_000,
        maxRedirects: 0,
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) continue;
      const data = JSON.parse(response.text) as Record<string, unknown>;
      const title = stripTags(data.title ?? data.name, 240);
      if (!title) continue;

      const price = typeof data.price === "number" && data.price > 0 ? data.price : undefined;
      const originalPrice =
        typeof data.original_price === "number" &&
        price !== undefined &&
        data.original_price > price
          ? data.original_price
          : undefined;

      const pictures = Array.isArray(data.pictures) ? data.pictures : [];
      const images: string[] = [];
      for (const pic of pictures) {
        if (images.length >= 8) break;
        if (!pic || typeof pic !== "object") continue;
        const pObj = pic as { secure_url?: unknown; url?: unknown };
        const candidate =
          typeof pObj.secure_url === "string"
            ? pObj.secure_url
            : typeof pObj.url === "string"
              ? pObj.url.replace(/^http:\/\//i, "https://")
              : "";
        if (candidate && isSafeHttpsUrl(candidate) && !images.includes(candidate)) {
          images.push(candidate);
        }
      }

      const shipping = data.shipping as { free_shipping?: boolean } | undefined;
      const payload: Partial<OfferDraftPayload> = {
        name: title,
        ...(price !== undefined ? { currentPrice: price } : {}),
        ...(originalPrice !== undefined ? { originalPrice } : {}),
        ...(images[0] ? { imageUrl: images[0], imageAlt: title } : {}),
        ...(images.length > 1 ? { gallery: images.slice(1, 8) } : {}),
        ...(shipping?.free_shipping
          ? { freeShipping: true, shippingInfo: "Frete grátis (confirmar CEP)" }
          : {}),
        available: data.status ? data.status === "active" : true,
      };

      return {
        matched: true,
        method: "official_api:mercadolibre",
        step: `Dados e ${images.length} foto(s) obtidos via API oficial do Mercado Livre (${targetItemId}).`,
        payload,
      };
    } catch {
      continue;
    }
  }

  return null;
}

export async function tryOfficialApiExtraction(
  input: {
    readonly storeId: string | null;
    readonly externalId: string | null;
    readonly originalUrl: string | null;
  },
  fetcher?: typeof fetch,
  dnsLookup?: DnsLookupFn,
): Promise<OfficialApiExtractionResult | null> {
  if (input.externalId?.startsWith("STEAM:")) {
    return fetchSteamOfficialAppDetails(input.externalId.slice(6), fetcher, dnsLookup);
  }
  if (input.storeId === "str_mercado_livre") {
    return fetchMercadoLivreOfficialApi(input, fetcher, dnsLookup);
  }
  return null;
}
