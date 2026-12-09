import { formatDiscountLabel } from "@/domain/coupons/coupon-rules";
import type { Coupon } from "@/types";

/** "15% OFF" → "15% off" (caixa de frase do brandbook). */
export const couponValue = (coupon: Coupon) =>
  formatDiscountLabel(coupon).replace(",00", "").replace("OFF", "off");
