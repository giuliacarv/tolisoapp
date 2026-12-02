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

  return (
    <form
      role="search"
      aria-label={formLabel}
      aria-busy={!hydrated}
      onSubmit={handleSubmit}
      className={cn(
        "sol-card flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:rounded-full sm:p-2",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3 rounded-full bg-secondary px-5">
        <Search className="h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden />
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
          className="min-h-12 w-full bg-transparent text-sm font-medium text-foreground outline-none placeholder:text-muted-foreground"
        />
      </div>
      <button type="submit" disabled={!hydrated} className="sol-pill shrink-0 px-7 text-sm">
        <Search className="h-4 w-4" strokeWidth={2.2} aria-hidden />
        Buscar
      </button>
    </form>
  );
}
