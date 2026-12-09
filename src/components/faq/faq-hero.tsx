import type { RefObject } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight, HelpCircle, Search, X } from "lucide-react";

import { brand } from "@/components/brand/assets";
import { Shell } from "@/components/home3/shell";
import { FAQ_CATEGORIES, FAQ_ENTRIES, FAQ_QUICK_SEARCHES } from "@/data/faq";

export interface FaqHeroProps {
  term: string;
  onTermChange: (value: string) => void;
  onQuickSearch: (label: string) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
}

/**
 * Hero editorial Feira Festa da Central de Ajuda / FAQ.
 * Reúne busca instantânea 100% local, atalho de teclado `/` e sugestões rápidas.
 */
export function FaqHero({ term, onTermChange, onQuickSearch, searchInputRef }: FaqHeroProps) {
  const hasTerm = term.trim().length > 0;

  return (
    <section className="tl pt-3 lg:pt-2" aria-labelledby="faq-hero-title">
      <Shell className="!px-3 lg:!px-0">
        <div className="relative overflow-hidden rounded-[30px] bg-[var(--brand)] px-4 py-6 text-[var(--on-brand)] sm:px-7 sm:py-8 lg:rounded-[40px] lg:px-12 lg:py-12">
          <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_260px] xl:grid-cols-[minmax(0,1fr)_300px]">
            <div className="min-w-0">
              <nav aria-label="Navegação estrutural" className="mb-3">
                <ol className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0 text-xs font-semibold text-[var(--on-brand)]">
                  <li>
                    <Link
                      to="/"
                      className="inline-flex min-h-8 items-center text-[var(--on-brand)] underline-offset-4 hover:underline"
                    >
                      Início
                    </Link>
                  </li>
                  <li aria-hidden="true">
                    <ChevronRight className="size-3.5 opacity-80" />
                  </li>
                  <li aria-current="page" className="font-bold">
                    Central de ajuda
                  </li>
                </ol>
              </nav>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full bg-[var(--brand-deep)] px-3.5 py-1.5 text-xs font-bold text-[var(--on-brand)]">
                  <HelpCircle className="size-3.5 shrink-0" aria-hidden />
                  Central de ajuda · FAQ
                </span>
                <span className="inline-flex items-center rounded-full bg-[var(--pop)] px-3 py-1.5 text-xs font-extrabold text-[var(--on-pop)]">
                  {FAQ_ENTRIES.length} respostas · {FAQ_CATEGORIES.length} temas
                </span>
              </div>

              <h1
                id="faq-hero-title"
                className="disp m-0 mt-4 max-w-[14ch] text-[36px] leading-[0.92] text-[var(--on-brand)] sm:text-[52px] lg:text-[72px]"
              >
                Como podemos ajudar?
              </h1>

              <p className="m-0 mt-3.5 max-w-[50ch] text-[15px] !leading-[1.5] text-[var(--on-brand)] sm:text-[17px] lg:text-[19px]">
                Tire suas dúvidas sobre ofertas, cupons, sua conta e como comprar melhor com o
                pescapromo.com.
              </p>

              {/* Cápsula de busca instantânea */}
              <div className="mt-6 max-w-[740px]">
                <label htmlFor="faq-search" className="sr-only">
                  Buscar nas perguntas frequentes
                </label>
                <div className="tl-search !min-h-[56px] !pl-4 !pr-2 sm:!min-h-[64px] sm:!pl-5">
                  <Search
                    className="size-5 shrink-0 text-[var(--ink-soft)]"
                    strokeWidth={2.2}
                    aria-hidden
                  />
                  <input
                    ref={searchInputRef}
                    id="faq-search"
                    type="search"
                    value={term}
                    onChange={(event) => onTermChange(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape" && hasTerm) {
                        event.preventDefault();
                        onTermChange("");
                      }
                    }}
                    placeholder="Buscar uma dúvida (ex.: cupom, frete)"
                    maxLength={120}
                    autoComplete="off"
                    className="min-w-0 flex-1 bg-transparent !text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--ink-soft)] sm:!text-[17px]"
                  />
                  {hasTerm ? (
                    <button
                      type="button"
                      onClick={() => {
                        onTermChange("");
                        searchInputRef.current?.focus();
                      }}
                      aria-label="Limpar busca"
                      className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-[var(--tint)] text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-[var(--surface)] sm:size-11"
                    >
                      <X className="size-4" strokeWidth={2.4} aria-hidden />
                    </button>
                  ) : (
                    <kbd
                      aria-hidden="true"
                      title="Pressione / para buscar"
                      className="hidden h-9 min-w-9 shrink-0 items-center justify-center rounded-full bg-[var(--tint)] px-2.5 font-mono text-xs font-bold text-[var(--ink)] sm:inline-flex"
                    >
                      /
                    </kbd>
                  )}
                </div>

                {/* Atalhos de busca rápida */}
                <div className="mt-3.5 flex flex-wrap items-center gap-2">
                  <span className="mr-0.5 text-xs font-bold text-[var(--on-brand)] sm:text-sm">
                    Buscas comuns:
                  </span>
                  {FAQ_QUICK_SEARCHES.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => onQuickSearch(item.label)}
                      className="hd-chip !min-h-11 cursor-pointer border-0 transition-transform hover:-translate-y-0.5 active:translate-y-0 lg:!min-h-9"
                    >
                      <span className={item.dotClass} aria-hidden />
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Personagem da marca no hero: um personagem por bloco */}
            <div className="relative hidden flex-col items-center justify-center lg:flex">
              <div className="relative flex size-[240px] items-center justify-center rounded-[36px] bg-[var(--brand-deep)] p-5 xl:size-[270px]">
                <img
                  src={brand.lisoSacouNeg}
                  alt=""
                  className="size-full object-contain drop-shadow-sm"
                />
              </div>
              <p className="m-0 mt-3 text-center text-xs font-semibold text-[var(--on-brand)]">
                Busca 100% local · nada sai do seu navegador
              </p>
            </div>
          </div>
        </div>
      </Shell>
    </section>
  );
}
