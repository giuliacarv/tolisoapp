import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  ChevronsDownUp,
  ChevronsUpDown,
  Link2,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { brand } from "@/components/brand/assets";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FAQ_CATEGORIES, FAQ_CATEGORY_META, type FaqCategory, type FaqEntry } from "@/data/faq";
import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";

import { FAQ_ACCENT_BADGE, FAQ_CATEGORY_ICON } from "./faq-category-styles";
import { HighlightedText } from "./highlighted-text";

type FeedbackChoice = "yes" | "no";

export interface FaqAccordionListProps {
  entries: readonly FaqEntry[];
  term: string;
  selectedCategory: FaqCategory | null;
  openIds: string[];
  onOpenIdsChange: (ids: string[]) => void;
  onSelectCategory: (category: FaqCategory | null) => void;
  onClearFilters: () => void;
}

/**
 * Lista principal de perguntas frequentes com destaque de busca, abertura
 * múltipla, link direto copiável, retorno local e estado vazio amigável.
 */
export function FaqAccordionList({
  entries,
  term,
  selectedCategory,
  openIds,
  onOpenIdsChange,
  onSelectCategory,
  onClearFilters,
}: FaqAccordionListProps) {
  const hydrated = useHydrated();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, FeedbackChoice>>({});

  const hasFilters = term.trim().length > 0 || selectedCategory !== null;
  const allExpanded = entries.length > 0 && entries.every((entry) => openIds.includes(entry.id));

  function toggleExpandAll() {
    if (allExpanded) {
      onOpenIdsChange([]);
    } else {
      onOpenIdsChange(entries.map((entry) => entry.id));
    }
  }

  async function copyDirectLink(entryId: string) {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}${window.location.pathname}#${entryId}`;
    window.history.replaceState(null, "", `#${entryId}`);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(entryId);
      toast.success("Link da resposta copiado!");
      window.setTimeout(() => {
        setCopiedId((current) => (current === entryId ? null : current));
      }, 2200);
    } catch {
      toast.error("Não conseguimos copiar. Copie o endereço na barra do navegador.");
    }
  }

  function recordFeedback(entryId: string, choice: FeedbackChoice) {
    setFeedback((previous) => ({ ...previous, [entryId]: choice }));
  }

  return (
    <div className="min-w-0">
      {/* Cabeçalho da seção e barra de controles */}
      <div className="flex flex-col gap-4">
        <div>
          <p className="m-0 text-xs font-bold uppercase tracking-[0.14em] text-[var(--brand)]">
            Perguntas frequentes
          </p>
          <h2
            id="perguntas-frequentes"
            className="disp m-0 mt-1 text-[30px] leading-[0.95] sm:text-[40px] lg:text-[48px]"
          >
            Encontre sua resposta.
          </h2>
          <p className="m-0 mt-2 max-w-[58ch] text-sm leading-relaxed text-[var(--ink-soft)] sm:text-[15px]">
            Busque por palavra-chave ou filtre por tema. A busca acontece localmente, sem enviar
            nada para servidores.
          </p>
        </div>

        {/* Chips compactos de categoria (visíveis no mobile/tablet e como atalho rápido) */}
        <div
          className="flex flex-wrap gap-2 lg:hidden"
          role="group"
          aria-label="Filtrar por categoria"
        >
          <button
            type="button"
            onClick={() => onSelectCategory(null)}
            aria-pressed={selectedCategory === null}
            className="tl-chip !min-h-11 !text-xs sm:!text-sm"
          >
            Todas
          </button>
          {FAQ_CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onSelectCategory(selectedCategory === item ? null : item)}
              aria-pressed={selectedCategory === item}
              className="tl-chip !min-h-11 !text-xs sm:!text-sm"
            >
              {item}
            </button>
          ))}
        </div>

        {/* Status de resultados + expandir/recolher + limpar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[20px] bg-[var(--tint)] px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <p
              className="m-0 text-xs font-extrabold text-[var(--ink)] sm:text-sm"
              aria-live="polite"
            >
              {entries.length}{" "}
              {entries.length === 1 ? "pergunta encontrada" : "perguntas encontradas"}
            </p>
            {selectedCategory ? (
              <span className="inline-flex items-center rounded-full bg-[var(--ink)] px-2.5 py-1 text-[11px] font-bold text-[var(--surface)]">
                {selectedCategory}
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {entries.length > 1 ? (
              <button
                type="button"
                onClick={toggleExpandAll}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-[var(--surface)] px-3.5 text-xs font-bold text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-[var(--surface)]"
              >
                {allExpanded ? (
                  <>
                    <ChevronsDownUp className="size-3.5 shrink-0" aria-hidden />
                    Recolher todas
                  </>
                ) : (
                  <>
                    <ChevronsUpDown className="size-3.5 shrink-0" aria-hidden />
                    Expandir todas
                  </>
                )}
              </button>
            ) : null}

            {hasFilters ? (
              <button
                type="button"
                onClick={onClearFilters}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-[var(--ink)] px-3.5 text-xs font-bold text-[var(--surface)] transition-opacity hover:opacity-90"
              >
                <X className="size-3.5 shrink-0" strokeWidth={2.4} aria-hidden />
                Limpar filtros
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Acordeão de resultados ou estado vazio */}
      {entries.length > 0 ? (
        <Accordion
          type="multiple"
          value={openIds}
          onValueChange={onOpenIdsChange}
          className="mt-4 flex flex-col gap-3"
        >
          {entries.map((entry, index) => {
            const meta = FAQ_CATEGORY_META[entry.category];
            const Icon = FAQ_CATEGORY_ICON[entry.category];
            const isOpen = openIds.includes(entry.id);
            const vote = feedback[entry.id];

            return (
              <AccordionItem
                key={entry.id}
                id={entry.id}
                value={entry.id}
                className={cn(
                  "scroll-mt-32 overflow-hidden rounded-[24px] border-0 bg-[var(--surface)] transition-shadow duration-150",
                  isOpen
                    ? "shadow-[inset_0_0_0_2px_var(--ink),0_8px_0_-3px_var(--line)]"
                    : "shadow-[inset_0_0_0_1.5px_var(--line)] hover:shadow-[inset_0_0_0_2px_var(--ink-soft)]",
                )}
              >
                <AccordionTrigger
                  disabled={!hydrated}
                  className="group min-h-[72px] gap-3 px-4 py-4 text-left hover:no-underline sm:px-6 sm:py-5 [&>svg]:hidden"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
                    <span
                      className={cn(
                        "mt-0.5 hidden size-10 shrink-0 place-items-center rounded-[14px] sm:grid",
                        isOpen
                          ? "bg-[var(--ink)] text-[var(--pop)]"
                          : FAQ_ACCENT_BADGE[meta.accent],
                      )}
                      aria-hidden
                    >
                      <Icon className="size-5" strokeWidth={2.2} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-extrabold",
                            FAQ_ACCENT_BADGE[meta.accent],
                          )}
                        >
                          {entry.category}
                        </span>
                        <span
                          aria-hidden="true"
                          className="text-[11px] font-bold text-[var(--ink-soft)]"
                        >
                          #{String(index + 1).padStart(2, "0")}
                        </span>
                      </div>
                      <span className="mt-1.5 block text-[15px] font-extrabold leading-snug text-[var(--ink)] sm:text-[17px]">
                        <HighlightedText text={entry.question} term={term} />
                      </span>
                    </div>
                  </div>

                  {/* Indicador circular tátil de abrir/fechar */}
                  <span
                    aria-hidden
                    className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-full text-lg font-extrabold leading-none transition-all duration-150",
                      isOpen
                        ? "rotate-45 bg-[var(--pop)] text-[var(--on-pop)]"
                        : "bg-[var(--tint)] text-[var(--ink)] group-hover:bg-[var(--ink)] group-hover:text-[var(--surface)]",
                    )}
                  >
                    +
                  </span>
                </AccordionTrigger>

                <AccordionContent className="px-4 pb-5 pt-0 sm:px-6 sm:pb-6">
                  <div className="border-t border-[var(--line)] pt-4 sm:pl-14">
                    <p className="m-0 max-w-[66ch] text-[15px] leading-relaxed text-pretty text-[var(--ink)]">
                      <HighlightedText text={entry.answer} term={term} />
                    </p>

                    {entry.highlights?.length ? (
                      <ul className="m-0 mt-4 flex list-none flex-col gap-2 rounded-[18px] bg-[var(--ground)] p-4">
                        {entry.highlights.map((bullet) => (
                          <li
                            key={bullet}
                            className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--ink-soft)]"
                          >
                            <Check
                              className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
                              strokeWidth={2.6}
                              aria-hidden
                            />
                            <span>
                              <HighlightedText text={bullet} term={term} />
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    {/* Rodapé interativo da resposta: ação relacionada, copiar link e retorno local */}
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
                      <div className="flex flex-wrap items-center gap-2">
                        {entry.action ? (
                          <Link
                            to={entry.action.to}
                            className="tl-btn tl-btn--brand tl-btn--sm !min-h-11"
                          >
                            {entry.action.label}
                            <ArrowRight className="size-4 shrink-0" aria-hidden />
                          </Link>
                        ) : null}

                        <button
                          type="button"
                          onClick={() => void copyDirectLink(entry.id)}
                          className="tl-btn tl-btn--quiet tl-btn--sm !min-h-11"
                        >
                          {copiedId === entry.id ? (
                            <>
                              <Check className="size-4 shrink-0 text-[var(--brand)]" aria-hidden />
                              Link copiado
                            </>
                          ) : (
                            <>
                              <Link2 className="size-4 shrink-0" aria-hidden />
                              Copiar link
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2" aria-live="polite">
                        {vote ? (
                          <span className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--tint)] px-3.5 text-xs font-bold text-[var(--ink)]">
                            {vote === "yes" ? (
                              <>
                                <Check className="size-3.5 text-[var(--brand)]" aria-hidden />
                                Que bom que ajudou!
                              </>
                            ) : (
                              "Tente buscar outro termo ou veja Como funciona."
                            )}
                          </span>
                        ) : (
                          <>
                            <span className="text-xs font-semibold text-[var(--ink-soft)]">
                              Ajudou?
                            </span>
                            <button
                              type="button"
                              onClick={() => recordFeedback(entry.id, "yes")}
                              aria-label={`Sim, a resposta sobre "${entry.question}" ajudou`}
                              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-[var(--tint)] px-3 text-xs font-bold text-[var(--ink)] transition-colors hover:bg-[var(--pop)] hover:text-[var(--on-pop)]"
                            >
                              <ThumbsUp className="size-3.5" aria-hidden />
                              Sim
                            </button>
                            <button
                              type="button"
                              onClick={() => recordFeedback(entry.id, "no")}
                              aria-label={`Não, a resposta sobre "${entry.question}" não ajudou`}
                              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-[var(--tint)] px-3 text-xs font-bold text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-[var(--surface)]"
                            >
                              <ThumbsDown className="size-3.5" aria-hidden />
                              Não
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      ) : (
        /* Estado vazio amigável com personagem dedicado */
        <div className="mt-4 flex flex-col items-center rounded-[28px] bg-[var(--surface)] px-5 py-10 text-center shadow-[inset_0_0_0_1.5px_var(--line)] sm:px-8 sm:py-12">
          <img src={brand.lisoDesconfiado} alt="" className="size-24 object-contain sm:size-28" />
          <h3 className="disp m-0 mt-4 text-[24px] leading-tight text-[var(--ink)] sm:text-[30px]">
            Não encontramos uma resposta para essa busca.
          </h3>
          <p className="m-0 mt-2 max-w-[46ch] text-sm leading-relaxed text-[var(--ink-soft)]">
            Tente outro termo ou limpe os filtros para ver todas as perguntas frequentes.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <button type="button" onClick={onClearFilters} className="tl-btn tl-btn--brand">
              Limpar filtros
            </button>
            <Link to="/como-funciona" className="tl-btn tl-btn--ghost">
              Ver como funciona
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
