import { stableStringify } from "@/domain/serialization";
import type { AdminCouponRecord, CouponValidationSnapshot } from "./types";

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
