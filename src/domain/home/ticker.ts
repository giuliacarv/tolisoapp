import type { Product } from "@/types";

/** Configuração pública da faixa animada da home (subconjunto seguro das configurações do admin). */
export interface HomeTickerConfig {
  readonly mode: "recent" | "custom";
  readonly text: string;
}

export const DEFAULT_HOME_TICKER: HomeTickerConfig = { mode: "recent", text: "" };

const FALLBACK_PHRASES = ["Todo mundo fica liso", "Só não precisa pagar caro"];

/** Nome curto de vitrine: até 4 palavras, sem cortar no meio de uma palavra. */
function shortName(name: string) {
  return name.split(/\s+/).slice(0, 4).join(" ");
}

/**
 * Frases da faixa. No modo `custom` a frase do admin pode trazer vários trechos separados
 * por `|`. No modo padrão entram os produtos publicados mais recentes.
 */
export function resolveTickerPhrases(
  config: HomeTickerConfig,
  products: readonly Product[],
  isAvailable: (product: Product) => boolean,
): string[] {
  if (config.mode === "custom") {
    const custom = config.text
      .split("|")
      .map((part) => part.trim())
      .filter(Boolean);
    if (custom.length) return custom;
  }

  const recent = products
    .filter(isAvailable)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .slice(0, 8)
    .map((product) =>
      product.discountPercentage > 0
        ? `${shortName(product.name)} -${product.discountPercentage}%`
        : shortName(product.name),
    );
  return recent.length ? recent : FALLBACK_PHRASES;
}

export function parseHomeTickerConfig(raw: unknown): HomeTickerConfig {
  if (!raw || typeof raw !== "object") return DEFAULT_HOME_TICKER;
  const value = raw as { tickerMode?: unknown; tickerText?: unknown };
  const text = typeof value.tickerText === "string" ? value.tickerText.trim().slice(0, 160) : "";
  return value.tickerMode === "custom" && text ? { mode: "custom", text } : DEFAULT_HOME_TICKER;
}
