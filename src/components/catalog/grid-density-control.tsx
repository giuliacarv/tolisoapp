import { useId } from "react";
import { List } from "lucide-react";

import { GRID_COLUMN_CHOICES, type GridDensity } from "@/lib/grid-density";
import { cn } from "@/lib/utils";

interface GridDensityControlProps {
  /** Preferência já limitada ao espaço disponível (`useGridLayout().active`). */
  value: GridDensity;
  /** Maior número de colunas que cabe no contêiner atual. */
  maxColumns: number;
  /** Colunas que o modo automático está usando agora (mostradas no rótulo). */
  autoColumns: number;
  onChange: (next: GridDensity) => void;
  className?: string;
}

/**
 * Seletor de densidade: Auto + 1…N colunas. Só oferece opções que cabem na tela
 * (não adianta propor 6 colunas num celular). Segue o padrão de radiogroup:
 * setas movem a seleção, e cada alvo tem 44px de toque.
 */
export function GridDensityControl({
  value,
  maxColumns,
  autoColumns,
  onChange,
  className,
}: GridDensityControlProps) {
  const labelId = useId();
  const options: GridDensity[] = ["auto", ...GRID_COLUMN_CHOICES.filter((n) => n <= maxColumns)];

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const step =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : 0;
    if (step === 0) return;
    event.preventDefault();
    const index = options.indexOf(value);
    const next = options[(index + step + options.length) % options.length];
    if (next !== undefined) onChange(next);
    const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>("[role=radio]");
    buttons[(index + step + options.length) % options.length]?.focus();
  }

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <span id={labelId} className="text-xs font-semibold text-muted-foreground">
        Colunas
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        onKeyDown={onKeyDown}
        className="inline-flex items-center gap-0.5 rounded-full bg-[var(--tint)] p-1"
      >
        {options.map((option) => {
          const selected = option === value;
          const label =
            option === "auto"
              ? `Automático, ${autoColumns} ${autoColumns === 1 ? "coluna" : "colunas"}`
              : option === 1
                ? "Lista, 1 coluna"
                : `${option} colunas`;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={label}
              title={label}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(option)}
              className={cn(
                "inline-flex h-9 min-w-9 items-center justify-center rounded-full px-2.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:min-w-11",
                selected
                  ? "bg-[var(--ink)] text-[var(--surface)]"
                  : "text-foreground hover:bg-[var(--surface)]",
              )}
            >
              {option === "auto" ? (
                "Auto"
              ) : option === 1 ? (
                <List className="size-4" strokeWidth={2.2} aria-hidden />
              ) : (
                option
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
