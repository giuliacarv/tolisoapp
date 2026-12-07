import { describe, expect, it } from "vitest";

import {
  ACCOUNT_SECTIONS,
  ACTIVE_ACCOUNT_SECTIONS,
  PLANNED_ACCOUNT_SECTIONS,
  countPendingLocalImports,
  filterAndSortSavedProducts,
  getAccountInitials,
  getFirstName,
  parseAccountSection,
} from "../../src/domain/account-dashboard";
import type { Product } from "../../src/types";

function makeProduct(overrides: Partial<Product> & Pick<Product, "id" | "name">): Product {
  return {
    slug: overrides.id,
    description: "Descrição do produto",
    category: "Eletrônicos",
    categoryId: "cat-eletronicos",
    store: "Amazon",
    storeId: "store-amazon",
    originalPrice: 200,
    currentPrice: 150,
    discountPercentage: 25,
    image: "https://example.com/item.jpg",
    creditsRequired: 1,
    featured: false,
    verified: true,
    expiresAt: "2027-01-01T00:00:00Z",
    publishedAt: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}

describe("account dashboard sections", () => {
  it("separates active and planned sections cleanly with unique ids", () => {
    const ids = ACCOUNT_SECTIONS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ACCOUNT_SECTIONS.length);
    expect(ACTIVE_ACCOUNT_SECTIONS.length + PLANNED_ACCOUNT_SECTIONS.length).toBe(
      ACCOUNT_SECTIONS.length,
    );
    expect(ACTIVE_ACCOUNT_SECTIONS.every((s) => s.status === "active")).toBe(true);
    expect(PLANNED_ACCOUNT_SECTIONS.every((s) => s.status === "planned")).toBe(true);
  });

  it("parses valid section hashes and falls back safely to visao-geral", () => {
    expect(parseAccountSection("#favoritos")).toBe("favoritos");
    expect(parseAccountSection("  #ALERTAS  ")).toBe("alertas");
    expect(parseAccountSection("clube")).toBe("clube");
    expect(parseAccountSection("#desconhecido")).toBe("visao-geral");
    expect(parseAccountSection("")).toBe("visao-geral");
    expect(parseAccountSection(null)).toBe("visao-geral");
    expect(parseAccountSection("javascript:alert(1)")).toBe("visao-geral");
  });
});

describe("account identity helpers", () => {
  it("builds initials from full name, single name, email or fallback", () => {
    expect(getAccountInitials("Giulia Carvalho")).toBe("GC");
    expect(getAccountInitials("  Ágata   Maria   Souza ")).toBe("ÁS");
    expect(getAccountInitials("Ana")).toBe("AN");
    expect(getAccountInitials("   ", "cliente@example.com")).toBe("C");
    expect(getAccountInitials("", "")).toBe("TL");
  });

  it("extracts the first name cleanly", () => {
    expect(getFirstName("  Giulia Carvalho  ")).toBe("Giulia");
    expect(getFirstName("Maria")).toBe("Maria");
    expect(getFirstName("   ")).toBe("");
    expect(getFirstName(undefined)).toBe("");
  });
});

describe("countPendingLocalImports", () => {
  it("counts unique local ids not yet present in the account list", () => {
    expect(countPendingLocalImports(["p1", "p2", "p2", "p3", "  "], ["p1", "p4"])).toBe(2);
    expect(countPendingLocalImports(["p1", "p2"], ["p1", "p2"])).toBe(0);
    expect(countPendingLocalImports([], ["p1"])).toBe(0);
  });
});

describe("filterAndSortSavedProducts", () => {
  const fone = makeProduct({
    id: "p1",
    name: "Fone Bluetooth Estéreo",
    store: "Amazon",
    category: "Áudio",
    currentPrice: 120,
    originalPrice: 200,
    discountPercentage: 40,
  });
  const cafeteira = makeProduct({
    id: "p2",
    name: "Cafeteira Elétrica Inox",
    store: "Mercado Livre",
    category: "Casa",
    currentPrice: 89.9,
    originalPrice: 110,
    discountPercentage: 18,
  });
  const productsById = new Map<string, Product>([
    [fone.id, fone],
    [cafeteira.id, cafeteira],
  ]);

  it("preserves unavailable ids when no search term is applied", () => {
    const result = filterAndSortSavedProducts(["p1", "missing-id", "p2"], productsById);
    expect(result.map((entry) => entry.id)).toEqual(["p1", "missing-id", "p2"]);
    expect(result[1]?.product).toBeUndefined();
  });

  it("filters case-insensitively and accent-insensitively across product fields", () => {
    const byName = filterAndSortSavedProducts(["p1", "p2", "missing"], productsById, {
      term: "eletrica",
    });
    expect(byName.map((entry) => entry.id)).toEqual(["p2"]);

    const byStore = filterAndSortSavedProducts(["p1", "p2"], productsById, {
      term: "AMAZON",
    });
    expect(byStore.map((entry) => entry.id)).toEqual(["p1"]);
  });

  it("sorts by lowest_price and highest_discount with unavailable items last", () => {
    const byPrice = filterAndSortSavedProducts(["missing", "p1", "p2"], productsById, {
      sort: "lowest_price",
    });
    expect(byPrice.map((entry) => entry.id)).toEqual(["p2", "p1", "missing"]);

    const byDiscount = filterAndSortSavedProducts(["p2", "missing", "p1"], productsById, {
      sort: "highest_discount",
    });
    expect(byDiscount.map((entry) => entry.id)).toEqual(["p1", "p2", "missing"]);
  });
});
