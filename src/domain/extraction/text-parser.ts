/**
 * PARSER DETERMINÍSTICO DE TEXTOS PROMOCIONAIS E LOTES DE CAPTURA
 * ---------------------------------------------------------------------------
 * Aceita uma URL, múltiplas URLs (uma por linha) ou blocos colados de WhatsApp,
 * Telegram, newsletters e páginas — extraindo URLs, preços, cupons e sinais
 * comerciais sem depender de IA.
 */

import { parseBrazilianPriceString } from "@/domain/admin/pricing";
import type { CaptureInputKind, FreeOfferKind, ProductType } from "@/domain/admin/types";

export interface ParsedOpportunitySeed {
  readonly inputKind: CaptureInputKind;
  readonly rawText: string;
  readonly url: string | null;
  readonly titleHint: string;
  readonly currentPrice: number | null;
  readonly originalPrice: number | null;
  readonly couponCodeHint: string | null;
  readonly couponRequired: boolean;
  readonly freeShippingHint: boolean;
  readonly installmentsHint: string | null;
  readonly productTypeHint: ProductType | null;
  readonly freeOfferKindHint: FreeOfferKind | null;
}

const URL_REGEX = /https?:\/\/[^\s<>"{}|\\^`[\]]+/gi;

function cleanTrailingPunctuation(url: string): string {
  return url.replace(/[.,;:!?)]+$/, "");
}

function extractPricesFromText(text: string): {
  currentPrice: number | null;
  originalPrice: number | null;
} {
  // Padrão explícito: "de R$ 299,90 por R$ 149,90"
  const dePorMatch = text.match(/de\s+R\$\s*([\d.,]+)\s+(?:por|para|sai\s+por)\s+R\$\s*([\d.,]+)/i);
  if (dePorMatch?.[1] && dePorMatch[2]) {
    const orig = parseBrazilianPriceString(dePorMatch[1]);
    const curr = parseBrazilianPriceString(dePorMatch[2]);
    if (orig !== null && curr !== null && orig >= curr) {
      return { originalPrice: orig, currentPrice: curr };
    }
  }

  // Todos os valores "R$ ..." encontrados no bloco
  const matches = [...text.matchAll(/R\$\s*([\d.,]+)/gi)]
    .map((m) => parseBrazilianPriceString(m[1]))
    .filter((v): v is number => v !== null && v > 0);

  if (matches.length === 0) return { currentPrice: null, originalPrice: null };
  if (matches.length === 1) return { currentPrice: matches[0], originalPrice: null };

  // Quando há dois preços sem rótulo explícito, o maior tende a ser referência e o menor o atual
  const sorted = [...matches].sort((a, b) => a - b);
  return {
    currentPrice: sorted[0],
    originalPrice: sorted[sorted.length - 1] > sorted[0] ? sorted[sorted.length - 1] : null,
  };
}

