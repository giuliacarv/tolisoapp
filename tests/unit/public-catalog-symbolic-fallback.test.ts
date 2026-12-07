import { beforeEach, describe, expect, it, vi } from "vitest";

const { fetchPublicRows } = vi.hoisted(() => ({
  fetchPublicRows: vi.fn(),
}));

vi.mock("@/services/live-catalog-source", () => ({
  fetchPublicRows,
}));

import { getProductUnavailableReason } from "@/domain/products/product-rules";
import { MOCK_CATEGORIES } from "@/data/mockCategories";
import { MOCK_PRODUCTS } from "@/data/mockProducts";
import { categoryService } from "@/services/category-service";
import { couponService } from "@/services/coupon-service";
import { productService } from "@/services/product-service";
import { storeService } from "@/services/store-service";

const EXPECTED_STORE_IDS = [...new Set(MOCK_PRODUCTS.map((product) => product.storeId))];

describe("public symbolic product fallback", () => {
  beforeEach(() => {
    fetchPublicRows.mockReset();
  });

  it.each([
    ["when no public catalog is configured", null],
    ["when the connected product catalog is empty", []],
  ])(
    "shows existing product records %s without enabling expired offers",
    async (_label, result) => {
      fetchPublicRows.mockResolvedValue(result);

      const products = await productService.list();
      expect(products).toEqual(
        MOCK_PRODUCTS.map((product) => ({ ...product, terms: undefined, symbolicFallback: true })),
      );
      expect(products.every((product) => product.terms === undefined)).toBe(true);
      expect(
        products.every(
          (product) =>
            getProductUnavailableReason(product, new Date("2026-12-04T12:00:00-03:00")) !== null,
        ),
      ).toBe(true);

      const categoryCounts = new Map<string, number>();
      for (const product of MOCK_PRODUCTS) {
        categoryCounts.set(product.categoryId, (categoryCounts.get(product.categoryId) ?? 0) + 1);
      }
      await expect(categoryService.list()).resolves.toEqual(
        MOCK_CATEGORIES.filter((category) => categoryCounts.has(category.id)).map((category) => ({
          ...category,
          offerCount: categoryCounts.get(category.id) ?? 0,
        })),
      );

      const stores = await storeService.list({ activeOnly: true });
      expect(stores.map((store) => store.id)).toEqual(EXPECTED_STORE_IDS);
      await expect(couponService.list()).resolves.toEqual([]);
    },
  );

  it("does not replace a failed catalog request with symbolic products", async () => {
    const failure = new Error("catalog unavailable");
    fetchPublicRows.mockRejectedValueOnce(failure);

    await expect(productService.list()).rejects.toBe(failure);
  });
});
