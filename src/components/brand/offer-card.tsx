import { Link } from "@tanstack/react-router";
import { Check, Clock, Heart } from "lucide-react";

import { productPriceLabel } from "@/domain/products/price-label";
import {
  calculateSavings,
  formatUnavailableLabel,
  getProductUnavailableReason,
} from "@/domain/products/product-rules";
import { useFavorites } from "@/hooks/use-favorites";
import { getProductRetailerLink } from "@/lib/catalog-links";
import { formatBRL } from "@/lib/format";
import { endingLabel } from "@/lib/relative-date";
import { cn } from "@/lib/utils";
import type { Product } from "@/types";

import { Cost, StoreLogo } from "./parts";
import { useRedeem } from "./redeem-context";

/** Ilustrações ficam centralizadas; fotos preenchem o quadro. */
const isIllustration = (src: string) => /\.svg($|\?)|image\/svg/.test(src);

/** Card de oferta (.of2). */
export function OfferCard({
  product,
  onDetails,
  layout = "grid",
}: {
  product: Product;
  onDetails?: (product: Product, trigger?: HTMLElement) => void;
  /** `list` = card horizontal para a densidade de 1 coluna. */
  layout?: "grid" | "list";
}) {
  const favorites = useFavorites();
  const { redeemProduct } = useRedeem();
  const saved = favorites.isFavorite(product.id);
  const unavailable = getProductUnavailableReason(product);
  const link = getProductRetailerLink(product);
  const savings = unavailable ? 0 : calculateSavings(product.originalPrice, product.currentPrice);
  const ending = unavailable ? null : endingLabel(product.expiresAt);
  const favoriteLabel = saved
    ? `Remover ${product.name} dos favoritos`
    : `Adicionar ${product.name} aos favoritos`;

  return (
    <article className={cn("of2 h-full min-w-0", layout === "list" && "of2--list")}>
      <div className="of2__media overflow-hidden">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className={cn(
              !isIllustration(product.image) && "!h-full !w-full object-cover",
              unavailable && "opacity-60 grayscale",
            )}
          />
        ) : null}
        {onDetails ? (
          <button
            type="button"
            className="absolute inset-0 cursor-pointer rounded-[18px] border-0 bg-transparent"
            aria-label={`Ver detalhes de ${product.name}`}
            onClick={(event) => onDetails(product, event.currentTarget)}
          />
        ) : null}
        {!unavailable && product.discountPercentage > 0 ? (
          <span className="of2__off pointer-events-none">-{product.discountPercentage}%</span>
        ) : null}
        <button
          type="button"
          className="of2__save"
          aria-pressed={saved}
          aria-label={favoriteLabel}
          title={favoriteLabel}
          disabled={favorites.isPending}
          onClick={() => favorites.toggleFavorite(product.id, product.symbolicFallback)}
        >
          <Heart className="size-5" fill={saved ? "currentColor" : "none"} aria-hidden />
        </button>
        {ending ? (
          <span className="of2__hot pointer-events-none">
            <Clock className="size-3" aria-hidden /> {ending}
          </span>
        ) : null}
      </div>
      <div className="of2__body">
        <span className="of2__store">
          <StoreLogo store={product.store} />
          {!unavailable && product.verified && !product.symbolicFallback ? (
            <>
              <Check className="size-3.5" aria-hidden /> verificada
            </>
          ) : null}
        </span>
        <h3 className="of2__title">
          <Link
            to="/ofertas/$slug"
            params={{ slug: product.slug }}
            className="text-inherit no-underline"
          >
            {product.name}
          </Link>
        </h3>
        <div className="of2__price">
          <span className={cn("of2__new", unavailable && "!text-[var(--ink-soft)]")}>
            {productPriceLabel(product)}
          </span>
          <span className="of2__sub">
            {product.priceMode !== "free" && product.originalPrice > product.currentPrice ? (
              <span className="of2__old">{formatBRL(product.originalPrice)}</span>
            ) : null}
            {savings > 0 ? <span className="of2__eco">Economize {formatBRL(savings)}</span> : null}
          </span>
        </div>
      </div>
      <div className="of2__actions">
        {unavailable || !link ? (
          <button
            type="button"
            disabled
            className="btn-res !cursor-not-allowed !whitespace-normal !bg-[var(--tint)] !text-[var(--ink-soft)]"
          >
            {unavailable ? formatUnavailableLabel(unavailable) : "Link da loja indisponível"}
          </button>
        ) : (
          <button type="button" className="btn-res" onClick={() => redeemProduct(product)}>
            Resgatar <Cost value={product.creditsRequired} />
          </button>
        )}
      </div>
    </article>
  );
}

export function OfferSkeleton({ layout = "grid" }: { layout?: "grid" | "list" }) {
  return (
    <div className={cn("of2 h-full", layout === "list" && "of2--list")} aria-hidden="true">
      <div className="of2__media animate-pulse" />
      <div className="of2__body gap-2">
        <div className="h-4 w-16 animate-pulse rounded-full bg-[var(--tint)]" />
        <div className="h-9 w-full animate-pulse rounded-xl bg-[var(--tint)]" />
        <div className="h-7 w-24 animate-pulse rounded-full bg-[var(--tint)]" />
      </div>
      <div className="of2__actions">
        <div className="h-[46px] w-full animate-pulse rounded-full bg-[var(--tint)]" />
      </div>
    </div>
  );
}
