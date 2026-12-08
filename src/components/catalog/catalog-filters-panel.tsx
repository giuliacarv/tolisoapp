import { useId } from "react";

import {
  MIN_DISCOUNT_OPTIONS,
  PRICE_RANGES,
  type CatalogFilters,
} from "@/domain/products/catalog-filters";
import type { FacetOption } from "@/hooks/use-catalog";
import { CheckRow, FacetGroup } from "@/components/ui/facet-group";
import { cn } from "@/lib/utils";

export interface CatalogFiltersPanelProps {
  filters: CatalogFilters;
  categoryOptions: FacetOption[];
  storeOptions: FacetOption[];
  onToggle: <K extends "categoryIds" | "storeIds" | "priceRangeIds" | "credits">(
    key: K,
    value: CatalogFilters[K][number],
  ) => void;
  onPatch: (changes: Partial<CatalogFilters>) => void;
  onReset: () => void;
  isActive: boolean;
  className?: string;
}

/**
 * Painel de facetas do catálogo.
 * O mesmo componente serve a barra lateral do desktop e o drawer do mobile —
 * uma única fonte de verdade para a marcação e para a acessibilidade.
 */
export function CatalogFiltersPanel({
  filters,
  categoryOptions,
  storeOptions,
  onToggle,
  onPatch,
  onReset,
  isActive,
  className,
}: CatalogFiltersPanelProps) {
  const minDiscountId = useId();

  return (
    <div className={cn("flex flex-col gap-5", className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold tracking-[-0.02em] text-foreground">Filtros</h2>
        {isActive ? (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-11 items-center rounded-full px-2 text-xs font-bold text-primary transition-colors hover:underline"
          >
            Limpar filtros
          </button>
        ) : null}
      </div>

      {categoryOptions.length > 0 ? (
        <FacetGroup title="Categoria" compact>
          {categoryOptions.map((option) => (
            <CheckRow
              key={option.id}
              label={option.label}
              count={option.count}
              checked={filters.categoryIds.includes(option.id)}
              onToggle={() => onToggle("categoryIds", option.id)}
              compact
            />
          ))}
        </FacetGroup>
      ) : null}

      {storeOptions.length > 0 ? (
        <FacetGroup title="Loja" compact>
          {storeOptions.map((option) => (
            <CheckRow
              key={option.id}
              label={option.label}
              count={option.count}
              checked={filters.storeIds.includes(option.id)}
              onToggle={() => onToggle("storeIds", option.id)}
              compact
            />
          ))}
        </FacetGroup>
      ) : null}

      <FacetGroup title="Faixa de preço" compact>
        {PRICE_RANGES.map((range) => (
          <CheckRow
            key={range.id}
            label={range.label}
            checked={filters.priceRangeIds.includes(range.id)}
            onToggle={() => onToggle("priceRangeIds", range.id)}
            compact
          />
        ))}
      </FacetGroup>

      <FacetGroup title="Desconto mínimo" compact>
        <label htmlFor={minDiscountId} className="sr-only">
          Percentual mínimo de desconto
        </label>
        <select
          id={minDiscountId}
          value={filters.minDiscount}
          onChange={(event) => onPatch({ minDiscount: Number(event.target.value) })}
          className="h-10 min-h-10 rounded-xl border border-border bg-secondary px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          {MIN_DISCOUNT_OPTIONS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </FacetGroup>

      <FacetGroup title="Verificação" compact>
        <CheckRow
          label="Somente ofertas verificadas"
          checked={filters.verifiedOnly}
          onToggle={() => onPatch({ verifiedOnly: !filters.verifiedOnly })}
          compact
        />
      </FacetGroup>
    </div>
  );
}
