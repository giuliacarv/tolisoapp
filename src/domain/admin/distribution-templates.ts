/**
 * GERADOR DETERMINÍSTICO DE CONTEÚDO PARA DISTRIBUIÇÃO
 * ---------------------------------------------------------------------------
 * Gera peças editáveis para WhatsApp, Telegram, Instagram e SEO a partir de
 * ofertas já cadastradas e verificadas — zero custo de IA por padrão.
 * Nunca inventa desconto, estoque ou validade.
 */

import { calculateDeterministicDiscount, formatCentsBRL } from "./pricing";
import {
  DEFAULT_DISTRIBUTION_HASHTAGS,
  DEFAULT_INSTAGRAM_CTA_LINE,
  DEFAULT_SEO_BRAND_SUFFIX,
  DEFAULT_WHATSAPP_FOOTER_NOTE,
} from "./settings";
import type { AdminDistributionSettings, OfferDraftPayload, PublicOfferStatus } from "./types";

export interface DistributionPack {
  readonly canDistributeSafely: boolean;
  readonly warnings: readonly string[];
  readonly whatsapp: string;
  readonly telegram: string;
  readonly instagram: string;
  readonly seo: {
    readonly title: string;
    readonly description: string;
    readonly summary: string;
    readonly slug: string;
  };
}

const FREE_KIND_LABELS: Record<string, string> = {
  free_forever: "Gratuito",
  free_trial: "Teste gratuito por tempo limitado",
  freemium: "Plano gratuito (Freemium)",
  free_with_subscription: "Incluso em assinatura",
};

