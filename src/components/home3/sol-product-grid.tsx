import type { ReactNode } from "react";

import { useGridLayout } from "@/hooks/use-grid-density";
import { cn } from "@/lib/utils";
import type { Product } from "@/types";

import { OfferCard, OfferSkeleton } from "@/components/brand/offer-card";

export interface SolProductGridProps {
  products: Product[];
  onSelect: (product: Product, trigger?: HTMLElement) => void;
  isLoading?: boolean;
  skeletonCount?: number;
  emptyState?: ReactNode;
  /** Colunas já resolvidas pelo pai (seletor de densidade). Sem isso, a grade mede a si mesma. */
  columns?: number;
  /** Espaçamento (px) usado na medição do pai; acompanha `columns`. */
  gap?: number;
  /** `list` = um card horizontal por linha (densidade de 1 coluna). */
  layout?: "grid" | "list";
  className?: string;
}

/**
 * Grade Solaris de ofertas reutilizada em /ofertas, /favoritos e relacionados.
 * O número de colunas deriva da largura real do contêiner e de uma largura máxima
 * por card (ver `lib/grid-density`), em vez de breakpoints fixos.
 */
export function SolProductGrid({
  products,
  onSelect,
  isLoading = false,
  skeletonCount = 8,
  emptyState,
  columns,
  gap,
  layout = "grid",
  className,
}: SolProductGridProps) {
  const own = useGridLayout("auto");
  const resolvedColumns = columns ?? own.columns;
  const resolvedGap = gap ?? own.gap;
  const isList = layout === "list";

  const gridClassName = cn(
    "m-0 grid list-none p-0",
    // Em lista, a linha não precisa ocupar um monitor inteiro: limita a leitura.
    isList && "mx-auto max-w-[64rem]",
    className,
  );
  const gridStyle = {
    gridTemplateColumns: `repeat(${resolvedColumns}, minmax(0, 1fr))`,
    gap: resolvedGap,
  };

  if (isLoading) {
    return (
      <div ref={own.ref}>
        <div
          role="status"
          aria-busy="true"
          aria-label="Carregando ofertas"
          className={gridClassName}
          style={gridStyle}
        >
          {Array.from({ length: skeletonCount }).map((_, index) => (
            <OfferSkeleton key={`sol-grid-skeleton-${index}`} layout={layout} />
          ))}
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    if (emptyState) return <>{emptyState}</>;
    return null;
  }

  return (
    <div ref={own.ref}>
      <ul className={gridClassName} style={gridStyle}>
        {products.map((product) => (
          <li key={product.id} className="min-w-0">
            <OfferCard product={product} onDetails={onSelect} layout={layout} />
          </li>
        ))}
      </ul>
    </div>
  );
}
