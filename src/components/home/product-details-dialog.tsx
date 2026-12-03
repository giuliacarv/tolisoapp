import { Link } from "@tanstack/react-router";
import { ArrowUpRight, BadgeCheck, Coins, ExternalLink, Store as StoreIcon } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatBRL, formatCreditsLabel } from "@/lib/format";
import { getProductUnavailableReason } from "@/domain/products/product-rules";
import { getProductRetailerLink } from "@/lib/catalog-links";
import { getRetailerSearchLinks } from "@/lib/retailer-search";
import { hasLiveCatalog } from "@/services/live-catalog-source";
import { cn } from "@/lib/utils";
import type { Product } from "@/types";

const SOL_DIALOG_CONTENT_WIDE =
  "theme-solaris sol-inner-page fixed inset-x-0 bottom-0 top-auto max-h-[90dvh] w-full max-w-none translate-x-0 translate-y-0 gap-4 overflow-y-auto overscroll-contain rounded-t-[2rem] border border-border bg-card p-[var(--gutter)] text-foreground shadow-float sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[2rem] sm:p-6";

export interface ProductDetailsModalProps {
  product: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Encaminha para o fluxo de resgate (modal de créditos). */
  onRedeem?: (product: Product) => void;
}

/**
 * Modal de detalhes da oferta, aberto ao clicar no card.
 * No modo demonstrativo, a ação de resgate é simulada; com catálogo real,
 * o botão de saída abre o destino configurado para a loja.
 * Acessibilidade (Escape, foco preso, bloqueio de rolagem de fundo) vem do
 * Radix Dialog; no mobile o conteúdo vira bottom-sheet com scroll interno.
 */
export function ProductDetailsModal({
  product,
  open,
  onOpenChange,
  onRedeem,
}: ProductDetailsModalProps) {
  if (!product) return null;

  const unavailable = getProductUnavailableReason(product);
  const live = hasLiveCatalog();
  const retailerLink = getProductRetailerLink(product);
  const searchLinks = getRetailerSearchLinks(product.name);

  function handleRedeem() {
    if (!product) return;
    onOpenChange(false);
    onRedeem?.(product);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={SOL_DIALOG_CONTENT_WIDE}>
        {/* Imagem com aspect-ratio fixo: sem salto de layout ao abrir. */}
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[1.5rem] bg-secondary">
          <img
            src={product.image}
            alt={`Foto ilustrativa: ${product.name}`}
            loading="lazy"
            decoding="async"
            width={800}
            height={450}
            className="h-full w-full object-cover"
          />
          <span className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">
            -{product.discountPercentage}%
          </span>
        </div>

        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-bold text-foreground">
              <StoreIcon
                className="h-3.5 w-3.5 shrink-0 text-primary"
                strokeWidth={2.2}
                aria-hidden
              />
              {product.store}
            </span>
            {product.verified && !unavailable && live ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-saving/10 px-3 py-1 text-xs font-bold text-saving">
                <BadgeCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} aria-hidden />
                Oferta verificada
              </span>
            ) : null}
            <span className="rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-[var(--sol-strong)]">
              {product.category}
            </span>
          </div>

          <DialogTitle className="pt-2 text-left text-xl font-extrabold leading-snug tracking-[-0.02em] text-foreground">
            {product.name}
          </DialogTitle>
          <DialogDescription className="text-left text-sm leading-relaxed text-muted-foreground">
            {product.description}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-2xl bg-secondary px-4 py-3.5">
          <span className="text-sm text-muted-foreground line-through">
            {formatBRL(product.originalPrice)}
          </span>
          <span className="text-2xl font-extrabold tracking-[-0.03em] text-foreground">
            {formatBRL(product.currentPrice)}
          </span>
          {!live ? (
            <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-bold text-foreground shadow-soft">
              <Coins className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={2.2} aria-hidden />
              {formatCreditsLabel(product.creditsRequired)}
            </span>
          ) : null}
        </div>

        {/* Acesso à página dedicada: mantém o modal como resumo. */}
        <Link
          to="/ofertas/$slug"
          params={{ slug: product.slug }}
          onClick={() => onOpenChange(false)}
          className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-full text-sm font-bold text-primary underline-offset-4 transition-colors hover:underline"
        >
          Ver página da oferta
          <ArrowUpRight className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
        </Link>

        <p className="text-xs leading-relaxed text-muted-foreground">
          {live
            ? "Valor informado na verificação da oferta. Confira preço, frete e estoque na loja."
            : "Todos os preços e descontos deste exemplo são fictícios. Use a pesquisa nas lojas para consultar produtos reais."}
        </p>

        <DialogFooter className="flex-wrap gap-2 sm:gap-3">
          {live && !unavailable && retailerLink ? (
            <a
              href={retailerLink.href}
              target="_blank"
              rel={retailerLink.rel}
              className="sol-pill w-full text-sm sm:w-auto"
            >
              {retailerLink.isAffiliate
                ? "Abrir oferta na loja (link comissionado)"
                : "Abrir oferta na loja"}
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden />
            </a>
          ) : null}
          {!live && !unavailable && onRedeem ? (
            <button
              type="button"
              onClick={handleRedeem}
              className="sol-pill-ghost w-full text-sm sm:w-auto"
            >
              Simular resgate
            </button>
          ) : null}
          {searchLinks.map(({ name, url }, index) => (
            <a
              key={name}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                index === 0 ? "sol-pill" : "sol-pill-ghost",
                "w-full text-sm sm:w-auto",
              )}
            >
              Pesquisar {name === "Mercado Livre" ? "no" : "na"} {name}
              <ExternalLink className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
            </a>
          ))}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
