import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import type { Product } from "@/types";

import { SolProductCard, SolProductSkeleton } from "./sol-product-card";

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
  const gridClassName = compact
    ? "grid grid-cols-1 gap-x-6 gap-y-9 min-[360px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    : "grid gap-5 sm:grid-cols-2 xl:grid-cols-3";

  if (isLoading) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Carregando ofertas"
        className={cn(gridClassName, className)}
      >
        {Array.from({ length: skeletonCount }).map((_, index) => (
          <SolProductSkeleton key={`sol-grid-skeleton-${index}`} compact={compact} />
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
          <SolProductCard product={product} onDetails={onSelect} compact={compact} />
        </li>
      ))}
    </ul>
  );
}