export function generateDistributionPack(input: {
  readonly payload: OfferDraftPayload;
  readonly storeName: string;
  readonly categoryLabel: string;
  readonly status: PublicOfferStatus | "draft";
  readonly verifiedAt: string | null;
  readonly siteBaseUrl?: string;
  readonly settings?: AdminDistributionSettings;
}): DistributionPack {
  const { payload, storeName, categoryLabel, status, verifiedAt, siteBaseUrl, settings } = input;
  const effectiveSiteBaseUrl = (settings?.publicSiteBaseUrl || siteBaseUrl || "").replace(
    /\/+$/,
    "",
  );
  const seoBrand = settings?.seoBrandSuffix?.trim() || DEFAULT_SEO_BRAND_SUFFIX;
  const whatsappFooter =
    settings?.whatsappFooterNote !== undefined
      ? settings.whatsappFooterNote.trim()
      : DEFAULT_WHATSAPP_FOOTER_NOTE;
  const instagramCtaTemplate =
    settings?.instagramCtaLine !== undefined
      ? settings.instagramCtaLine.trim()
      : DEFAULT_INSTAGRAM_CTA_LINE;
  const baseHashtags =
    settings?.defaultHashtags !== undefined
      ? settings.defaultHashtags
      : DEFAULT_DISTRIBUTION_HASHTAGS;
  const warnings: string[] = [];

  if (status !== "published") {
    warnings.push("Esta oferta ainda não está publicada na vitrine pública.");
  }
  if (!verifiedAt) {
    warnings.push(
      "Oferta sem conferência humana registrada — confira preço e link antes de divulgar.",
    );
  }
  const expiresMs = Date.parse(payload.expiresAt);
  if (Number.isFinite(expiresMs) && expiresMs <= Date.now()) {
    warnings.push("A validade comercial desta oferta já expirou.");
  }
  if (!payload.available) {
    warnings.push("A oferta está marcada como indisponível.");
  }

  const discount = calculateDeterministicDiscount(
    payload.originalPrice,
    payload.currentPrice,
    payload.priceMode,
  );

  const isFree = payload.priceMode === "free" || payload.productType === "free";
  const priceLine = isFree
    ? (FREE_KIND_LABELS[payload.freeOfferKind ?? "free_forever"] ?? "Gratuito")
    : discount
      ? discount.hasValidReferencePrice && discount.originalCents !== null
        ? `De ${formatCentsBRL(discount.originalCents)} por ${formatCentsBRL(discount.currentCents)} (-${discount.discountPercentage}%)`
        : `${formatCentsBRL(discount.currentCents)}`
      : "Preço a confirmar";

  const targetLink =
    (effectiveSiteBaseUrl && payload.slug
      ? `${effectiveSiteBaseUrl}/ofertas/${payload.slug}`
      : "") ||
    payload.affiliateUrl ||
    payload.destinationUrl ||
    payload.sourceUrl ||
    "[link da oferta]";

  const couponNote = payload.couponCodeHint.trim()
    ? payload.couponRequired
      ? `Cupom necessário na loja: ${payload.couponCodeHint.trim()}`
      : `Cupom opcional: ${payload.couponCodeHint.trim()}`
    : null;

  const extraLines: string[] = [];
  if (payload.productType === "physical" && payload.freeShipping) {
    extraLines.push("Frete grátis informado na conferência");
  } else if (payload.productType === "physical" && payload.shippingInfo.trim()) {
    extraLines.push(`Frete: ${payload.shippingInfo.trim()}`);
  }
  if (payload.installmentsInfo.trim()) {
    extraLines.push(`Pagamento: ${payload.installmentsInfo.trim()}`);
  }
  if (payload.productType === "subscription" && payload.subscriptionBillingCycle.trim()) {
    extraLines.push(`Ciclo: ${payload.subscriptionBillingCycle.trim()}`);
  }
  if (couponNote) {
    extraLines.push(couponNote);
  }

  const whatsappParts = [
    `*${payload.name || "Oferta verificada"}*`,
    `Loja: ${storeName || "Parceiro"}`,
    `Condição: *${priceLine}*`,
    ...extraLines,
    "",
    `Ver oferta: ${targetLink}`,
    ...(whatsappFooter ? [whatsappFooter] : []),
  ];

  const telegramParts = [
    `**${payload.name || "Oferta verificada"}**`,
    `${storeName || "Loja"} · ${categoryLabel || "Catálogo"}`,
    "",
    `Valor: **${priceLine}**`,
    ...(payload.highlights.length
      ? ["", ...payload.highlights.slice(0, 3).map((h) => `• ${h}`)]
      : []),
    ...(extraLines.length ? ["", ...extraLines.map((l) => `— ${l}`)] : []),
    "",
    `Acessar oferta: ${targetLink}`,
  ];

  const cleanTag = (v: string) =>
    v
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]/g, "")
      .toLowerCase();

  const rawHashtags = [
    ...baseHashtags,
    categoryLabel ? `#${cleanTag(categoryLabel)}` : "",
    storeName ? `#${cleanTag(storeName)}` : "",
  ].filter((t) => t.length > 1);
  const seenTags = new Set<string>();
  const hashtags = rawHashtags
    .filter((tag) => {
      const key = tag.toLowerCase();
      if (seenTags.has(key)) return false;
      seenTags.add(key);
      return true;
    })
    .join(" ");

  const instagramCtaLine = instagramCtaTemplate
    ? instagramCtaTemplate.includes("{link}")
      ? instagramCtaTemplate.replaceAll("{link}", targetLink)
      : `${instagramCtaTemplate} ${targetLink}`
    : "";

  const instagramParts = [
    `${payload.name || "Oferta selecionada"} em ${storeName || "loja parceira"}.`,
    `${priceLine}.`,
    payload.description.trim() ? payload.description.trim().slice(0, 180) : "",
    ...extraLines,
    ...(instagramCtaLine ? ["", instagramCtaLine] : []),
    ...(hashtags ? ["", hashtags] : []),
  ].filter((part, idx, arr) => !(part === "" && arr[idx - 1] === ""));

  const seoTitleBase = `${payload.name || "Oferta"} em ${storeName || seoBrand}`;
  const seoTitle =
    discount && discount.hasValidReferencePrice && !isFree
      ? `${payload.name} (-${discount.discountPercentage}%) | ${seoBrand}`.slice(0, 62)
      : `${seoTitleBase} | ${seoBrand}`.slice(0, 62);

  const seoDescription = `${payload.name} na ${storeName}: ${priceLine}. ${
    payload.description.trim() || `Confira condições verificadas no ${seoBrand}.`
  }`
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 155);

  return {
    canDistributeSafely: warnings.length === 0,
    warnings,
    whatsapp: whatsappParts.join("\n"),
    telegram: telegramParts.join("\n"),
    instagram: instagramParts.join("\n"),
    seo: {
      title: seoTitle,
      description: seoDescription,
      summary: `${payload.name} (${storeName}) — ${priceLine}.`,
      slug: payload.slug,
    },
  };
}
