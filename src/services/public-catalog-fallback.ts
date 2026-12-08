import { MOCK_CATEGORIES } from "@/data/mockCategories";
import { MOCK_PRODUCTS } from "@/data/mockProducts";
import { MOCK_STORES } from "@/data/mockStores";
import type { Category, Product, Store } from "@/types";

/**
 * Public symbolic product set selected by the project owner for the public UI.
 * Dates, prices, availability, and destinations remain exactly as authored in
 * the existing dataset. The demonstration-only terms are omitted from public
 * detail pages rather than replaced with invented conditions.
 */
export function getPublicFallbackProducts(): Product[] {
  return MOCK_PRODUCTS.map((product) => ({ ...product, terms: undefined, symbolicFallback: true }));
}

/** Categories and counts are derived from the existing public symbolic records.
 * Product availability remains an independent state shown on each product. */
export function getPublicFallbackCategories(): Category[] {
  const counts = new Map<string, number>();
  for (const product of MOCK_PRODUCTS) {
    counts.set(product.categoryId, (counts.get(product.categoryId) ?? 0) + 1);
  }

  return MOCK_CATEGORIES.map((category) => ({
    ...category,
    offerCount: counts.get(category.id) ?? 0,
  })).filter((category) => category.offerCount > 0);
}

/** Only expose store associations used by the symbolic products. */
export function getPublicFallbackStores(): Store[] {
  const productStoreIds = new Set(MOCK_PRODUCTS.map((product) => product.storeId));
  return MOCK_STORES.filter((store) => productStoreIds.has(store.id));
}
