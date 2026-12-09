import { Cost } from "@/components/brand/parts";
import { useRedeem } from "@/components/brand/redeem-context";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, BadgeCheck, Clock, ExternalLink, Info } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { productPriceLabel } from "@/domain/products/price-label";
import {
  calculateSavings,
  formatUnavailableLabel,
  getProductUnavailableReason,
} from "@/domain/products/product-rules";
import { formatBRL } from "@/lib/format";
import { getProductRetailerLink } from "@/lib/catalog-links";
import { endingLabel } from "@/lib/relative-date";
import { getRetailerSearchLinks } from "@/lib/retailer-search";
import { cn } from "@/lib/utils";
import type { Product } from "@/types";

/** Ilustrações ficam centralizadas; fotos preenchem o quadro. */
const isIllustration = (src: string) => /\.svg($|\?)|image\/svg/.test(src);

/**
 * Bottom sheet no celular; no desktop um painel largo em duas colunas (imagem | decisão),
 * com no máximo 88% da altura da tela e rolagem interna só se precisar.
 */
const CONTENT =
  "tl theme-solaris fixed inset-x-0 bottom-0 top-auto grid max-h-[92dvh] w-full max-w-none translate-x-0 translate-y-0 gap-0 overflow-y-auto overscroll-contain rounded-t-[2rem] border-0 bg-[var(--surface)] p-0 text-[var(--ink)] shadow-float md:inset-x-auto md:bottom-auto md:left-1/2 md:top-1/2 md:max-h-[88dvh] md:w-[min(92vw,84rem)] lg:w-[min(88vw,84rem)] md:-translate-x-1/2 md:-translate-y-1/2 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:overflow-hidden md:rounded-[2.25rem]";

export interface ProductDetailsModalProps {
  product: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocusTo: HTMLElement | null;
}

/**
 * Modal de detalhes da oferta, aberto ao clicar no card.
 * Acessibilidade (Escape, foco preso, bloqueio de rolagem de fundo) vem do Radix Dialog.
 */
