import type { Product } from "@/types";
import { formatBRL } from "@/lib/format";

export function productPriceLabel(
  product: Pick<Product, "currentPrice" | "priceMode" | "freeOfferKind">,
): string {
  if (product.priceMode !== "free") return formatBRL(product.currentPrice);
  switch (product.freeOfferKind) {
    case "free_trial":
      return "Teste grátis";
    case "freemium":
      return "Plano gratuito";
    case "free_with_subscription":
      return "Incluso na assinatura";
    case "free_forever":
      return "Gratuito";
    default:
      return "Confira as condições";
  }
}
