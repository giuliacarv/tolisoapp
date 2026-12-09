import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { FaqAccordionList } from "@/components/faq/faq-accordion-list";
import { FaqCategoryCards } from "@/components/faq/faq-category-cards";
import { FaqClosingSections } from "@/components/faq/faq-closing-sections";
import { FaqHero } from "@/components/faq/faq-hero";
import { FaqQuickAnswers } from "@/components/faq/faq-quick-answers";
import { FaqSidebar } from "@/components/faq/faq-sidebar";
import { Shell, SolPageShell } from "@/components/home3/shell";
import { SITE_NAME, SITE_URL } from "@/config/site";
import { FAQ_CATEGORIES, FAQ_ENTRIES, type FaqCategory } from "@/data/faq";
import {
  buildFaqStructuredData,
  countFaqByCategory,
  filterFaqEntries,
  parseFaqCategory,
} from "@/domain/faq/faq-filters";
import { useHydrated } from "@/hooks/use-hydrated";

const TITLE = `Central de ajuda | ${SITE_NAME}`;
const DESCRIPTION =
  "Tire suas dúvidas sobre ofertas, cupons, créditos, sua conta e como comprar melhor com o PescaOferta.";
const FAQ_STRUCTURED_DATA = buildFaqStructuredData(FAQ_ENTRIES);
const FEATURED_ENTRIES = FAQ_ENTRIES.filter((entry) => entry.featured);
const VALID_FAQ_IDS = new Set(FAQ_ENTRIES.map((entry) => entry.id));

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

function scrollToElement(id: string) {
  if (typeof window === "undefined") return;
  const element = document.getElementById(id);
  if (!element) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
}

export const Route = createFileRoute("/ajuda")({
  validateSearch: (search: Record<string, unknown>) => {
    const q = typeof search.q === "string" ? search.q.trim().slice(0, 120) : "";
    const categoria = parseFaqCategory(search.categoria, FAQ_CATEGORIES);
    return {
      ...(q ? { q } : {}),
      ...(categoria ? { categoria } : {}),
    };
  },
  loaderDeps: ({ search }) => ({ q: search.q }),
  loader: ({ deps }) => ({ hasSearchTerm: Boolean(deps.q) }),
  head: ({ loaderData }) => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      ...(loaderData?.hasSearchTerm ? [{ name: "robots", content: "noindex, follow" }] : []),
      { property: "og:type", content: "website" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: `${SITE_URL}/ajuda` },
      { property: "og:image", content: `${SITE_URL}/og-descontai.jpg` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "twitter:image", content: `${SITE_URL}/og-descontai.jpg` },
    ],
    links: loaderData?.hasSearchTerm ? [] : [{ rel: "canonical", href: `${SITE_URL}/ajuda` }],
  }),
  component: HelpCenterPage,
});

function HelpCenterPage() {
  const hydrated = useHydrated();
  const initialSearch = Route.useSearch();
  const [term, setTerm] = useState(initialSearch.q ?? "");
  const [category, setCategory] = useState<FaqCategory | null>(initialSearch.categoria ?? null);
  const [openIds, setOpenIds] = useState<string[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialSearch.q !== undefined) setTerm(initialSearch.q);
    if (initialSearch.categoria !== undefined) setCategory(initialSearch.categoria);
  }, [initialSearch.q, initialSearch.categoria]);

  const results = useMemo(
    () => filterFaqEntries(FAQ_ENTRIES, { term, category }),
    [term, category],
  );
  const categoryCounts = useMemo(
    () => countFaqByCategory(FAQ_ENTRIES, FAQ_CATEGORIES, term),
    [term],
  );
  const totalTermMatches = useMemo(
    () => Object.values(categoryCounts).reduce((sum, count) => sum + count, 0),
    [categoryCounts],
  );
  const hasFilters = term.trim().length > 0 || category !== null;

  // Preserva o termo digitado caso o usuário comece a buscar antes da hidratação SSR.
  useEffect(() => {
    const domValue = searchInputRef.current?.value;
    if (domValue && !initialSearch.q) {
      setTerm(domValue);
    }
  }, [initialSearch.q]);

  // Abre automaticamente a pergunta correspondente quando a URL traz `#id`.
  useEffect(() => {
    function syncFromHash() {
      const hashId = decodeURIComponent(window.location.hash.replace(/^#/, ""));
      if (!hashId || !VALID_FAQ_IDS.has(hashId)) return;
      setOpenIds((previous) => (previous.includes(hashId) ? previous : [...previous, hashId]));
      window.requestAnimationFrame(() => scrollToElement(hashId));
    }

    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  // Atalho `/` foca rapidamente o campo de busca quando o foco não está em outro campo.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isEditableElement(event.target)) return;
      event.preventDefault();
      searchInputRef.current?.focus();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const clearFilters = useCallback(() => {
    setTerm("");
    setCategory(null);
  }, []);

  const handleQuickSearch = useCallback((label: string) => {
    setCategory(null);
    setTerm(label);
    window.requestAnimationFrame(() => scrollToElement("perguntas-frequentes"));
  }, []);

  const handleJumpToEntry = useCallback((entryId: string) => {
    setTerm("");
    setCategory(null);
    setOpenIds((previous) => (previous.includes(entryId) ? previous : [...previous, entryId]));
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#${entryId}`);
      window.requestAnimationFrame(() => scrollToElement(entryId));
    }
  }, []);

  return (
    <>
      {/* JSON-LD no corpo, seguindo o padrão da home para preservar hidratação SSR. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: FAQ_STRUCTURED_DATA }}
      />
      <SolPageShell>
        <div className="tl pb-2" data-faq-ready={hydrated ? "true" : undefined}>
          <FaqHero
            term={term}
            onTermChange={setTerm}
            onQuickSearch={handleQuickSearch}
            searchInputRef={searchInputRef}
          />

          <FaqCategoryCards
            selectedCategory={category}
            counts={categoryCounts}
            hasSearchTerm={term.trim().length > 0}
            onSelectCategory={setCategory}
          />

          {!hasFilters ? (
            <FaqQuickAnswers entries={FEATURED_ENTRIES} onJumpToEntry={handleJumpToEntry} />
          ) : null}

          <section className="tl pt-8 lg:pt-12" aria-labelledby="perguntas-frequentes">
            <Shell className="!px-3 lg:!px-0">
              <div className="grid items-start gap-6 lg:grid-cols-[272px_minmax(0,1fr)] xl:grid-cols-[296px_minmax(0,1fr)] xl:gap-8">
                <FaqSidebar
                  selectedCategory={category}
                  counts={categoryCounts}
                  totalMatches={totalTermMatches}
                  onSelectCategory={setCategory}
                />

                <FaqAccordionList
                  entries={results}
                  term={term}
                  selectedCategory={category}
                  openIds={openIds}
                  onOpenIdsChange={setOpenIds}
                  onSelectCategory={setCategory}
                  onClearFilters={clearFilters}
                />
              </div>
            </Shell>
          </section>

          <FaqClosingSections />
        </div>
      </SolPageShell>
    </>
  );
}
