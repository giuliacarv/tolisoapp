import { getHomeOfferSavings, productPriceLabel } from "@/domain/products/price-label";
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
  onDetails: (product: Product, trigger?: HTMLElement) => void;
  editorial?: boolean;
  hideDiscountBadge?: boolean;
  compact?: boolean;
  homePremium?: boolean;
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
  compact = false,
  homePremium = false,
}: SolProductCardProps) {
  const unavailable = getProductUnavailableReason(product);
  const retailerLink = getProductRetailerLink(product);
  const savings = homePremium && !unavailable && retailerLink ? getHomeOfferSavings(product) : null;
  const verified = !unavailable && product.verified && !product.symbolicFallback;

  if (homePremium) {
    return (
      <article className="group/card flex h-full min-w-0 flex-col overflow-hidden rounded-[var(--radius-card)] border border-border bg-card transition-colors duration-300 hover:border-primary/35">
        <div className="relative isolate aspect-[4/3] overflow-hidden border-b border-border/60 bg-[var(--paper-soft)]">
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              decoding="async"
              width={640}
              height={480}
              className="absolute inset-0 h-full w-full object-contain p-3 motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover/card:scale-[1.03]"
            />
          ) : null}
          <button
            type="button"
            onClick={(event) => onDetails(product, event.currentTarget)}
            className="absolute inset-0 z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
            aria-label={`Ver detalhes de ${product.name}`}
          />
          {!hideDiscountBadge && savings && savings.percentage > 0 ? (
            <span className="pointer-events-none absolute left-3 top-3 z-20 rounded-[var(--radius-control)] bg-primary px-3 py-2 text-sm font-semibold tabular-nums text-primary-foreground">
              -{savings.percentage}%
            </span>
          ) : null}
          <FavoriteButton
            productId={product.id}
            productName={product.name}
            symbolicFallback={product.symbolicFallback}
            className="absolute right-3 top-3 z-30"
          />
        </div>
        <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <p className="truncate text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {product.store}
            </p>
            {verified ? (
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-saving">
                <ShieldCheck className="size-3.5" aria-hidden />
                Verificada
              </span>
            ) : null}
          </div>
          <h3 className="mt-2 line-clamp-2 min-h-[2.5em] text-base font-semibold leading-snug text-foreground">
            {product.name}
          </h3>
          <div className="mt-auto pt-4">
            <div className="border-t border-border/70 pt-3">
              {savings ? (
                <p className="text-xs text-muted-foreground">
                  De <span className="line-through">{formatBRL(product.originalPrice)}</span>
                </p>
              ) : unavailable ? (
                <p className="text-xs text-muted-foreground">Último preço informado</p>
              ) : null}
              <p
                className={cn(
                  "break-words font-display text-[1.75rem] font-semibold leading-tight tracking-[-0.045em] tabular-nums",
                  unavailable ? "text-muted-foreground" : "text-foreground",
                )}
              >
                {productPriceLabel(product)}
              </p>
              {savings ? (
                <p className="mt-1 text-sm font-semibold leading-snug text-saving">
                  {formatBRL(savings.amount)} a menos na compra
                </p>
              ) : null}
              {!unavailable && !product.symbolicFallback && product.terms ? (
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {product.terms}
                </p>
              ) : null}
            </div>
            {!unavailable && retailerLink ? (
              <a
                href={retailerLink.href}
                target="_blank"
                rel={retailerLink.rel}
                className="sol-pill mt-4 w-full text-center text-sm motion-reduce:transform-none motion-reduce:transition-none"
              >
                <span>
                  {retailerLink.isAffiliate
                    ? "Abrir na loja (link comissionado)"
                    : "Ver oferta na loja"}
                </span>
                <ArrowUpRight className="size-4 shrink-0" aria-hidden />
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="mt-4 flex min-h-12 w-full items-center justify-center rounded-[var(--radius-control)] border border-border bg-secondary px-3 text-center text-sm font-medium text-muted-foreground"
              >
                {unavailable ? formatUnavailableLabel(unavailable) : "Link da loja indisponível"}
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className={cn(
        "group/card flex h-full min-w-0 flex-col",
        compact
          ? "transition-transform duration-300 ease-[var(--ease-premium)] hover:-translate-y-0.5"
          : "sol-card sol-card-hover",
        editorial ? "overflow-hidden" : compact ? "" : "p-3",
      )}
    >
      <div
        className={cn(
          "group isolate relative overflow-hidden transition-[background-color,box-shadow] duration-500",
          compact
            ? "aspect-square rounded-[1.15rem] bg-[var(--paper-soft)] group-hover/card:shadow-soft"
            : "aspect-[4/3] bg-[var(--paper-soft)]",
          !editorial && !compact && "rounded-[1rem]",
        )}
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          decoding="async"
          width={640}
          height={480}
          className={cn(
            "absolute inset-0 h-full w-full transition-transform duration-700 ease-[var(--ease-premium)] motion-safe:group-hover:scale-[1.04]",
            compact ? "object-contain p-3" : "object-cover",
          )}
        />
        <button
          type="button"
          onClick={(event) => onDetails(product, event.currentTarget)}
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
              "pointer-events-none absolute z-20 font-bold",
              compact
                ? "left-2 top-2 rounded-full bg-secondary px-2 py-1 text-[0.62rem] text-foreground"
                : "left-3 top-3 rounded-lg px-2.5 py-1.5 text-xs",
              !compact &&
                (editorial
                  ? "bg-card text-foreground shadow-sm"
                  : "bg-primary text-primary-foreground"),
            )}
          >
            -{product.discountPercentage}%
          </span>
        ) : null}
        <FavoriteButton
          productId={product.id}
          productName={product.name}
          symbolicFallback={product.symbolicFallback}
          className={cn(
            "absolute right-3 top-3 z-30",
            compact && "right-2.5 top-2.5 border-transparent bg-card/85 shadow-sm hover:bg-card",
          )}
        />
      </div>

      <div
        className={cn(
          "flex flex-1 flex-col",
          editorial ? "p-5 sm:p-6" : compact ? "pb-1 pt-2.5" : "px-2 pb-1 pt-4",
        )}
      >
        {compact && unavailable ? (
          <p className="mb-1.5 flex min-h-4 items-center gap-1.5 text-[0.68rem] font-medium text-muted-foreground">
            <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-muted-foreground/65" />
            {formatUnavailableLabel(unavailable)}
          </p>
        ) : !compact ? (
          <p className="flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
            {product.store}
            {product.verified && !unavailable ? (
              <ShieldCheck className="h-3.5 w-3.5 text-primary" strokeWidth={2.4} aria-hidden />
            ) : null}
          </p>
        ) : null}
        {unavailable && !editorial && !compact ? (
          <p className="mt-2 text-xs font-semibold text-muted-foreground">
            {formatUnavailableLabel(unavailable)}
          </p>
        ) : null}
        <h3
          className={cn(
            "line-clamp-2 font-semibold leading-snug tracking-[-0.025em] text-foreground",
            editorial
              ? "mt-2 text-[1.05rem]"
              : compact
                ? "mt-0 text-[0.78rem] leading-tight tracking-[-0.01em]"
                : "mt-2 text-base",
          )}
        >
          {product.name}
        </h3>
        {!editorial && !compact ? (
          <>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{product.description}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              Confira preço e condições na loja antes de comprar.
            </p>
          </>
        ) : null}
        <div
          className={cn(
            editorial
              ? "mt-auto border-t border-border/70 pt-4"
              : compact
                ? "mt-auto pt-3"
                : "mt-4",
          )}
        >
          <span className={cn(compact && "flex flex-wrap items-baseline gap-x-2 gap-y-1")}>
            {(!editorial || !unavailable) &&
            product.priceMode !== "free" &&
            product.originalPrice > product.currentPrice ? (
              <span
                className={cn(
                  "block text-xs text-muted-foreground line-through",
                  compact && "text-xs",
                )}
              >
                {formatBRL(product.originalPrice)}
              </span>
            ) : null}
            <span
              className={cn(
                "block font-display font-semibold tracking-[-0.035em]",
                editorial
                  ? "text-[1.8rem] tabular-nums"
                  : compact
                    ? "text-sm leading-none tracking-[-0.01em]"
                    : "text-xl",
                editorial && unavailable ? "text-muted-foreground" : "text-foreground",
              )}
            >
              {productPriceLabel(product)}
            </span>
          </span>
        </div>

        {compact ? (
          <p className="mt-2 truncate text-xs text-muted-foreground">{product.store}</p>
        ) : null}

        {!compact && !unavailable && retailerLink ? (
          <a
            href={retailerLink.href}
            target="_blank"
            rel={retailerLink.rel}
            className="sol-pill mt-4 w-full text-sm"
          >
            {retailerLink.isAffiliate ? "Abrir na loja (link comissionado)" : "Abrir na loja"}
          </a>
        ) : !compact ? (
          <button
            type="button"
            disabled
            className="sol-pill mt-4 w-full text-sm border border-border bg-secondary text-muted-foreground disabled:opacity-100"
          >
            {unavailable ? formatUnavailableLabel(unavailable) : "Link da loja indisponível"}
          </button>
        ) : null}
      </div>
    </article>
  );
}

/** Esqueleto com a mesma silhueta do cartão (evita CLS). */
export function SolProductSkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div className={cn("flex min-w-0 flex-col", !compact && "sol-card p-3")}>
      <div
        className={cn(
          "w-full animate-pulse rounded-[1.15rem] bg-secondary",
          compact ? "aspect-square" : "aspect-[4/3]",
        )}
      />
      <div className={cn("space-y-2", compact ? "pt-2.5" : "px-2 pb-2 pt-4")}>
        <div className="h-3 w-20 animate-pulse rounded-full bg-secondary" />
        <div className="h-4 w-full animate-pulse rounded-full bg-secondary" />
        {!compact ? <div className="h-4 w-2/3 animate-pulse rounded-full bg-secondary" /> : null}
        <div
          className={cn(
            "animate-pulse rounded-full bg-secondary",
            compact ? "h-4 w-1/2" : "h-11 w-full",
          )}
        />
      </div>
    </div>
  );
}