export function ProductDetailsModal({
  product,
  open,
  onOpenChange,
  returnFocusTo,
}: ProductDetailsModalProps) {
  const { redeemProduct } = useRedeem();
  if (!product) return null;

  const unavailable = getProductUnavailableReason(product);
  const retailerLink = getProductRetailerLink(product);
  const searchLinks = getRetailerSearchLinks(product.name);
  const savings = unavailable ? 0 : calculateSavings(product.originalPrice, product.currentPrice);
  const ending = unavailable ? null : endingLabel(product.expiresAt);
  const verified = product.verified && !unavailable && !product.symbolicFallback;
  const description =
    product.description && product.description.trim() !== product.name.trim()
      ? product.description
      : null;
  const hasOldPrice = product.priceMode !== "free" && product.originalPrice > product.currentPrice;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={CONTENT}
        onCloseAutoFocus={(event) => {
          if (!returnFocusTo?.isConnected) return;
          event.preventDefault();
          returnFocusTo.focus({ preventScroll: true });
        }}
      >
        {/* Coluna da imagem: quadro fixo, sem salto de layout ao abrir. */}
        <div className="relative m-2 grid aspect-[4/3] place-items-center overflow-hidden rounded-[1.6rem] bg-[var(--tint)] md:m-3 md:aspect-auto md:min-h-[26rem]">
          <img
            src={product.image}
            alt={`Foto ilustrativa: ${product.name}`}
            loading="lazy"
            decoding="async"
            width={800}
            height={600}
            className={cn(
              isIllustration(product.image)
                ? "h-auto w-[62%] max-w-[26rem]"
                : "h-full w-full object-cover",
              unavailable && "opacity-60 grayscale",
            )}
          />
          {!unavailable && product.discountPercentage > 0 ? (
            <span className="tl-sticker !absolute left-4 top-4 md:left-6 md:top-6 md:!size-[88px] md:!text-[26px]">
              <span>-{product.discountPercentage}%</span>
            </span>
          ) : null}
          {ending ? (
            <span className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)] px-3 py-1.5 text-xs font-bold md:bottom-6 md:left-6">
              <Clock className="size-3.5" aria-hidden /> {ending}
            </span>
          ) : null}
        </div>

        {/* Coluna de decisão. */}
        <div className="flex min-h-0 flex-col gap-5 px-5 pb-5 pt-3 md:overflow-y-auto md:px-9 md:pb-8 md:pt-10">
          <div className="flex flex-wrap items-center gap-2 pr-10 text-xs font-bold">
            <span className="rounded-full bg-[var(--tint)] px-3 py-1.5">{product.store}</span>
            {verified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--pop)] px-3 py-1.5 text-[var(--on-pop)]">
                <BadgeCheck className="size-3.5" aria-hidden /> Oferta verificada
              </span>
            ) : null}
            {product.category ? (
              <span className="rounded-full px-1 py-1.5 text-[var(--ink-soft)]">
                {product.category}
              </span>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <DialogTitle className="disp m-0 text-left text-[30px] leading-[0.95] md:text-[clamp(32px,2.6vw,44px)]">
              {product.name}
            </DialogTitle>
            <DialogDescription
              className={cn(
                "m-0 text-left text-[15px] leading-relaxed text-[var(--ink-soft)]",
                !description && "sr-only",
              )}
            >
              {description ?? `Oferta de ${product.store}.`}
            </DialogDescription>
          </div>

          <div className="flex flex-col gap-1 rounded-[1.4rem] bg-[var(--tint)] px-5 py-4">
            {hasOldPrice ? (
              <span className="text-sm text-[var(--ink-soft)] line-through">
                {formatBRL(product.originalPrice)}
              </span>
            ) : null}
            <span className="disp text-[40px] leading-none md:text-[48px]">
              {productPriceLabel(product)}
            </span>
            {savings > 0 ? (
              <span className="text-sm font-bold text-[var(--brand)]">
                Economize {formatBRL(savings)}
              </span>
            ) : null}
          </div>

          <div className="flex flex-col gap-2.5">
            {unavailable || !retailerLink ? (
              <button
                type="button"
                disabled
                className="btn-res !min-h-[54px] !cursor-not-allowed !bg-[var(--tint)] !text-[var(--ink-soft)]"
              >
                {unavailable ? formatUnavailableLabel(unavailable) : "Link da loja indisponível"}
              </button>
            ) : (
              <button
                type="button"
                className="btn-res !min-h-[54px] !text-base"
                onClick={() => {
                  onOpenChange(false);
                  redeemProduct(product);
                }}
              >
                Resgatar oferta <Cost value={product.creditsRequired} />
              </button>
            )}
            <Link
              to="/ofertas/$slug"
              params={{ slug: product.slug }}
              onClick={() => onOpenChange(false)}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full text-sm font-bold text-[var(--brand)] underline-offset-4 hover:underline"
            >
              Ver página da oferta
              <ArrowUpRight className="size-4 shrink-0" aria-hidden />
            </Link>
          </div>

          {searchLinks.length ? (
            <div className="flex flex-col gap-2 border-t border-[var(--line)] pt-4">
              <span className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
                Comparar em outras lojas
              </span>
              <div className="flex flex-wrap gap-2">
                {searchLinks.map(({ name, url }) => (
                  <a
                    key={name}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--line)] px-4 text-sm font-semibold text-[var(--ink)] no-underline hover:border-[var(--ink)]"
                  >
                    Pesquisar {name === "Mercado Livre" ? "no" : "na"} {name}
                    <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                  </a>
                ))}
              </div>
            </div>
          ) : null}

          <p className="m-0 mt-auto flex gap-2 text-xs leading-relaxed text-[var(--ink-soft)]">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />O preço pode ter mudado desde a
            última conferência. Confira frete, estoque e condições na loja. A compra, o pagamento e
            a entrega acontecem na loja responsável.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
