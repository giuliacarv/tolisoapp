import { ArrowDownRight, Zap } from "lucide-react";

import { Shell } from "@/components/home3/shell";
import type { FaqEntry } from "@/data/faq";

export interface FaqQuickAnswersProps {
  entries: readonly FaqEntry[];
  onJumpToEntry: (entryId: string) => void;
}

const CARD_TONES = [
  "bg-[var(--sky)] text-[var(--on-sky)]",
  "bg-[var(--pop)] text-[var(--on-pop)]",
  "bg-[var(--candy)] text-[var(--on-candy)]",
] as const;

/**
 * Faixa de respostas diretas para as três maiores dúvidas antes da compra.
 * Oculta automaticamente durante buscas ou filtros para manter foco nos resultados.
 */
export function FaqQuickAnswers({ entries, onJumpToEntry }: FaqQuickAnswersProps) {
  if (entries.length === 0) return null;

  return (
    <section className="tl pt-6 lg:pt-10" aria-labelledby="faq-respostas-rapidas">
      <Shell className="!px-3 lg:!px-0">
        <div className="rounded-[28px] bg-[var(--surface)] p-4 shadow-[inset_0_0_0_1.5px_var(--line)] sm:p-6 lg:rounded-[34px] lg:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--ink)] text-[var(--pop)]">
                <Zap className="size-4" strokeWidth={2.4} aria-hidden />
              </span>
              <div>
                <p className="m-0 text-xs font-bold uppercase tracking-[0.12em] text-[var(--brand)]">
                  Em 10 segundos
                </p>
                <h2
                  id="faq-respostas-rapidas"
                  className="disp m-0 text-[22px] leading-tight sm:text-[26px]"
                >
                  Dúvidas rápidas antes de comprar
                </h2>
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-3 lg:gap-4">
            {entries.map((entry, index) => (
              <div
                key={entry.id}
                className="flex min-w-0 flex-col justify-between gap-4 rounded-[22px] bg-[var(--ground)] p-4 sm:p-5"
              >
                <div className="min-w-0">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-extrabold ${CARD_TONES[index % CARD_TONES.length]}`}
                  >
                    {entry.category}
                  </span>
                  <h3 className="m-0 mt-3 text-[16px] font-extrabold leading-snug text-[var(--ink)]">
                    {entry.question}
                  </h3>
                  <p className="m-0 mt-2 text-sm leading-relaxed text-[var(--ink-soft)]">
                    {entry.quickSummary ?? entry.answer}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onJumpToEntry(entry.id)}
                  className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-1.5 rounded-full border-0 bg-[var(--surface)] px-3.5 text-xs font-extrabold text-[var(--ink)] shadow-[inset_0_0_0_1.5px_var(--line)] transition-all hover:bg-[var(--ink)] hover:text-[var(--surface)] hover:shadow-none"
                >
                  Ler resposta completa
                  <ArrowDownRight className="size-4 shrink-0" aria-hidden />
                </button>
              </div>
            ))}
          </div>
        </div>
      </Shell>
    </section>
  );
}
