import { productPriceLabel } from "@/domain/products/price-label";
import { ArrowUpRight, ShieldCheck } from "lucide-react";

import { FavoriteButton } from "@/components/product/favorite-button";
import {
  getProductUnavailableReason,
  formatUnavailableLabel,
} from "@/domain/products/product-rules";

import { getProductRetailerLink } from "@/lib/catalog-links";
import { cn } from "@/lib/utils";
import { formatBRL } from "@/lib/format";
import type { Product } from "@/types";

export interface SolProductCardProps {
  product: Product;
  onDetails: (product: Product) => void;
  editorial?: boolean;
  hideDiscountBadge?: boolean;
}

/**
 * Cartão de oferta do tema Solaris: fotografia ampla, metadados contidos e
 * preço em destaque com acesso direto à loja.
 */
export function SolProductCard({
  product,
  onDetails,
  editorial = false,
  hideDiscountBadge = false,
}: SolProductCardProps) {
  const unavailable = getProductUnavailableReason(product);
  const retailerLink = getProductRetailerLink(product);
  return (
    <article
      className={cn(
        "sol-card sol-card-hover group/card flex h-full min-w-0 flex-col",
        editorial ? "overflow-hidden" : "sol-card-hover p-3",
      )}
    >
      <div
        className={cn(
          "group isolate relative aspect-[4/3] overflow-hidden bg-[var(--paper-soft)]",
          !editorial && "rounded-[1rem]",
        )}
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          decoding="async"
          width={640}
          height={480}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-premium)] motion-safe:group-hover:scale-[1.035]"
        />
        <button
          type="button"
          onClick={() => onDetails(product)}
          className="absolute inset-0 z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
          aria-label={`Ver detalhes de ${product.name}`}
        >
          {editorial ? (
            <span
              className="absolute bottom-3 right-3 grid size-11 place-items-center rounded-[0.8rem] border border-border/70 bg-card text-foreground shadow-sm"
              aria-hidden
            >
              <ArrowUpRight className="size-5" strokeWidth={1.7} />
            </span>
          ) : null}
        </button>
        {!hideDiscountBadge && !unavailable && product.discountPercentage > 0 ? (
          <span
            className={cn(
              "pointer-events-none absolute left-3 top-3 z-20 rounded-lg px-2.5 py-1.5 text-xs font-bold",
              editorial
                ? "bg-card text-foreground shadow-sm"
                : "bg-primary text-primary-foreground",
            )}
          >
            -{product.discountPercentage}%
          </span>
        ) : null}
        <FavoriteButton
          productId={product.id}
          productName={product.name}
          symbolicFallback={product.symbolicFallback}
          className="absolute right-3 top-3 z-30"
        />
      </div>

      <div className={cn("flex flex-1 flex-col", editorial ? "p-5 sm:p-6" : "px-2 pb-1 pt-4")}>
        <p className="flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
          {product.store}
          {product.verified && !unavailable ? (
            <ShieldCheck className="h-3.5 w-3.5 text-primary" strokeWidth={2.4} aria-hidden />
          ) : null}
        </p>
        {unavailable && !editorial ? (
          <p className="mt-2 text-xs font-semibold text-muted-foreground">
            {formatUnavailableLabel(unavailable)}
          </p>
        ) : null}
        <h3
          className={cn(
            "mt-2 line-clamp-2 font-semibold leading-snug tracking-[-0.025em] text-foreground",
            editorial ? "text-[1.05rem]" : "text-base",
          )}
        >
          {product.name}
        </h3>
        {!editorial ? (
          <>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{product.description}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              Confira preço e condições na loja antes de comprar.
            </p>
          </>
        ) : null}
        <div className={cn(editorial ? "mt-auto border-t border-border/70 pt-4" : "mt-4")}>
          <span>
            {(!editorial || !unavailable) &&
            product.priceMode !== "free" &&
            product.originalPrice > product.currentPrice ? (
              <span className="block text-xs text-muted-foreground line-through">
                {formatBRL(product.originalPrice)}
              </span>
            ) : null}
            <span
              className={cn(
                "block font-display font-semibold tracking-[-0.035em]",
                editorial ? "text-[1.8rem] tabular-nums" : "text-xl",
                editorial && unavailable ? "text-muted-foreground" : "text-foreground",
              )}
            >
              {productPriceLabel(product)}
            </span>
          </span>
        </div>

        {!unavailable && retailerLink ? (
          <a
            href={retailerLink.href}
            target="_blank"
            rel={retailerLink.rel}
            className="sol-pill mt-4 w-full text-sm"
          >
            {retailerLink.isAffiliate ? "Abrir na loja (link comissionado)" : "Abrir na loja"}
          </a>
        ) : (
          <button
            type="button"
            disabled
            className={cn(
              "sol-pill mt-4 w-full text-sm",
              "border border-border bg-secondary text-muted-foreground disabled:opacity-100",
            )}
          >
            {unavailable ? formatUnavailableLabel(unavailable) : "Link da loja indisponível"}
          </button>
        )}
      </div>
    </article>
  );
}

/** Esqueleto com a mesma silhueta do cartão (evita CLS). */
export function SolProductSkeleton() {
  return (
    <div className="sol-card p-3">
      <div className="aspect-[4/3] w-full animate-pulse rounded-[1rem] bg-secondary" />
      <div className="space-y-2 px-2 pb-2 pt-4">
        <div className="h-3 w-20 animate-pulse rounded-full bg-secondary" />
        <div className="h-4 w-full animate-pulse rounded-full bg-secondary" />
        <div className="h-4 w-2/3 animate-pulse rounded-full bg-secondary" />
        <div className="h-11 w-full animate-pulse rounded-full bg-secondary" />
      </div>
    </div>
  );
}
