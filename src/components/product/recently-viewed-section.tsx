import { History, LoaderCircle, Trash2 } from "lucide-react";

import { SolProductGrid } from "@/components/home3/sol-product-grid";
import { useResource } from "@/hooks/use-async-resource";
import { useRecentlyViewed } from "@/hooks/use-recently-viewed";
import { cn } from "@/lib/utils";
import { productQueries } from "@/services";
import type { Product } from "@/types";

export interface RecentlyViewedSectionProps {
  /** Abre o modal de resgate a partir do card. */
  onRedeem: (product: Product) => void;
  onSelect: (product: Product) => void;
  className?: string;
}

/**
 * Histórico local de navegação (máx. 12 produtos).
 * Guarda apenas identificadores públicos — nenhum dado pessoal é registrado.
 */
export function RecentlyViewedSection({
  onRedeem,
  onSelect,
  className,
}: RecentlyViewedSectionProps) {
  const { recentIds, clearRecentlyViewed, isClearing, limit, isAccount } = useRecentlyViewed();

  // A chave da query já é o próprio array de ids: o Query faz comparação
  // estrutural, então não é preciso serializar em string nem usar `useCallback`.
  const recent = useResource(productQueries.byIds(recentIds));
  const products = recent.data ?? [];

  if (recentIds.length === 0) return null;

  return (
    <section aria-labelledby="vistos-recentemente" className={cn("scroll-mt-28", className)}>
      <div className="flex flex-wrap items-end justify-between gap-4 border-t border-border pt-12">
        <div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
            <History className="size-3.5 shrink-0" strokeWidth={2.2} aria-hidden />
            {isAccount ? "Sua conta" : "Histórico local"}
          </span>
          <h2
            id="vistos-recentemente"
            className="mt-3 text-[clamp(1.5rem,3.5vw,2.25rem)] text-foreground"
          >
            Vistos recentemente
          </h2>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">
            {isAccount
              ? `Últimos ${limit} produtos abertos e sincronizados na sua conta.`
              : `Últimos ${limit} produtos abertos neste dispositivo. Nenhuma informação pessoal é registrada.`}
          </p>
        </div>

        <button
          type="button"
          onClick={clearRecentlyViewed}
          disabled={isClearing}
          aria-busy={isClearing}
          className="sol-pill-ghost text-sm"
        >
          {isClearing ? (
            <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden />
          ) : (
            <Trash2 className="size-4 shrink-0" strokeWidth={2} aria-hidden />
          )}
          {isClearing ? "Limpando histórico…" : "Limpar histórico"}
        </button>
      </div>

      <div className="mt-8">
        <SolProductGrid
          products={products}
          isLoading={recent.isLoading}
          skeletonCount={Math.min(recentIds.length, 4)}
          onRedeem={onRedeem}
          onSelect={onSelect}
          className="sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        />
      </div>
    </section>
  );
}
