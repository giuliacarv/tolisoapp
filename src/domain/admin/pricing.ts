/**
 * REGRAS DETERMINÍSTICAS DE PREÇO E DESCONTO (EM CENTAVOS INTEIROS)
 * ---------------------------------------------------------------------------
 * Nunca inventa preço de referência para exibir percentual de desconto.
 * Toda aritmética monetária ocorre em centavos inteiros.
 */

export interface DeterministicDiscountResult {
  readonly currentCents: number;
  readonly originalCents: number | null;
  readonly savingsCents: number;
  readonly discountPercentage: number;
  readonly hasValidReferencePrice: boolean;
}

export function brlToCents(value: number | null | undefined): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  return Math.round(value * 100);
}

export function centsToBrl(cents: number): number {
  return Math.round(cents) / 100;
}

export function formatCentsBRL(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(centsToBrl(cents));
}

export function calculateDeterministicDiscount(
  originalPrice: number | null | undefined,
  currentPrice: number | null | undefined,
  priceMode: "paid" | "free" = "paid",
): DeterministicDiscountResult | null {
  const currentCents = priceMode === "free" ? 0 : brlToCents(currentPrice);
  if (currentCents === null || currentCents < 0) return null;
  if (priceMode === "paid" && currentCents === 0) return null;

  const originalCents = brlToCents(originalPrice);
  const hasValidReferencePrice =
    originalCents !== null && originalCents > currentCents && originalCents > 0;

  if (!hasValidReferencePrice) {
    return {
      currentCents,
      originalCents: originalCents !== null && originalCents >= currentCents ? originalCents : null,
      savingsCents: 0,
      discountPercentage: 0,
      hasValidReferencePrice: false,
    };
  }

  const savingsCents = originalCents - currentCents;
  const discountPercentage = Math.round((savingsCents / originalCents) * 100);

  return {
    currentCents,
    originalCents,
    savingsCents,
    discountPercentage,
    hasValidReferencePrice: true,
  };
}

/**
 * Interpreta valores monetários em formato brasileiro ou internacional de forma determinística.
 * Exemplos aceitos: "R$ 1.299,90", "149,90", "149.90", "1.200", "299".
 */
export function parseBrazilianPriceString(raw: string | number | null | undefined): number | null {
  if (typeof raw === "number") {
    if (!Number.isFinite(raw) || raw < 0 || raw > 9_999_999.99) return null;
    return Math.round(raw * 100) / 100;
  }
  if (typeof raw !== "string") return null;

  const cleaned = raw.replace(/R\$/gi, "").replace(/BRL/gi, "").replace(/\s+/g, "").trim();

  if (!cleaned) return null;

  // Padrão brasileiro com vírgula decimal: 1.299,90 ou 149,90
  if (/^\d{1,3}(?:\.\d{3})*,\d{1,2}$/.test(cleaned) || /^\d+,\d{1,2}$/.test(cleaned)) {
    const normalized = cleaned.replace(/\./g, "").replace(",", ".");
    const parsed = Number(normalized);
    return Number.isFinite(parsed) && parsed >= 0 && parsed <= 9_999_999.99
      ? Math.round(parsed * 100) / 100
      : null;
  }

  // Padrão internacional com ponto decimal: 1,299.90 ou 149.90
  if (/^\d{1,3}(?:,\d{3})*\.\d{1,2}$/.test(cleaned) || /^\d+\.\d{1,2}$/.test(cleaned)) {
    const normalized = cleaned.replace(/,/g, "");
    const parsed = Number(normalized);
    return Number.isFinite(parsed) && parsed >= 0 && parsed <= 9_999_999.99
      ? Math.round(parsed * 100) / 100
      : null;
  }

  // Inteiro com separador de milhar BR: 1.299
  if (/^\d{1,3}(?:\.\d{3})+$/.test(cleaned)) {
    const parsed = Number(cleaned.replace(/\./g, ""));
    return Number.isFinite(parsed) && parsed >= 0 && parsed <= 9_999_999.99 ? parsed : null;
  }

  // Inteiro puro: 299
  if (/^\d{1,7}$/.test(cleaned)) {
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) && parsed >= 0 && parsed <= 9_999_999.99 ? parsed : null;
  }

  return null;
}
