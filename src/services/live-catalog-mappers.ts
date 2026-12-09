import {
  calculateCreditsRequired,
  calculateDiscountPercentage,
} from "@/domain/products/product-rules";
import { COUPON_REDEMPTION_COST } from "@/domain/coupons/coupon-rules";
import type { Category, CategoryIconName, Coupon, Product, Store } from "@/types";
import type {
  LiveCategoryRow,
  LiveCouponRow,
  LiveProductRow,
  LiveStoreRow,
} from "./live-catalog-schemas";

export * from "./live-catalog-schemas";
const VALID_ICONS: readonly CategoryIconName[] = [
  "smartphone",
  "home",
  "sparkles",
  "shirt",
  "laptop",
  "watch",
];

export function mapLiveStore(row: LiveStoreRow): Store {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    logoSrc: row.logo_url || "/favicon.png",
    logoAlt: row.logo_alt || row.name,
    link: row.external_url || undefined,
    active: row.active,
  };
}

export function mapLiveCategory(row: LiveCategoryRow, offerCount = 0): Category {
  const iconName = VALID_ICONS.includes(row.icon_name as CategoryIconName)
    ? (row.icon_name as CategoryIconName)
    : "sparkles";
  return {
    id: row.id,
    slug: row.slug,
    label: row.label,
    description: row.description,
    iconName,
    offerCount,
  };
}

export function mapLiveProduct(
  row: LiveProductRow,
  storeName: string,
  categoryLabel: string,
): Product {
  const originalPrice =
    row.original_price == null ? Number(row.current_price) : Number(row.original_price);
  const currentPrice = Number(row.current_price);
  if (
    !Number.isFinite(originalPrice) ||
    !Number.isFinite(currentPrice) ||
    originalPrice < currentPrice ||
    currentPrice < 0 ||
    (currentPrice === 0 && row.price_mode !== "free")
  ) {
    throw new Error(`Valores inválidos para produto ${row.id}`);
  }
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    image: row.image_url,
    store: storeName,
    storeId: row.store_id,
    category: categoryLabel,
    categoryId: row.category_id,
    originalPrice,
    currentPrice,
    reviewUntil:
      row.review_until ??
      (row.verified_at
        ? new Date(Date.parse(row.verified_at) + 7 * 86400000).toISOString()
        : undefined),
    priceMode: row.price_mode,
    productType: row.product_type,
    freeOfferKind: row.free_offer_kind ?? undefined,
    discountPercentage:
      row.price_mode === "free" ? 0 : calculateDiscountPercentage(originalPrice, currentPrice),
    creditsRequired: calculateCreditsRequired(currentPrice),
    destinationUrl: row.destination_url,
    affiliateUrl: row.affiliate_url || undefined,
    featured: row.featured,
    verified: Boolean(row.verified_at),
    verifiedAt: row.verified_at ?? undefined,
    available: row.available,
    expiresAt: row.expires_at,
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
    gallery: row.gallery || undefined,
    highlights: row.highlights || undefined,
    terms: row.terms,
  };
}

export function mapLiveCoupon(row: LiveCouponRow, storeName: string): Coupon {
  return {
    id: row.id,
    slug: row.slug,
    storeId: row.store_id,
    store: storeName,
    title: row.title,
    description: row.description,
    // O banco público não contém códigos: a liberação exigirá backend autenticado.
    code: row.code ?? "",
    discountType: row.discount_type,
    discountValue: Number(row.discount_value),
    minimumPurchase: row.minimum_purchase == null ? null : Number(row.minimum_purchase),
    expiresAt: row.expires_at,
    validated: Boolean(row.validated_at),
    checkedAt: row.validated_at,
    terms: row.terms,
    destinationUrl: row.destination_url,
    creditsRequired: COUPON_REDEMPTION_COST,
  };
}
