/**
 * MAPEADOR DE RASCUNHO PARA PRÉVIA PRIVADA (REUTILIZANDO COMPONENTES PÚBLICOS)
 * ---------------------------------------------------------------------------
 * Converte um rascunho editorial (mesmo incompleto) no contrato `Product`
 * esperado por `SolProductCard`, garantindo fidelidade visual com a vitrine.
 */

import { calculateCreditsRequired } from "@/domain/products/product-rules";
import type { Product } from "@/types";
import { calculateDeterministicDiscount } from "./pricing";
import type { OfferDraftRecord } from "./types";

const FALLBACK_PREVIEW_IMAGE = "/favicon.png";

export function mapDraftToPreviewProduct(
  draft: OfferDraftRecord,
  options: {
    readonly storeName: string;
    readonly categoryLabel: string;
  },
): Product {
  const p = draft.payload;
  const isFree = p.priceMode === "free" || p.productType === "free";
  const currentPrice = isFree ? 0 : Math.max(0, p.currentPrice ?? 0);
  const originalPrice =
    p.originalPrice !== null && p.originalPrice >= currentPrice ? p.originalPrice : currentPrice;

  const discount = calculateDeterministicDiscount(p.originalPrice, p.currentPrice, p.priceMode);

  return {
    id: draft.publicId ?? draft.id,
    slug: p.slug || "previa-rascunho",
    name: p.name.trim() || "Produto em preenchimento",
    description:
      p.description.trim() ||
      "Adicione uma descrição objetiva para ajudar o consumidor a entender a oferta.",
    image: p.imageUrl.trim() || FALLBACK_PREVIEW_IMAGE,
    category: options.categoryLabel || "Sem categoria",
    categoryId: p.categoryId || "sem-categoria",
    store: options.storeName || "Loja pendente",
    storeId: p.storeId || "sem-loja",
    originalPrice,
    currentPrice,
    priceMode: p.priceMode,
    productType: p.productType,
    freeOfferKind: p.freeOfferKind ?? undefined,
    discountPercentage: discount?.discountPercentage ?? 0,
    destinationUrl: p.destinationUrl || undefined,
    affiliateUrl: p.affiliateUrl || undefined,
    creditsRequired: calculateCreditsRequired(currentPrice),
    featured: p.featured,
    verified: Boolean(draft.lastReview && draft.lastReview.draftVersion === draft.version),
    expiresAt: p.expiresAt || new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    publishedAt: draft.createdAt,
    available: p.available,
    gallery: p.gallery.length ? p.gallery : undefined,
    highlights: p.highlights.length ? p.highlights : undefined,
    terms: p.terms || undefined,
    updatedAt: draft.updatedAt,
  };
}
