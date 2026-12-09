import { Shell } from "@/components/home3/shell";
import { FAQ_CATEGORIES, FAQ_CATEGORY_META, type FaqCategory } from "@/data/faq";
import { cn } from "@/lib/utils";

import { FAQ_ACCENT_BADGE, FAQ_CATEGORY_ICON } from "./faq-category-styles";

export interface FaqCategoryCardsProps {
  selectedCategory: FaqCategory | null;
  counts: Record<FaqCategory, number>;
  hasSearchTerm: boolean;
  onSelectCategory: (category: FaqCategory | null) => void;
}

/**
 * Grade visual de temas da Central de Ajuda.
 * Permite filtrar em um toque e exibe a contagem real de perguntas por assunto.
 */
export function FaqCategoryCards({
  selectedCategory,
  counts,
  hasSearchTerm,
  onSelectCategory,
}: FaqCategoryCardsProps) {
  return (
    <section className="tl pt-6 lg:pt-10" aria-labelledby="faq-temas-titulo">
      <Shell className="!px-3 lg:!px-0">
        <div className="flex flex-wrap items-end justify-between gap-2 px-1 lg:px-0">
          <div>
            <p className="m-0 text-xs font-bold uppercase tracking-[0.14em] text-[var(--brand)]">
              Por assunto
            </p>
            <h2
              id="faq-temas-titulo"
              className="disp m-0 mt-1 text-[26px] leading-none lg:text-[36px]"
            >
              Escolha um tema
            </h2>
          </div>
          {selectedCategory ? (
            <button
              type="button"
              onClick={() => onSelectCategory(null)}
              className="tl-btn tl-btn--quiet tl-btn--sm"
            >
              Ver todos os temas
            </button>
          ) : null}
        </div>

        <div
          role="group"
          aria-label="Explorar perguntas por tema"
          className="mt-4 grid grid-cols-1 gap-2.5 min-[340px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 xl:gap-3.5"
        >
          {FAQ_CATEGORIES.map((category) => {
            const meta = FAQ_CATEGORY_META[category];
            const Icon = FAQ_CATEGORY_ICON[category];
            const count = counts[category];
            const isActive = selectedCategory === category;
            const isDimmed = hasSearchTerm && count === 0 && !isActive;

            return (
              <button
                key={category}
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelectCategory(isActive ? null : category)}
                className={cn(
                  "group flex min-w-0 cursor-pointer flex-col items-start gap-2.5 rounded-[24px] border-0 p-4 text-left transition-all duration-150",
                  isActive
                    ? "bg-[var(--ink)] text-[var(--surface)] shadow-[0_5px_0_0_var(--pop)]"
                    : "bg-[var(--surface)] text-[var(--ink)] shadow-[inset_0_0_0_1.5px_var(--line)] hover:-translate-y-0.5 hover:shadow-[inset_0_0_0_2px_var(--ink)]",
                  isDimmed && "opacity-65",
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-[14px] transition-transform group-hover:scale-105",
                      isActive
                        ? "bg-[var(--pop)] text-[var(--on-pop)]"
                        : FAQ_ACCENT_BADGE[meta.accent],
                    )}
                  >
                    <Icon className="size-5" strokeWidth={2.2} aria-hidden />
                  </span>
                  <span
                    className={cn(
                      "inline-flex min-h-7 min-w-7 items-center justify-center rounded-full px-2 text-xs font-extrabold",
                      isActive
                        ? "bg-[var(--surface)] text-[var(--ink)]"
                        : "bg-[var(--tint)] text-[var(--ink)]",
                    )}
                  >
                    {count}
                  </span>
                </div>

                <div className="min-w-0">
                  <span className="block text-[15px] font-bold leading-snug">{category}</span>
                  <span
                    className={cn(
                      "mt-0.5 block text-xs leading-snug",
                      isActive ? "text-[var(--tint)]" : "text-[var(--ink-soft)]",
                    )}
                  >
                    {meta.summary}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </Shell>
    </section>
  );
}
