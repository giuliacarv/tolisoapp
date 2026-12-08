import type { Product } from "@/types";
import { formatBRL } from "@/lib/format";
import { calculateDiscountPercentage } from "./product-rules";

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

/** Financial comparison for the homepage; never promote symbolic or unverified data. */
export function getHomeOfferSavings(
  product: Pick<
    Product,
    | "originalPrice"
    | "currentPrice"
    | "discountPercentage"
    | "priceMode"
    | "verified"
    | "symbolicFallback"
  >,
): { amount: number; percentage: number } | null {
  const { originalPrice, currentPrice, discountPercentage } = product;
  if (
    product.symbolicFallback ||
    !product.verified ||
    product.priceMode === "free" ||
    !Number.isFinite(originalPrice) ||
    !Number.isFinite(currentPrice) ||
    currentPrice <= 0 ||
    originalPrice <= currentPrice
  ) {
    return null;
  }
  const amount = (Math.round(originalPrice * 100) - Math.round(currentPrice * 100)) / 100;
  const percentage = calculateDiscountPercentage(originalPrice, currentPrice);
  if (amount <= 0 || percentage !== discountPercentage) return null;
  return { amount, percentage };
}
