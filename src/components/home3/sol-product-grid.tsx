import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import type { Product } from "@/types";

import { OfferCard, OfferSkeleton } from "@/components/brand/offer-card";

export interface SolProductGridProps {
  products: Product[];
  onSelect: (product: Product, trigger?: HTMLElement) => void;
  isLoading?: boolean;
  skeletonCount?: number;
  emptyState?: ReactNode;
  compact?: boolean;
  className?: string;
}

/** Grade Solaris de ofertas reutilizada em /ofertas, /favoritos e relacionados. */
export function SolProductGrid({
  products,
  onSelect,
  isLoading = false,
  skeletonCount = 8,
  emptyState,
  compact = false,
  className,
}: SolProductGridProps) {
  const gridClassName = cn(
    "m-0 grid list-none grid-cols-1 gap-2.5 p-0 min-[340px]:grid-cols-2 lg:gap-4",
    compact ? "lg:grid-cols-3" : "lg:grid-cols-4",
  );

  if (isLoading) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Carregando ofertas"
        className={cn(gridClassName, className)}
      >
        {Array.from({ length: skeletonCount }).map((_, index) => (
          <OfferSkeleton key={`sol-grid-skeleton-${index}`} />
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    if (emptyState) return <>{emptyState}</>;
    return null;
  }

  return (
    <ul className={cn(gridClassName, className)}>
      {products.map((product) => (
        <li key={product.id} className="min-w-0">
          <OfferCard product={product} onDetails={onSelect} />
        </li>
      ))}
    </ul>
  );
}
