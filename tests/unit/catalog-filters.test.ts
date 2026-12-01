import { describe, expect, it } from "vitest";

import {
  EMPTY_CATALOG_FILTERS,
  applyCatalogFilters,
  hasActiveFilters,
  sortCatalog,
} from "@/domain/products/catalog-filters";
import type { Product } from "@/types";

function makeProduct(overrides: Partial<Product> & { id: string }): Product {
  return {
    slug: overrides.id,
    name: `Produto ${overrides.id}`,
    description: "Descrição padrão",
    category: "Tecnologia",
    categoryId: "tech",
    store: "Amazon",
    storeId: "amazon",
    image: "/img.jpg",
    originalPrice: 100,
    currentPrice: 50,
    discountPercentage: 50,
    creditsRequired: 1,
    verified: true,
    featured: false,
    publishedAt: "2026-11-01T12:00:00Z",
    expiresAt: "2027-01-01T00:00:00Z",
    terms: "Termos padrão",
    ...overrides,
  };
}

const FIXTURES: Product[] = [
  makeProduct({
    id: "p-50",
    name: "Fone Bluetooth Estúdio",
    categoryId: "audio",
    storeId: "amazon",
    currentPrice: 50,
    discountPercentage: 25,
    creditsRequired: 1,
    featured: true,
    verified: true,
    publishedAt: "2026-11-10T10:00:00Z",
  }),
  makeProduct({
    id: "p-100",
    name: "Air Fryer Compacta",
    categoryId: "casa",
    storeId: "ml",
    store: "Mercado Livre",
    currentPrice: 100,
    discountPercentage: 40,
    creditsRequired: 2,
    featured: false,
    verified: false,
    publishedAt: "2026-11-20T10:00:00Z",
  }),
  makeProduct({
    id: "p-250",
    name: "Teclado Mecânico RGB",
    categoryId: "tech",
    storeId: "amazon",
    currentPrice: 250,
    discountPercentage: 15,
    creditsRequired: 2,
    featured: false,
    verified: true,
    publishedAt: "2026-11-05T10:00:00Z",
  }),
  makeProduct({
    id: "p-400",
    name: "Smartwatch Titânio",
    categoryId: "tech",
    storeId: "ml",
    store: "Mercado Livre",
    currentPrice: 400,
    discountPercentage: 50,
    creditsRequired: 2,
    featured: true,
    verified: true,
    publishedAt: "2026-11-25T10:00:00Z",
  }),
];

describe("catalog-filters", () => {
  it("detecta quando qualquer faceta está ativa", () => {
    expect(hasActiveFilters(EMPTY_CATALOG_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_CATALOG_FILTERS, term: "   " })).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_CATALOG_FILTERS, term: "fone" })).toBe(true);
    expect(hasActiveFilters({ ...EMPTY_CATALOG_FILTERS, verifiedOnly: true })).toBe(true);
    expect(hasActiveFilters({ ...EMPTY_CATALOG_FILTERS, minDiscount: 10 })).toBe(true);
  });

  it("respeita limites semiabertos das faixas de preço sem duplicar R$ 50, R$ 100 ou R$ 250", () => {
    const ate50 = applyCatalogFilters(FIXTURES, {
      ...EMPTY_CATALOG_FILTERS,
      priceRangeIds: ["ate-50"],
    });
    const de50a100 = applyCatalogFilters(FIXTURES, {
      ...EMPTY_CATALOG_FILTERS,
      priceRangeIds: ["50-100"],
    });
    const de100a250 = applyCatalogFilters(FIXTURES, {
      ...EMPTY_CATALOG_FILTERS,
      priceRangeIds: ["100-250"],
    });
    const acima250 = applyCatalogFilters(FIXTURES, {
      ...EMPTY_CATALOG_FILTERS,
      priceRangeIds: ["acima-250"],
    });

    expect(ate50.map((p) => p.id)).toEqual(["p-50"]);
    expect(de50a100.map((p) => p.id)).toEqual(["p-100"]);
    expect(de100a250.map((p) => p.id)).toEqual(["p-250"]);
    expect(acima250.map((p) => p.id)).toEqual(["p-400"]);
  });

  it("aplica OR dentro da faceta, AND entre facetas e busca sem acento com múltiplos tokens", () => {
    const filtered = applyCatalogFilters(FIXTURES, {
      ...EMPTY_CATALOG_FILTERS,
      term: "estudio amazon",
      categoryIds: ["audio", "casa"],
      verifiedOnly: true,
      minDiscount: 20,
    });

    expect(filtered.map((p) => p.id)).toEqual(["p-50"]);
  });

  it("ordena sem mutar o array original", () => {
    const snapshot = FIXTURES.map((p) => p.id);

    expect(sortCatalog(FIXTURES, "relevance").map((p) => p.id)).toEqual([
      "p-400",
      "p-50",
      "p-100",
      "p-250",
    ]);
    expect(sortCatalog(FIXTURES, "price-asc").map((p) => p.id)).toEqual([
      "p-50",
      "p-100",
      "p-250",
      "p-400",
    ]);
    expect(sortCatalog(FIXTURES, "price-desc").map((p) => p.id)).toEqual([
      "p-400",
      "p-250",
      "p-100",
      "p-50",
    ]);
    expect(sortCatalog(FIXTURES, "recent").map((p) => p.id)).toEqual([
      "p-400",
      "p-100",
      "p-50",
      "p-250",
    ]);
    expect(FIXTURES.map((p) => p.id)).toEqual(snapshot);
  });
});
