import { describe, expect, it } from "vitest";

import { generateCatalogSql } from "@/lib/catalog-sql";
import {
  validateCatalogManifest,
  type CatalogManifestValidationOptions,
} from "@/domain/catalog-manifest";

const NOW = new Date("2026-12-01T12:00:00.000Z");
const FRESH_CHECK = "2026-12-01T10:00:00.000Z";
const EXPIRY = "2026-12-10T23:59:59.000Z";

const validProduct = {
  id: "prd_fixture_001",
  slug: "produto-fixture",
  name: "Produto de teste para SQL",
  description: "Cancelamento de ruído.",
  image_url: "https://images.example.org/product.jpg",
  store_id: "str_amazon",
  category_id: "eletronicos",
  original_price: 399.9,
  current_price: 299.9,
  source_url: "https://www.amazon.com.br/dp/B000000001",
  destination_url: "https://www.amazon.com.br/dp/B000000001",
  expires_at: EXPIRY,
  verified_at: FRESH_CHECK,
  featured: false,
  available: true,
  gallery: [],
  highlights: [],
  terms: "Confira vendedor e frete na loja.",
};

const validCoupon = {
  id: "cpn_fixture_001",
  slug: "cupom-fixture",
  store_id: "str_mercado_livre",
  title: "Cupom de teste",
  description: "Consulte as condições na loja.",
  discount_type: "percentage",
  discount_value: 10,
  minimum_purchase: null,
  source_url: "https://www.mercadolivre.com.br/ofertas",
  destination_url: "https://www.mercadolivre.com.br/ofertas",
  expires_at: EXPIRY,
  validated_at: FRESH_CHECK,
  terms: "Não cumulativo.",
};

function requireValidManifest(input: unknown, options: CatalogManifestValidationOptions = {}) {
  const result = validateCatalogManifest(input, options);
  if (result.kind === "invalid") throw new Error(result.errors.join("\n"));
  return result.manifest;
}

