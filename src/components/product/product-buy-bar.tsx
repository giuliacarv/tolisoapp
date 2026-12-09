import { useEffect, useState, type RefObject } from "react";

import { Cost } from "@/components/brand/parts";
import { cn } from "@/lib/utils";

export interface ProductBuyBarProps {
  /** Elemento da ação principal: a barra só aparece quando ele sai da tela. */
  watchRef: RefObject<HTMLElement | null>;
  productName: string;
  priceLabel: string;
  creditsRequired: number;
  onRedeem: () => void;
}

/**
 * Barra de ação fixa para telas pequenas. Mantém preço e CTA ao alcance do polegar
 * depois que a ação principal rolou para fora da viewport, acima da navegação móvel.
 */
export function ProductBuyBar({
  watchRef,
  productName,
  priceLabel,
  creditsRequired,
  onRedeem,
}: ProductBuyBarProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = watchRef.current;
    if (!target || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        // Só aparece depois de passar por cima da ação (rolagem para baixo).
        setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [watchRef]);

  return (
    <div
      inert={!visible}
      className={cn(
        "fixed inset-x-0 z-40 border-t border-border bg-card/95 px-[var(--gutter)] pt-3 backdrop-blur-md transition-[transform,opacity] duration-300 ease-premium lg:hidden",
        "bottom-[calc(var(--site-mobile-nav-height)+env(safe-area-inset-bottom))] pb-3 shadow-float",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0",
      )}
    >
      <div className="mx-auto flex max-w-xl items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-muted-foreground">{productName}</p>
          <p className="font-display text-lg font-bold leading-tight tracking-[-0.03em] text-foreground">
            {priceLabel}
          </p>
        </div>
        <button type="button" className="sol-pill shrink-0 text-sm" onClick={onRedeem}>
          Resgatar oferta <Cost value={creditsRequired} />
        </button>
      </div>
    </div>
  );
}
