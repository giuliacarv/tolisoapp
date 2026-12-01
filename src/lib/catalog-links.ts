import type { Product } from "@/types";

/** Resolve the configured retailer URL and mark only commissionable links as sponsored. */
export function getProductRetailerLink(product: Pick<Product, "destinationUrl" | "affiliateUrl">) {
  const href = product.affiliateUrl || product.destinationUrl;
  if (!href) return null;

  return {
    href,
    isAffiliate: Boolean(product.affiliateUrl),
    rel: product.affiliateUrl ? "noopener noreferrer sponsored" : "noopener noreferrer",
  } as const;
}
