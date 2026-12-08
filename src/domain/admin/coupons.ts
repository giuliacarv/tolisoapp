import { stableStringify } from "@/domain/serialization";
import type { AdminCouponRecord, CouponValidationSnapshot } from "./types";

export const ADMIN_COUPON_FIELD_LIMITS = {
  title: 240,
  description: 1000,
  code: 80,
  permissionReference: 1000,
  expiresAt: 64,
  terms: 4000,
  destinationUrl: 2000,
  sourceUrl: 2000,
} as const;

export function createCouponValidationSnapshot(
  coupon: Omit<AdminCouponRecord, "validationSnapshot">,
): CouponValidationSnapshot {
  return {
    storeId: coupon.storeId,
    title: coupon.title,
    description: coupon.description,
    code: coupon.code,
    isAutomaticOffer: coupon.isAutomaticOffer,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    minimumPurchase: coupon.minimumPurchase,
    expiresAt: coupon.expiresAt,
    terms: coupon.terms,
    destinationUrl: coupon.destinationUrl,
    sourceUrl: coupon.sourceUrl,
    permissionReference: coupon.permissionReference?.trim() ?? "",
  };
}

export function hasCurrentCouponValidation(coupon: AdminCouponRecord): boolean {
  return Boolean(
    coupon.validatedAt &&
    coupon.validationSnapshot &&
    stableStringify(coupon.validationSnapshot) ===
      stableStringify(createCouponValidationSnapshot(coupon)),
  );
}

export function normalizeCouponCode(code: string): string {
  return code.normalize("NFKC").replace(/\s+/g, "").toUpperCase();
}

function normalizeCouponTerms(terms: string): string {
  return terms.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

function normalizeCouponExpiry(expiresAt: string): string {
  const timestamp = Date.parse(expiresAt);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : expiresAt.trim();
}

type CouponCommercialIdentity = Pick<
  AdminCouponRecord,
  | "storeId"
  | "code"
  | "isAutomaticOffer"
  | "discountType"
  | "discountValue"
  | "minimumPurchase"
  | "expiresAt"
  | "terms"
>;

/**
 * Identifies the same coded campaign while allowing a store to reuse its code
 * for a different discount, minimum purchase, validity window, or terms.
 */
export function hasSameCouponCommercialIdentity(
  left: CouponCommercialIdentity,
  right: CouponCommercialIdentity,
): boolean {
  if (left.isAutomaticOffer || right.isAutomaticOffer) return false;

  const leftCode = normalizeCouponCode(left.code);
  const rightCode = normalizeCouponCode(right.code);
  if (!leftCode || !rightCode) return false;

  return (
    left.storeId.trim() === right.storeId.trim() &&
    leftCode === rightCode &&
    left.discountType === right.discountType &&
    left.discountValue === right.discountValue &&
    left.minimumPurchase === right.minimumPurchase &&
    normalizeCouponExpiry(left.expiresAt) === normalizeCouponExpiry(right.expiresAt) &&
    normalizeCouponTerms(left.terms) === normalizeCouponTerms(right.terms)
  );
}
