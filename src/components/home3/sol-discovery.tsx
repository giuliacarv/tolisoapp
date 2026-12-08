import {
  ArrowUpRight,
  Home,
  Laptop,
  Search,
  Shirt,
  Smartphone,
  Sparkles,
  Watch,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";

import { useResource } from "@/hooks/use-async-resource";
import { useHydrated } from "@/hooks/use-hydrated";
import { categoryQueries } from "@/services";
import type { CategoryIconName } from "@/types";
import { cn } from "@/lib/utils";

import { Shell, SolSection } from "./shell";

const ICONS: Record<CategoryIconName, LucideIcon> = {
  smartphone: Smartphone,
  home: Home,
  sparkles: Sparkles,
  shirt: Shirt,
  laptop: Laptop,
  watch: Watch,
};

const SEARCH_SUGGESTIONS = [
  "Fone bluetooth",
  "Air fryer",
  "Teclado mecânico",
  "Skincare",
  "Tênis running",
];

const CATEGORY_SURFACES = [
  "bg-[#f4e4cf]",
  "bg-[#dfece5]",
  "bg-[#e9e4f3]",
  "bg-[#f2dfe1]",
  "bg-[#dfe9f1]",
  "bg-[#f1ebd5]",
] as const;

export interface SolDiscoveryProps {
  term: string;
  onTermChange: (term: string) => void;
  activeCategory: string | null;
  onCategoryChange: (category: string | null) => void;
}

/**
 * Busca em barra branca gigante + grade de categorias em cartões coloridos.
 * O estado vive na view (a grade de ofertas reage em tempo real).
 */
export function SolDiscovery({
  term,
  onTermChange,
  activeCategory,
  onCategoryChange,
}: SolDiscoveryProps) {
  const hydrated = useHydrated();
  const categories = useResource(categoryQueries.list());
  const [draft, setDraft] = useState(term);
  const navigate = useNavigate();

  // Limpar filtros na vitrine também limpa o texto visível no campo de busca.
  useEffect(() => {
    setDraft(term);
  }, [term]);

  function showResults() {
    const target = document.getElementById("sol-ofertas");
    if (!target) return;
    target.focus({ preventScroll: true });
    target.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
  }

  return (
    <>
      <SolSection id="sol-busca" className="border-y border-border bg-secondary">
        <Shell>
          <div className="relative isolate mx-auto grid max-w-[76rem] gap-7 overflow-hidden rounded-[1.5rem] border border-border/80 bg-card/80 p-[clamp(1.25rem,3.5vw,3rem)] shadow-soft lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-12">
            <div className="relative">
              <p className="border-l-2 border-primary pl-3 text-xs font-bold uppercase tracking-[0.16em] text-[var(--sol-strong)]">
                Encontre seu próximo achado
              </p>
              <h2 className="mt-4 max-w-[13ch] font-display text-[clamp(2rem,4vw,3.5rem)] leading-[1.02] tracking-[-0.04em] text-foreground">
                O que você quer comprar hoje?
              </h2>
            </div>

            <div className="min-w-0 lg:border-l lg:border-border lg:pl-10">
              <form
                className="flex flex-col gap-3 sm:flex-row"
                onSubmit={(event) => {
                  event.preventDefault();
                  onTermChange(draft.trim());
                  showResults();
                }}
              >
                <label className="sr-only" htmlFor="sol-search">
                  Buscar ofertas
                </label>
                <div className="flex min-h-14 flex-1 items-center gap-3 rounded-[var(--radius-control)] border border-border bg-background px-5 transition-[border-color,box-shadow] duration-200 focus-within:border-primary focus-within:shadow-[0_0_0_4px_color-mix(in_oklch,var(--sol)_13%,transparent)]">
                  <Search className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
                  <input
                    id="sol-search"
                    disabled={!hydrated}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder="Buscar produto ou loja"
                    className="min-h-12 w-full bg-transparent text-sm font-medium text-foreground outline-none placeholder:text-muted-foreground"
                  />
                </div>
                <button type="submit" disabled={!hydrated} className="sol-pill text-sm">
                  Buscar
                </button>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="mr-1 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Sugestões de busca
                </span>
                {SEARCH_SUGGESTIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setDraft(item);
                      onTermChange(item);
                      showResults();
                    }}
                    className="sol-chip text-xs"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Shell>
      </SolSection>

      <SolSection id="sol-categorias" className="relative isolate overflow-hidden bg-secondary">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-28 -top-32 -z-10 size-[30rem] rounded-full border-[3rem] border-white/35"
        />
        <Shell>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-3xl">
              <p className="border-l-2 border-primary pl-3 text-xs font-bold uppercase tracking-[0.2em] text-[var(--sol-strong)]">
                Categorias
              </p>
              <h2 className="mt-4 max-w-[15ch] font-display text-balance text-[clamp(2.3rem,5.4vw,4.5rem)] leading-[0.98] tracking-[-0.045em] text-foreground">
                Escolha por onde começar
              </h2>
              {categories.data && categories.data.length > 0 ? (
                <p className="mt-4 max-w-[52ch] text-pretty text-base leading-relaxed text-muted-foreground">
                  Encontre os achados disponíveis por categoria.
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => {
                onCategoryChange(null);
                showResults();
              }}
              className="sol-pill-ghost w-fit text-sm"
            >
              Ver tudo
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:gap-5">
            {(categories.data ?? []).map((category, index) => {
              const Icon = ICONS[category.iconName];
              const isActive = activeCategory === category.label;

              return (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    onCategoryChange(isActive ? null : category.label);
                    showResults();
                  }}
                  className={cn(
                    "group relative col-span-1 flex min-h-[13rem] w-full flex-col items-start justify-between overflow-hidden rounded-[1.4rem] border border-white/80 p-6 text-left shadow-[0_10px_26px_-22px_rgba(25,27,43,0.38)] transition duration-300 ease-[var(--ease-premium)] hover:-translate-y-1 hover:shadow-[0_18px_34px_-24px_rgba(25,27,43,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sol-strong)] focus-visible:ring-offset-2 sm:min-h-[14rem] lg:min-h-[13rem]",
                    index < 2 ? "lg:col-span-6 lg:min-h-[16rem]" : "lg:col-span-3",
                    CATEGORY_SURFACES[index % CATEGORY_SURFACES.length],
                    isActive &&
                      "border-[var(--category-ink)] bg-[var(--category-ink)] text-white shadow-lift",
                  )}
                >
                  <Icon
                    className={cn(
                      "pointer-events-none absolute -right-1 top-4 size-32 -rotate-12 stroke-[1.05] opacity-[0.1] transition-transform duration-500 group-hover:rotate-0 group-hover:scale-105",
                      isActive ? "text-white" : "text-[var(--category-ink)]",
                    )}
                    aria-hidden
                  />
                  <span
                    className={cn(
                      "relative grid size-12 place-items-center rounded-[1rem] bg-[var(--category-ink)] text-white transition-colors",
                      isActive && "bg-white text-[var(--category-ink)]",
                    )}
                  >
                    <Icon className="size-5" strokeWidth={1.9} aria-hidden />
                  </span>
                  <span className="relative mt-9 block w-full">
                    <span className="flex items-end justify-between gap-3">
                      <span className="block font-display text-[clamp(1.25rem,2vw,1.6rem)] font-semibold tracking-[-0.035em] text-[var(--category-ink)] group-aria-pressed:text-white">
                        {category.label}
                      </span>
                      <span className="grid size-9 shrink-0 place-items-center rounded-[0.8rem] bg-white/75 text-[var(--category-ink)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-aria-pressed:bg-white/15 group-aria-pressed:text-white">
                        <ArrowUpRight className="size-4" strokeWidth={2.1} aria-hidden />
                      </span>
                    </span>
                    <span className="mt-2 block max-w-[34ch] text-sm leading-relaxed text-[var(--category-ink)]/70 group-aria-pressed:text-white/75">
                      {category.description}
                    </span>
                    <span className="mt-4 inline-flex rounded-full border border-[var(--category-ink)]/10 bg-white/55 px-3 py-1 text-[0.68rem] font-bold text-[var(--category-ink)] group-aria-pressed:border-white/20 group-aria-pressed:bg-white/10 group-aria-pressed:text-white">
                      {`${category.offerCount} ${category.offerCount === 1 ? "produto" : "produtos"}`}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => void navigate({ to: "/ofertas" })}
            className="sol-pill-ink mt-8 text-sm"
          >
            Explorar catálogo completo
            <ArrowUpRight className="size-4" aria-hidden />
          </button>
        </Shell>
      </SolSection>
    </>
  );
}