function extractCouponFromText(text: string): { code: string | null; required: boolean } {
  const explicitMatch = text.match(
    /(?:cupom|c[óo]digo|voucher)\s*(?:de\s+desconto)?\s*[:-]?\s*[`"'*]*([A-Z0-9_-]{3,24})[`"'*]*/i,
  );
  if (explicitMatch?.[1]) {
    const code = explicitMatch[1].toUpperCase();
    // Evita capturar palavras genéricas como "PARA" ou "LOJA"
    if (!["PARA", "LOJA", "SITE", "AQUI", "GRATIS", "LINK", "NO"].includes(code)) {
      const required = /com\s+cupom|usando\s+o?\s*cupom|aplique\s+o?\s*cupom|cupom/i.test(text);
      return { code, required };
    }
  }
  return { code: null, required: /com\s+cupom|depende\s+de\s+cupom/i.test(text) };
}

function extractInstallmentsHint(text: string): string | null {
  const match = text.match(/(\d{1,2}x\s+(?:de\s+R\$\s*[\d.,]+\s+)?(?:sem\s+juros|s\/\s*juros))/i);
  return match?.[1]?.trim() ?? null;
}

function detectFreeHints(text: string): {
  productTypeHint: ProductType | null;
  freeOfferKindHint: FreeOfferKind | null;
} {
  const lower = text.toLowerCase();
  if (/teste\s+gr[aá]tis|free\s+trial|\d+\s+dias\s+gr[aá]tis/.test(lower)) {
    return { productTypeHint: "free", freeOfferKindHint: "free_trial" };
  }
  if (/freemium|plano\s+gratuito/.test(lower)) {
    return { productTypeHint: "free", freeOfferKindHint: "freemium" };
  }
  if (/incluso\s+no\s+prime|gr[aá]tis\s+para\s+assinantes|game\s+pass/.test(lower)) {
    return { productTypeHint: "free", freeOfferKindHint: "free_with_subscription" };
  }
  if (
    /\bgr[aá]tis\b|\bgratuito\b|100%\s+off|de\s+gra[çc]a/.test(lower) &&
    !/frete\s+gr[aá]tis/.test(lower)
  ) {
    return { productTypeHint: "free", freeOfferKindHint: "free_forever" };
  }
  if (/assinatura|mensalidade|plano\s+anual|plano\s+mensal/.test(lower)) {
    return { productTypeHint: "subscription", freeOfferKindHint: null };
  }
  if (
    /curso\s+online|e-?book|software|licen[çc]a|steam|jogo\s+digital|ferramenta\s+de\s+ia/.test(
      lower,
    )
  ) {
    return { productTypeHint: "digital", freeOfferKindHint: null };
  }
  return { productTypeHint: null, freeOfferKindHint: null };
}

function extractTitleHint(text: string, url: string | null): string {
  const withoutUrls = text.replace(URL_REGEX, "").trim();
  const firstMeaningfulLine = withoutUrls
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/^[\p{Emoji}\p{Symbol}\s\-•*#>]+/gu, "")
        .replace(/[*_~`]+/g, "")
        .trim(),
    )
    .find((line) => line.length >= 4 && !/^(de\s+r\$|por\s+r\$|cupom|link|frete)/i.test(line));

  if (firstMeaningfulLine) return firstMeaningfulLine.slice(0, 180);

  if (url) {
    try {
      const parsed = new URL(url);
      const segments = parsed.pathname
        .split("/")
        .map((s) => s.trim())
        .filter(
          (s) =>
            s.length > 2 &&
            !/^(dp|gp|product|produto|produtos|p|up|course|courses|app|item|loja|oferta|ofertas|mlbu?-?\d+|b0[a-z0-9]{8}|\d+)$/i.test(
              s,
            ),
        )
        .sort((a, b) => b.length - a.length);
      const slugPart = segments[0];
      if (slugPart) {
        return decodeURIComponent(slugPart)
          .replace(/[-_]+/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase())
          .slice(0, 120);
      }
      return parsed.hostname.replace(/^www\./, "");
    } catch {
      return url.slice(0, 80);
    }
  }

  return "Nova oportunidade sem título";
}

/**
 * Converte a entrada livre da Central de Captura em 1..N sementes estruturadas.
 * Limite operacional: até 25 oportunidades por lote (captura assistida, não importação massiva).
 */
export function parseCaptureInput(
  rawInput: string,
  maxItems = 25,
): readonly ParsedOpportunitySeed[] {
  const trimmed = rawInput.trim();
  if (!trimmed) return [];

  const allUrls = [...trimmed.matchAll(URL_REGEX)].map((m) => cleanTrailingPunctuation(m[0]));
  const nonEmptyLines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // Caso 1: Lista pura de URLs (cada linha é uma URL)
  const everyLineIsUrl =
    nonEmptyLines.length > 0 && nonEmptyLines.every((line) => /^https?:\/\/\S+$/i.test(line));

  if (everyLineIsUrl) {
    const uniqueUrls = [...new Set(nonEmptyLines.map(cleanTrailingPunctuation))].slice(0, maxItems);
    const kind: CaptureInputKind = uniqueUrls.length === 1 ? "single_url" : "multi_url";
    return uniqueUrls.map((url) => ({
      inputKind: kind,
      rawText: url,
      url,
      titleHint: extractTitleHint("", url),
      currentPrice: null,
      originalPrice: null,
      couponCodeHint: null,
      couponRequired: false,
      freeShippingHint: false,
      installmentsHint: null,
      productTypeHint: null,
      freeOfferKindHint: null,
    }));
  }

  // Caso 2: Texto promocional (WhatsApp, Telegram, newsletter) contendo 0, 1 ou vários blocos
  // Se houver blocos separados por linha em branco e cada bloco tiver sua URL, trata cada bloco como 1 item
  const blocks = trimmed
    .split(/\r?\n\s*\r?\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  if (blocks.length > 1 && blocks.filter((b) => URL_REGEX.test(b)).length >= 2) {
    return blocks.slice(0, maxItems).map((block) => buildSeedFromBlock(block, "promo_text"));
  }

  // Caso 3: Um texto com múltiplas URLs inline sem separação em blocos — se texto curto além das URLs, cria 1 por URL
  const uniqueUrls = [...new Set(allUrls)];
  if (uniqueUrls.length > 1) {
    const textWithoutUrls = trimmed.replace(URL_REGEX, "").trim();
    if (textWithoutUrls.length < 40) {
      return uniqueUrls.slice(0, maxItems).map((url) => ({
        inputKind: "multi_url",
        rawText: url,
        url,
        titleHint: extractTitleHint("", url),
        currentPrice: null,
        originalPrice: null,
        couponCodeHint: null,
        couponRequired: false,
        freeShippingHint: false,
        installmentsHint: null,
        productTypeHint: null,
        freeOfferKindHint: null,
      }));
    }
  }

  // Caso 4: Bloco único de texto promocional (com ou sem URL)
  return [buildSeedFromBlock(trimmed, "promo_text")];
}

/**
 * Trata o conteúdo colado de uma única página (ex.: Ctrl+A, Ctrl+C, Ctrl+V ou
 * Bookmarklet) como 1 única oportunidade, sem fragmentar links de rodapé/menu.
 */
export function parseSinglePagePaste(rawInput: string): ParsedOpportunitySeed | null {
  const trimmed = rawInput.trim().slice(0, 8000);
  if (!trimmed) return null;
  const isPureUrl = /^https?:\/\/\S+$/i.test(trimmed);
  return buildSeedFromBlock(trimmed, isPureUrl ? "single_url" : "promo_text");
}

function buildSeedFromBlock(block: string, inputKind: CaptureInputKind): ParsedOpportunitySeed {
  const urlMatch = block.match(URL_REGEX);
  const url = urlMatch?.[0] ? cleanTrailingPunctuation(urlMatch[0]) : null;
  const prices = extractPricesFromText(block);
  const coupon = extractCouponFromText(block);
  const installmentsHint = extractInstallmentsHint(block);
  const freeShippingHint = /frete\s+gr[aá]tis/i.test(block);
  const { productTypeHint, freeOfferKindHint } = detectFreeHints(block);

  return {
    inputKind,
    rawText: block,
    url,
    titleHint: extractTitleHint(block, url),
    currentPrice: productTypeHint === "free" ? 0 : prices.currentPrice,
    originalPrice: prices.originalPrice,
    couponCodeHint: coupon.code,
    couponRequired: coupon.required,
    freeShippingHint,
    installmentsHint,
    productTypeHint,
    freeOfferKindHint,
  };
}
