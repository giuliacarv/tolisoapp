import { useEffect, useState, type FormEvent } from "react";
import { Search } from "lucide-react";

import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";

export interface SearchInputFormProps {
  /** Termo já aplicado à listagem (fonte de verdade externa). */
  value: string;
  /** Dispara a busca a cada tecla e também no submit (Enter). */
  onSearch: (term: string) => void;
  /** Rótulo do landmark `search` — descreve o que está sendo buscado. */
  formLabel: string;
  /** `id`/`name` do input; precisa ser único por página. */
  inputId: string;
  /** Rótulo visualmente oculto associado ao input. */
  inputLabel: string;
  placeholder: string;
  compact?: boolean;
  /**
   * `pill`: cápsula branca única, sem botão visível (redesign Feira, `cupons-mobile`).
   * A lista já filtra a cada tecla; Enter continua enviando o formulário.
   */
  variant?: "default" | "pill";
  className?: string;
}

/**
 * BUSCA DE LISTAGEM (primitivo Solaris)
 * ---------------------------------------------------------------------------
 * Mesma barra em cápsula da home principal (`SolDiscovery`), com rascunho
 * sincronizado e propagação imediata ao catálogo de ofertas ou cupons.
 */
export function SearchInputForm({
  value,
  onSearch,
  formLabel,
  inputId,
  inputLabel,
  placeholder,
  compact = false,
  variant = "default",
  className,
}: SearchInputFormProps) {
  const hydrated = useHydrated();
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(draft.trim());
  }

  if (variant === "pill") {
    return (
      <form
        role="search"
        aria-label={formLabel}
        aria-busy={!hydrated}
        onSubmit={handleSubmit}
        className={cn(
          "flex min-h-[52px] items-center gap-2.5 rounded-full bg-[var(--surface)] px-[18px] text-[var(--ink)] focus-within:shadow-[0_0_0_3px_var(--ink)]",
          className,
        )}
      >
        <Search className="size-5 shrink-0 text-[var(--ink-soft)]" strokeWidth={2} aria-hidden />
        <label htmlFor={inputId} className="sr-only">
          {inputLabel}
        </label>
        <input
          id={inputId}
          name={inputId}
          type="search"
          disabled={!hydrated}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            onSearch(event.target.value);
          }}
          placeholder={placeholder}
          className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-[var(--ink)] outline-none placeholder:text-[var(--ink-soft)]"
        />
      </form>
    );
  }

  return (
    <form
      role="search"
      aria-label={formLabel}
      aria-busy={!hydrated}
      onSubmit={handleSubmit}
      className={cn(
        "sol-card flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:rounded-full sm:p-2",
        compact && "flex-row items-center gap-1 p-1 sm:p-1",
        className,
      )}
    >
      <div
        className={cn(
          "flex min-w-0 flex-1 items-center gap-3 rounded-full bg-secondary px-5",
          compact && "min-h-10 gap-2 px-3",
        )}
      >
        <Search
          className={cn("h-5 w-5 shrink-0 text-muted-foreground", compact && "size-4")}
          strokeWidth={2}
          aria-hidden
        />
        <label htmlFor={inputId} className="sr-only">
          {inputLabel}
        </label>
        <input
          id={inputId}
          name={inputId}
          type="search"
          disabled={!hydrated}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            onSearch(event.target.value);
          }}
          placeholder={placeholder}
          className={cn(
            "min-h-12 w-full bg-transparent text-sm font-medium text-foreground outline-none placeholder:text-muted-foreground",
            compact && "min-h-10 text-xs",
          )}
        />
      </div>
      <button
        type="submit"
        disabled={!hydrated}
        className={cn("sol-pill shrink-0 px-7 text-sm", compact && "h-11 min-h-11 px-4 text-xs")}
      >
        <Search className={cn("h-4 w-4", compact && "size-3.5")} strokeWidth={2.2} aria-hidden />
        Buscar
      </button>
    </form>
  );
}
