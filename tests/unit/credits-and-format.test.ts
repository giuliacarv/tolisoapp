import { describe, expect, it } from "vitest";

import { buildRedemptionPreview, getRemainingBalance } from "@/domain/credits/credit-rules";
import {
  calculateCreditsRequired,
  calculateDiscountPercentage,
  calculateSavings,
  formatUnavailableLabel,
} from "@/domain/products/product-rules";
import { formatBRL, formatCreditsLabel, formatDateBR } from "@/lib/format";

describe("product-rules & credit-rules", () => {
  it("calcula créditos com fronteira exata em R$ 50,00 e fallback seguro para entradas inválidas", () => {
    expect(calculateCreditsRequired(50)).toBe(1);
    expect(calculateCreditsRequired(50.004)).toBe(1);
    expect(calculateCreditsRequired(50.01)).toBe(2);
    expect(calculateCreditsRequired(-10)).toBe(1);
    expect(calculateCreditsRequired(Number.NaN)).toBe(1);
  });

  it("calcula desconto, economia e rótulos de indisponibilidade sem números negativos", () => {
    expect(calculateDiscountPercentage(200, 150)).toBe(25);
    expect(calculateDiscountPercentage(100, 120)).toBe(0);
    expect(calculateDiscountPercentage(0, 50)).toBe(0);

    expect(calculateSavings(200, 150)).toBe(50);
    expect(calculateSavings(100, 120)).toBe(0);

    expect(formatUnavailableLabel("expired")).toBe("Oferta expirada");
    expect(formatUnavailableLabel("unavailable")).toBe("Indisponível");
  });

  it("nunca gera saldo negativo na simulação de créditos", () => {
    expect(getRemainingBalance(10, 2)).toBe(8);
    expect(getRemainingBalance(1, 3)).toBe(0);

    const preview = buildRedemptionPreview({
      kind: "coupon",
      itemId: "c-1",
      title: "10% OFF",
      store: "Amazon",
      creditsRequired: 3,
      balance: 2,
    });

    expect(preview.balanceAfter).toBe(0);
    expect(preview.canRedeem).toBe(false);
  });
});

describe("format utilities", () => {
  it("formata moeda BRL, data pt-BR e pluralização de créditos", () => {
    expect(formatBRL(39.9)).toMatch(/R\$\s*39,90/);
    expect(formatBRL(Number.POSITIVE_INFINITY)).toBe("—");

    expect(formatDateBR("2026-08-31T15:00:00Z")).toBe("31/08/2026");
    expect(formatDateBR("invalida")).toBe("Data indisponível");

    expect(formatCreditsLabel(1)).toBe("1 crédito");
    expect(formatCreditsLabel(3)).toBe("3 créditos");
  });
});
