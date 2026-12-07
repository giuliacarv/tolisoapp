import { describe, expect, it } from "vitest";

import { emailChangeSchema, signOutScopeSchema } from "../../src/domain/account";
import {
  EMPTY_ACCOUNT_TOOLS_STATE,
  createCustomListInState,
  deleteCustomListFromState,
  evaluatePriceTarget,
  filterSavedCoupons,
  parseBRLInput,
  removePriceTargetFromState,
  renameCustomListInState,
  toggleInterestCategoryInState,
  toggleProductInCustomList,
  toggleSavedCouponInState,
  upsertPriceTargetInState,
} from "../../src/domain/account-tools";
import type { Coupon, Product } from "../../src/types";

function makeProduct(overrides: Partial<Product> & Pick<Product, "id" | "name">): Product {
  return {
    slug: overrides.id,
    description: "Descrição do produto",
    category: "Eletrônicos",
    categoryId: "cat-eletronicos",
    store: "Amazon",
    storeId: "store-amazon",
    originalPrice: 250,
    currentPrice: 180,
    discountPercentage: 28,
    image: "https://example.com/item.jpg",
    creditsRequired: 1,
    featured: false,
    verified: true,
    expiresAt: "2027-01-01T00:00:00Z",
    publishedAt: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}

function makeCoupon(overrides: Partial<Coupon> & Pick<Coupon, "id" | "title">): Coupon {
  return {
    slug: overrides.id,
    store: "Amazon",
    storeId: "store-amazon",
    description: "Cupom promocional",
    code: "DESC10",
    discountType: "percentage",
    discountValue: 10,
    minimumPurchase: null,
    expiresAt: "2027-06-01T00:00:00Z",
    validated: true,
    checkedAt: "2026-12-01T00:00:00Z",
    terms: "Válido em itens selecionados.",
    creditsRequired: 3,
    ...overrides,
  };
}

describe("parseBRLInput", () => {
  it("parses Brazilian and decimal currency strings accurately", () => {
    expect(parseBRLInput("199,90")).toBe(199.9);
    expect(parseBRLInput("R$ 1.299,50")).toBe(1299.5);
    expect(parseBRLInput("150")).toBe(150);
    expect(parseBRLInput("89.95")).toBe(89.95);
  });

  it("rejects empty, zero, negative or malformed values", () => {
    expect(parseBRLInput("")).toBeNull();
    expect(parseBRLInput("0")).toBeNull();
    expect(parseBRLInput("-50,00")).toBeNull();
    expect(parseBRLInput("abc")).toBeNull();
    expect(parseBRLInput("10,999")).toBeNull();
  });
});

describe("price targets evaluation and state", () => {
  const product = makeProduct({ id: "p1", name: "Fone", currentPrice: 180 });

  it("evaluates reached, above, free and unavailable states", () => {
    const reached = evaluatePriceTarget(
      { productId: "p1", targetPrice: 200, createdAt: "2026-12-01", updatedAt: "2026-12-01" },
      product,
    );
    expect(reached).toEqual({ status: "reached", currentPrice: 180, differenceBRL: 20 });

    const above = evaluatePriceTarget(
      { productId: "p1", targetPrice: 150, createdAt: "2026-12-01", updatedAt: "2026-12-01" },
      product,
    );
    expect(above).toEqual({
      status: "above",
      currentPrice: 180,
      differenceBRL: 30,
      percentAbove: 20,
    });

    const missing = evaluatePriceTarget(
      { productId: "p9", targetPrice: 150, createdAt: "2026-12-01", updatedAt: "2026-12-01" },
      undefined,
    );
    expect(missing.status).toBe("unavailable");

    const expired = evaluatePriceTarget(
      { productId: "p1", targetPrice: 200, createdAt: "2026-12-01", updatedAt: "2026-12-01" },
      makeProduct({ id: "p1", name: "Expirado", expiresAt: "2020-01-01T00:00:00Z" }),
    );
    expect(expired.status).toBe("unavailable");
  });

  it("upserts and removes targets while keeping createdAt on update", () => {
    const created = upsertPriceTargetInState(
      EMPTY_ACCOUNT_TOOLS_STATE,
      "p1",
      150,
      "2026-12-01T10:00:00Z",
    );
    expect(created.priceTargets).toHaveLength(1);
    expect(created.priceTargets[0]?.targetPrice).toBe(150);

    const updated = upsertPriceTargetInState(created, "p1", 129.9, "2026-12-02T10:00:00Z");
    expect(updated.priceTargets).toHaveLength(1);
    expect(updated.priceTargets[0]?.createdAt).toBe("2026-12-01T10:00:00Z");
    expect(updated.priceTargets[0]?.updatedAt).toBe("2026-12-02T10:00:00Z");
    expect(updated.priceTargets[0]?.targetPrice).toBe(129.9);

    const removed = removePriceTargetFromState(updated, "p1");
    expect(removed.priceTargets).toHaveLength(0);
  });
});

describe("custom lists and interests", () => {
  it("creates, renames, toggles products and prevents duplicate names", () => {
    const first = createCustomListInState(EMPTY_ACCOUNT_TOOLS_STATE, "Casa & Cozinha", "list-1");
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    const dup = createCustomListInState(first.next, "casa & cozinha", "list-2");
    expect(dup.ok).toBe(false);

    const added = toggleProductInCustomList(first.next, "list-1", "p1");
    expect(added.included).toBe(true);
    expect(added.next.customLists[0]?.productIds).toEqual(["p1"]);

    const removed = toggleProductInCustomList(added.next, "list-1", "p1");
    expect(removed.included).toBe(false);
    expect(removed.next.customLists[0]?.productIds).toEqual([]);

    const renamed = renameCustomListInState(removed.next, "list-1", "Presentes");
    expect(renamed.ok).toBe(true);
    if (!renamed.ok) return;
    expect(renamed.next.customLists[0]?.name).toBe("Presentes");

    const deleted = deleteCustomListFromState(renamed.next, "list-1");
    expect(deleted.customLists).toHaveLength(0);
  });

  it("toggles interest categories cleanly", () => {
    const added = toggleInterestCategoryInState(EMPTY_ACCOUNT_TOOLS_STATE, "cat-tech");
    expect(added.interestCategoryIds).toEqual(["cat-tech"]);
    const removed = toggleInterestCategoryInState(added, "cat-tech");
    expect(removed.interestCategoryIds).toEqual([]);
  });
});

describe("saved coupons and server security schemas", () => {
  it("toggles saved coupons and filters by store, validity and term", () => {
    const toggled = toggleSavedCouponInState(EMPTY_ACCOUNT_TOOLS_STATE, "c1");
    expect(toggled.saved).toBe(true);
    expect(toggled.next.savedCouponIds).toEqual(["c1"]);

    const validCoupon = makeCoupon({ id: "c1", title: "10% em Eletrônicos", store: "Amazon" });
    const expiredCoupon = makeCoupon({
      id: "c2",
      title: "Frete Grátis",
      store: "Mercado Livre",
      expiresAt: "2020-01-01T00:00:00Z",
    });

    const filtered = filterSavedCoupons(
      [validCoupon, expiredCoupon],
      { onlyValid: true, term: "eletronicos" },
      new Date("2026-12-04T12:00:00Z"),
    );
    expect(filtered.map((item) => item.id)).toEqual(["c1"]);
  });

  it("validates email change and sign-out scope schemas", () => {
    expect(emailChangeSchema.safeParse({ email: "novo@example.com" }).success).toBe(true);
    expect(emailChangeSchema.safeParse({ email: "invalido" }).success).toBe(false);
    expect(signOutScopeSchema.safeParse({ scope: "others" }).success).toBe(true);
    expect(signOutScopeSchema.safeParse({ scope: "global" }).success).toBe(true);
    expect(signOutScopeSchema.safeParse({ scope: "local" }).success).toBe(false);
  });
});
