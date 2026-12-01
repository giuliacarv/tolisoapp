import { SearchX } from "lucide-react";

export interface SolEmptyStateProps {
  title?: string;
  description?: string;
  onReset?: () => void;
  showReset?: boolean;
  suggestions?: string[];
  onSuggestionSelect?: (suggestion: string) => void;
}

/** Estado vazio Solaris: cartão branco arredondado com ícone laranja e pílula de ação. */
export function SolEmptyState({
  title = "Nenhum resultado encontrado",
  description = "Tente buscar outro produto, loja ou categoria.",
  onReset,
  showReset = true,
  suggestions = [],
  onSuggestionSelect,
}: SolEmptyStateProps) {
  return (
    <div
      role="status"
      className="sol-card mx-auto flex max-w-xl flex-col items-center px-6 py-12 text-center"
    >
      <span
        aria-hidden="true"
        className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"
      >
        <SearchX className="size-6" strokeWidth={2} />
      </span>

      <h3 className="mt-5 text-xl font-extrabold tracking-[-0.02em] text-foreground">{title}</h3>

      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{description}</p>

      {suggestions.length > 0 ? (
        <div className="mt-6 w-full">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
            Buscas sugeridas
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => onSuggestionSelect?.(suggestion)}
                className="sol-chip text-xs"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {showReset && onReset ? (
        <button type="button" onClick={onReset} className="sol-pill mt-7 text-sm">
          Limpar filtros
        </button>
      ) : null}
    </div>
  );
}
