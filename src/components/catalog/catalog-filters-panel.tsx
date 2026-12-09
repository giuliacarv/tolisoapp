import { useId, type ReactNode } from "react";

import {
  MIN_DISCOUNT_OPTIONS,
  PRICE_RANGES,
  type CatalogFilters,
} from "@/domain/products/catalog-filters";
import type { FacetOption } from "@/hooks/use-catalog";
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

const INPUT = "m-0 size-5 shrink-0 cursor-pointer accent-[var(--brand)]";
const ROW = "flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px] text-[var(--ink)]";

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="m-0 flex flex-col border-0 p-0">
      <legend className="mb-2 p-0 text-base font-bold text-[var(--ink)]">{title}</legend>
      {children}
    </fieldset>
  );
}

function Option({
  type,
  name,
  label,
  count,
  checked,
  onChange,
}: {
  type: "checkbox" | "radio";
  name?: string;
  label: string;
  count?: number;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className={ROW}>
      <input type={type} name={name} checked={checked} onChange={onChange} className={INPUT} />
      <span className={cn("min-w-0 flex-1", checked && "font-semibold")}>{label}</span>
      {count !== undefined ? (
        <span className="text-sm tabular-nums text-[var(--ink-soft)]">{count}</span>
      ) : null}
    </label>
  );
}

/**
 * Painel de facetas do catálogo (redesign Feira: `ofertas-desktop`).
 * O mesmo componente serve a barra lateral do desktop e o drawer do mobile.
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
  const discountName = useId();

  return (
    <div className={cn("tl flex flex-col gap-7", className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="d-s">Filtros</h2>
        {isActive ? (
          <button
            type="button"
            onClick={onReset}
            aria-label="Limpar filtros"
            className="tl-btn tl-btn--sm tl-btn--quiet !min-h-11"
          >
            Limpar
          </button>
        ) : null}
      </div>

      {categoryOptions.length > 0 ? (
        <Group title="Categoria">
          {categoryOptions.map((option) => (
            <Option
              key={option.id}
              type="checkbox"
              label={option.label}
              count={option.count}
              checked={filters.categoryIds.includes(option.id)}
              onChange={() => onToggle("categoryIds", option.id)}
            />
          ))}
        </Group>
      ) : null}

      {storeOptions.length > 0 ? (
        <Group title="Loja">
          {storeOptions.map((option) => (
            <Option
              key={option.id}
              type="checkbox"
              label={option.label}
              count={option.count}
              checked={filters.storeIds.includes(option.id)}
              onChange={() => onToggle("storeIds", option.id)}
            />
          ))}
        </Group>
      ) : null}

      <Group title="Faixa de preço">
        {PRICE_RANGES.map((range) => (
          <Option
            key={range.id}
            type="checkbox"
            label={range.label}
            checked={filters.priceRangeIds.includes(range.id)}
            onChange={() => onToggle("priceRangeIds", range.id)}
          />
        ))}
      </Group>

      <Group title="Desconto mínimo">
        {MIN_DISCOUNT_OPTIONS.map((option) => (
          <Option
            key={option.id}
            type="radio"
            name={discountName}
            label={option.label}
            checked={filters.minDiscount === option.id}
            onChange={() => onPatch({ minDiscount: option.id })}
          />
        ))}
      </Group>

      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 border-t border-[var(--line)] pt-5">
        <span className="flex flex-col gap-0.5">
          <strong className="text-base text-[var(--ink)]">Somente verificadas</strong>
          <span className="text-sm text-[var(--ink-soft)]">Ofertas conferidas pela equipe</span>
        </span>
        <input
          type="checkbox"
          checked={filters.verifiedOnly}
          onChange={() => onPatch({ verifiedOnly: !filters.verifiedOnly })}
          className="m-0 size-[22px] shrink-0 cursor-pointer accent-[var(--brand)]"
        />
      </label>
    </div>
  );
}
