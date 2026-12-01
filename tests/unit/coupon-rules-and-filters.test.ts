import { describe, expect, it } from "vitest";

import {
  EMPTY_COUPON_FILTERS,
  applyCouponFilters,
  hasActiveCouponFilters,
  sortCoupons,
} from "@/domain/coupons/coupon-filters";
import {
  formatDiscountLabel,
  getCouponStatus,
  maskCouponCode,
} from "@/domain/coupons/coupon-rules";
import type { Coupon } from "@/types";

const NOW = new Date("2026-12-01T12:00:00Z");

function makeCoupon(overrides: Partial<Coupon> & { id: string }): Coupon {
  return {
    slug: overrides.id,
    store: "Amazon",
    storeId: "amazon",
    title: `Cupom ${overrides.id}`,
    description: "Descrição do cupom",
    code: "ECONOMIZ10",
    discountType: "percentage",
    discountValue: 10,
    minimumPurchase: 100,
    creditsRequired: 3,
    expiresAt: "2026-12-20T23:59:59Z",
    terms: "Válido no site",
    validated: true,
    checkedAt: "2026-11-30T10:00:00Z",
    ...overrides,
  };
}

describe("coupon-rules", () => {
  it("prioriza expiração sobre validação e trata datas inválidas como pendentes", () => {
    expect(
      getCouponStatus(
        { expiresAt: "2026-11-01T00:00:00Z", validated: true, checkedAt: "2026-10-20T00:00:00Z" },
        NOW,
      ),
    ).toBe("expired");

    expect(
      getCouponStatus(
        { expiresAt: "2026-12-15T00:00:00Z", validated: true, checkedAt: "2026-11-30T00:00:00Z" },
        NOW,
      ),
    ).toBe("validated");

    expect(
      getCouponStatus({ expiresAt: "2026-12-15T00:00:00Z", validated: true, checkedAt: null }, NOW),
    ).toBe("pending");

    expect(getCouponStatus({ expiresAt: "invalida", validated: true, checkedAt: null }, NOW)).toBe(
      "pending",
    );
  });

  it("formata rótulos de benefício e mascara o código mantendo apenas o prefixo", () => {
    expect(formatDiscountLabel({ discountType: "percentage", discountValue: 15 })).toBe("15% OFF");
    expect(formatDiscountLabel({ discountType: "fixed", discountValue: 30 })).toMatch(
      /R\$\s*30,00 OFF/,
    );
    expect(formatDiscountLabel({ discountType: "shipping", discountValue: 0 })).toBe(
      "Frete grátis",
    );
    expect(formatDiscountLabel({ discountType: "special", discountValue: 0 })).toBe(
      "Benefício especial",
    );
    expect(maskCouponCode("DESCONAMZ10")).toBe("DESCON••••");
  });
});

describe("coupon-filters", () => {
  const coupons: Coupon[] = [
    makeCoupon({
      id: "c-valid",
      discountType: "percentage",
      discountValue: 20,
      minimumPurchase: 100,
      expiresAt: "2026-12-10T00:00:00Z",
      checkedAt: "2026-11-29T00:00:00Z",
    }),
    makeCoupon({
      id: "c-pending",
      store: "Mercado Livre",
      storeId: "ml",
      discountType: "shipping",
      discountValue: 0,
      minimumPurchase: null,
      validated: false,
      checkedAt: null,
      expiresAt: "2026-12-05T00:00:00Z",
    }),
    makeCoupon({
      id: "c-expired",
      discountType: "fixed",
      discountValue: 50,
      minimumPurchase: 250,
      expiresAt: "2026-11-15T00:00:00Z",
      checkedAt: "2026-11-01T00:00:00Z",
    }),
    makeCoupon({
      id: "c-invalid-date",
      discountType: "special",
      discountValue: 0,
      minimumPurchase: 180,
      expiresAt: "data-invalida",
      validated: false,
      checkedAt: null,
    }),
  ];

  it("filtra por status, compra mínima e faixas sem misturar cupons sem mínimo", () => {
    expect(hasActiveCouponFilters(EMPTY_COUPON_FILTERS)).toBe(false);
    expect(hasActiveCouponFilters({ ...EMPTY_COUPON_FILTERS, noMinimumOnly: true })).toBe(true);

    expect(
      applyCouponFilters(coupons, { ...EMPTY_COUPON_FILTERS, statuses: ["expired"] }, NOW).map(
        (c) => c.id,
      ),
    ).toEqual(["c-expired"]);

    expect(
      applyCouponFilters(coupons, { ...EMPTY_COUPON_FILTERS, noMinimumOnly: true }, NOW).map(
        (c) => c.id,
      ),
    ).toEqual(["c-pending"]);

    expect(
      applyCouponFilters(
        coupons,
        { ...EMPTY_COUPON_FILTERS, minimumRangeIds: ["ate-100"] },
        NOW,
      ).map((c) => c.id),
    ).toEqual(["c-valid"]);

    expect(
      applyCouponFilters(
        coupons,
        { ...EMPTY_COUPON_FILTERS, minimumRangeIds: ["100-200", "acima-200"] },
        NOW,
      ).map((c) => c.id),
    ).toEqual(["c-expired", "c-invalid-date"]);
  });

  it("ordena de forma determinística e empurra datas ausentes/inválidas para o fim", () => {
    expect(sortCoupons(coupons, "relevance", NOW).map((c) => c.id)).toEqual([
      "c-valid",
      "c-pending",
      "c-invalid-date",
      "c-expired",
    ]);

    expect(sortCoupons(coupons, "minimum-asc", NOW).map((c) => c.id)).toEqual([
      "c-pending",
      "c-valid",
      "c-invalid-date",
      "c-expired",
    ]);

    expect(sortCoupons(coupons, "expiring", NOW).map((c) => c.id)).toEqual([
      "c-expired",
      "c-pending",
      "c-valid",
      "c-invalid-date",
    ]);

    expect(
      sortCoupons(coupons, "checked", NOW)
        .slice(0, 2)
        .map((c) => c.id),
    ).toEqual(["c-valid", "c-expired"]);
  });
});
