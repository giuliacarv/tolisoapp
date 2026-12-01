import type { ReactNode } from "react";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * PRIMITIVOS DE FACETA
 * ---------------------------------------------------------------------------
 * Por que existem: `FacetGroup` e `CheckRow` estavam duplicados char-a-char
 * entre o painel de ofertas e o de cupons. Como não há nenhuma regra de
 * negócio aqui — só apresentação acessível de um grupo de checkboxes —
 * manter duas cópias era duplicação pura, sem contrapartida.
 */

/** Bloco de faceta com título discreto e ritmo vertical de 8pt. */
export function FacetGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-0 p-0">
      <legend className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
        {title}
      </legend>
      <div className="mt-2.5 flex flex-col gap-1">{children}</div>
    </fieldset>
  );
}

export interface CheckRowProps {
  checked: boolean;
  label: string;
  /** Contagem opcional de resultados para a faceta. */
  count?: number;
  onToggle: () => void;
}

/**
 * Linha de seleção acessível no tema Solaris.
 * O input nativo permanece no DOM (leitores de tela e teclado funcionam).
 */
export function CheckRow({ checked, label, count, onToggle }: CheckRowProps) {
  return (
    <label
      className={cn(
        "group flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2.5 text-sm transition-colors duration-200",
        "hover:bg-secondary focus-within:ring-2 focus-within:ring-primary/40",
      )}
    >
      <input type="checkbox" checked={checked} onChange={onToggle} className="peer sr-only" />
      <span
        aria-hidden
        className={cn(
          "grid size-5 shrink-0 place-items-center rounded-md border transition-colors duration-200",
          checked
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border bg-card group-hover:border-primary/50",
        )}
      >
        {checked ? <Check className="size-3.5" strokeWidth={3} /> : null}
      </span>
      <span
        className={cn(
          "min-w-0 flex-1 truncate transition-colors duration-200",
          checked ? "font-semibold text-foreground" : "text-muted-foreground",
        )}
      >
        {label}
      </span>
      {count !== undefined ? (
        <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground">
          {count}
        </span>
      ) : null}
    </label>
  );
}
