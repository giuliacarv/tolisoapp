import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import type { Product } from "@/types";

import { SolProductCard, SolProductSkeleton } from "./sol-product-card";

export interface SolProductGridProps {
  products: Product[];
  onRedeem: (product: Product) => void;
  onSelect: (product: Product) => void;
  isLoading?: boolean;
  skeletonCount?: number;
  emptyState?: ReactNode;
  className?: string;
}

/** Grade Solaris de ofertas reutilizada em /ofertas, /favoritos e relacionados. */
export function SolProductGrid({
  products,
  onRedeem,
  onSelect,
  isLoading = false,
  skeletonCount = 8,
  emptyState,
  className,
}: SolProductGridProps) {
  if (isLoading) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Carregando ofertas"
        className={cn("grid gap-5 sm:grid-cols-2 xl:grid-cols-3", className)}
      >
        {Array.from({ length: skeletonCount }).map((_, index) => (
          <SolProductSkeleton key={`sol-grid-skeleton-${index}`} />
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    if (emptyState) return <>{emptyState}</>;

    return (
      <div role="status" className="sol-card p-10 text-center">
        <p className="text-base font-extrabold text-foreground">Nenhuma oferta encontrada</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Tente outro termo de busca ou selecione outra categoria.
        </p>
      </div>
    );
  }

  return (
    <ul className={cn("grid gap-5 sm:grid-cols-2 xl:grid-cols-3", className)}>
      {products.map((product) => (
        <li key={product.id} className="min-w-0">
          <SolProductCard product={product} onDetails={onSelect} onRedeem={onRedeem} />
        </li>
      ))}
    </ul>
  );
}