describe("manifesto editorial do catálogo", () => {
  it("mantém itens sem verificação em rascunho", () => {
    const result = validateCatalogManifest(
      { products: [{ ...validProduct, verified_at: null }] },
      { now: NOW },
    );

    expect(result.kind).toBe("valid");
    if (result.kind === "valid") {
      expect(result.manifest.products[0]?.verified_at).toBeNull();
    }
  });

  it.each([
    [
      "verificação antiga",
      { verified_at: "2026-11-20T10:00:00.000Z" },
      "precisa ser verificado novamente",
    ],
    [
      "oferta expirada",
      { expires_at: "2026-12-01T11:59:59.000Z" },
      "expires_at precisa estar no futuro",
    ],
  ] as const)("bloqueia publicação com %s", (_label, changes, expectedError) => {
    const result = validateCatalogManifest(
      { products: [{ ...validProduct, ...changes }] },
      { publish: true, now: NOW },
    );

    expect(result.kind).toBe("invalid");
    if (result.kind === "invalid") {
      expect(result.errors.join(" ")).toContain(expectedError);
    }
  });

  it.each([
    "https://amazon.com.br.evil.example/item",
    "https://www.amazon.com.br/dp/B000000001?tag=affiliate",
    "https://www.amazon.com.br/dp/B000000001#reviews",
  ])("recusa destino inválido da loja: %s", (destinationUrl) => {
    const result = validateCatalogManifest(
      {
        products: [{ ...validProduct, destination_url: destinationUrl }],
      },
      { now: NOW },
    );

    expect(result.kind).toBe("invalid");
    if (result.kind === "invalid") {
      expect(result.errors.some((error) => error.startsWith("products.0.destination_url"))).toBe(
        true,
      );
    }
  });

  it("recusa fonte fora do domínio da loja", () => {
    const result = validateCatalogManifest(
      {
        products: [
          {
            ...validProduct,
            source_url: "https://amazon.com.br.evil.example/item",
          },
        ],
      },
      { now: NOW },
    );

    expect(result.kind).toBe("invalid");
    if (result.kind === "invalid") {
      expect(result.errors.some((error) => error.startsWith("products.0.source_url"))).toBe(true);
    }
  });

  it("recusa preço atual maior que o preço original", () => {
    const result = validateCatalogManifest(
      {
        products: [{ ...validProduct, original_price: 100, current_price: 120 }],
      },
      { now: NOW },
    );

    expect(result.kind).toBe("invalid");
    if (result.kind === "invalid") {
      expect(result.errors.some((error) => error.startsWith("products.0.original_price"))).toBe(
        true,
      );
    }
  });

  it("recusa valor que o banco arredondaria ao gravar", () => {
    const result = validateCatalogManifest(
      {
        products: [{ ...validProduct, original_price: 399.999 }],
      },
      { now: NOW },
    );

    expect(result.kind).toBe("invalid");
    if (result.kind === "invalid") {
      expect(result.errors.join(" ")).toContain("duas casas decimais");
    }
  });

  it("recusa código completo de cupom fora do contrato público", () => {
    const result = validateCatalogManifest(
      {
        coupons: [{ ...validCoupon, code: "NAO-PUBLICAR" }],
      },
      { now: NOW },
    );

    expect(result.kind).toBe("invalid");
    if (result.kind === "invalid") {
      expect(result.errors.join(" ")).toContain("code");
    }
  });

  it("exige validação antes de publicar um cupom", () => {
    const result = validateCatalogManifest(
      { coupons: [{ ...validCoupon, validated_at: null }] },
      { publish: true, now: NOW },
    );

    expect(result.kind).toBe("invalid");
    if (result.kind === "invalid") {
      expect(result.errors.some((error) => error.startsWith("coupons.0"))).toBe(true);
    }
  });

  it.each([
    ["percentual acima de 100", { ...validCoupon, discount_value: 101 }],
    ["desconto fixo sem valor", { ...validCoupon, discount_type: "fixed", discount_value: 0 }],
  ] as const)("recusa cupom com %s", (_label, coupon) => {
    const result = validateCatalogManifest({ coupons: [coupon] }, { now: NOW });

    expect(result.kind).toBe("invalid");
    if (result.kind === "invalid") {
      expect(result.errors.some((error) => error.startsWith("coupons.0.discount_value"))).toBe(
        true,
      );
    }
  });

  it.each([
    ["id", { ...validProduct, id: validProduct.id, slug: "fone-sem-fio-outro" }],
    ["slug", { ...validProduct, id: "prd_other_002", slug: validProduct.slug }],
  ] as const)("recusa %s duplicado antes de gerar o SQL", (field, duplicateProduct) => {
    const result = validateCatalogManifest(
      {
        products: [validProduct, duplicateProduct],
      },
      { now: NOW },
    );

    expect(result.kind).toBe("invalid");
    if (result.kind === "invalid") {
      expect(result.errors.some((error) => error.startsWith("products.1." + field))).toBe(true);
    }
  });

  it("impede a publicação de produto indisponível", () => {
    const result = validateCatalogManifest(
      {
        products: [{ ...validProduct, available: false }],
      },
      { publish: true, now: NOW },
    );

    expect(result.kind).toBe("invalid");
    if (result.kind === "invalid") {
      expect(result.errors.join(" ")).toContain("não pode ser publicado");
    }
  });

  it("emite atualização explícita e carimbo de revisão no modo upsert", () => {
    const manifest = requireValidManifest({ products: [validProduct] }, { now: NOW });
    const sql = generateCatalogSql(manifest, { upsert: true, now: NOW });

    expect(sql).toContain("ON CONFLICT (id) DO UPDATE SET");
    expect(sql).toContain("updated_at = now()");
  });

  it("gera SQL publicado com verificação e links diretos", () => {
    const manifest = requireValidManifest(
      { products: [validProduct], coupons: [validCoupon] },
      { publish: true, now: NOW },
    );
    const sql = generateCatalogSql(manifest, { publish: true, now: NOW });

    expect(sql).toContain("BEGIN;");
    expect(sql).toContain("'2026-12-01T12:00:00.000Z'::timestamptz");
    expect(sql).toContain("'published'");
    expect(sql).toContain(
      "E'https://www.amazon.com.br/dp/B000000001', E'https://www.amazon.com.br/dp/B000000001', NULL, false, true, E'published'",
    );
    expect(sql).toContain("COMMIT;");
  });

  it("escapa aspas e barras sem transformar conteúdo em instrução SQL", () => {
    const name = "Fone d'água \\ edição; DROP TABLE public.products;--";
    const manifest = requireValidManifest({ products: [{ ...validProduct, name }] }, { now: NOW });
    const sql = generateCatalogSql(manifest, { now: NOW });

    expect(sql).toContain("E'Fone d\\'água \\\\ edição; DROP TABLE public.products;--'");
  });
});
