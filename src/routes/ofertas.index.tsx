import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, SlidersHorizontal } from "lucide-react";

import { CatalogFiltersPanel } from "@/components/catalog/catalog-filters-panel";
import { CatalogSearch } from "@/components/catalog/catalog-search";
import { ProductModals } from "@/components/home/product-modals";
import { Shell, SolPageHero, SolPageShell } from "@/components/home3/shell";
import { SolEmptyState } from "@/components/home3/sol-empty-state";
import { SolProductGrid } from "@/components/home3/sol-product-grid";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CATALOG_SORT_OPTIONS, type CatalogSortId } from "@/domain/products/catalog-filters";
import { CATALOG_PAGE_SIZE, useCatalog } from "@/hooks/use-catalog";
import { useProductModals } from "@/hooks/use-product-modals";
import { getRetailerSearchLinks } from "@/lib/retailer-search";
import { hasLiveCatalog } from "@/services/live-catalog-source";

import { SITE_URL } from "@/config/site";
const TITLE = "Ofertas e produtos | EconomizAI";
const DESCRIPTION =
  "Explore o catálogo de produtos do EconomizAI e pesquise preços diretamente nas lojas.";
const OG_IMAGE = `${SITE_URL}/og-descontai.jpg`;

export const Route = createFileRoute("/ofertas/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: `${SITE_URL}/ofertas` },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/ofertas` }],
  }),
  component: CatalogPage,
});

function CatalogPage() {
  const catalog = useCatalog();
  const modals = useProductModals();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const live = hasLiveCatalog();

  // Props compartilhadas entre a barra lateral e o drawer: uma única
  // configuração evita que as duas versões divirjam com o tempo.
  const panelProps = {
    filters: catalog.filters,
    categoryOptions: catalog.categoryOptions,
    storeOptions: catalog.storeOptions,
    onToggle: catalog.toggle,
    onPatch: catalog.patch,
    onReset: catalog.reset,
    isActive: catalog.isActive,
  };

  return (
    <SolPageShell mainId="catalogo">
      <SolPageHero
        eyebrow={live ? "Catálogo público" : "Catálogo de demonstração"}
        title="Encontre sua próxima oportunidade de economia"
        description={
          live
            ? "Consulte produtos publicados e confirme o preço e a disponibilidade na loja."
            : "Produtos e preços são ilustrativos. Pesquise o item nas lojas para conferir condições reais."
        }
      >
        <CatalogSearch
          value={catalog.filters.term}
          onSearch={(term) => catalog.patch({ term })}
          className="max-w-2xl"
        />
        {catalog.filters.term.trim() ? (
          <div
            className="mt-4 flex flex-wrap items-center gap-2.5"
            aria-label="Pesquisar nas lojas"
          >
            <span className="text-xs font-semibold text-muted-foreground">
              Conferir produtos reais:
            </span>
            {getRetailerSearchLinks(catalog.filters.term).map(({ name, url }) => (
              <a
                key={name}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="sol-chip text-xs"
              >
                Pesquisar {name === "Mercado Livre" ? "no" : "na"} {name}
                <ArrowUpRight className="size-3.5" aria-hidden />
              </a>
            ))}
          </div>
        ) : null}
      </SolPageHero>

      <section className="pb-[clamp(3.5rem,7vw,6rem)] pt-4">
        <Shell>
          <div className="grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10">
            {/* Barra lateral — apenas no desktop. */}
            <aside aria-label="Filtros do catálogo" className="hidden lg:block">
              <div className="sol-card sticky top-28 p-6">
                <CatalogFiltersPanel {...panelProps} />
              </div>
            </aside>

            <div className="min-w-0">
              {/* Régua de controle: contagem, drawer mobile e ordenação. */}
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <p
                  role="status"
                  aria-live="polite"
                  className="text-sm font-semibold text-muted-foreground"
                >
                  {catalog.isLoading
                    ? "Carregando ofertas…"
                    : `${catalog.results.length} ${
                        catalog.results.length === 1 ? "produto encontrado" : "produtos encontrados"
                      }`}
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
                    <SheetTrigger asChild>
                      <button type="button" className="sol-chip gap-2 text-xs lg:hidden">
                        <SlidersHorizontal className="size-4" strokeWidth={2} aria-hidden />
                        Filtrar
                        {catalog.activeChips.length > 0 ? (
                          <span className="grid size-5 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                            {catalog.activeChips.length}
                          </span>
                        ) : null}
                      </button>
                    </SheetTrigger>
                    <SheetContent
                      side="right"
                      className="theme-solaris sol-inner-page flex w-[min(22rem,90vw)] flex-col gap-0 overflow-y-auto overscroll-contain border-l border-border bg-card p-6 text-foreground"
                    >
                      <SheetHeader className="p-0 text-left">
                        <SheetTitle className="text-xl font-extrabold tracking-[-0.02em] text-foreground">
                          Filtrar ofertas
                        </SheetTitle>
                      </SheetHeader>
                      <CatalogFiltersPanel {...panelProps} className="mt-6" />
                      <button
                        type="button"
                        onClick={() => setDrawerOpen(false)}
                        className="sol-pill mt-8 w-full text-sm"
                      >
                        Ver {catalog.results.length}{" "}
                        {catalog.results.length === 1 ? "resultado" : "resultados"}
                      </button>
                    </SheetContent>
                  </Sheet>

                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="ordenar-catalogo"
                      className="text-xs font-semibold text-muted-foreground"
                    >
                      Ordenar por
                    </label>
                    <select
                      id="ordenar-catalogo"
                      value={catalog.sort}
                      onChange={(event) => catalog.setSort(event.target.value as CatalogSortId)}
                      className="h-11 min-h-11 max-w-full rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground shadow-soft transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                      {CATALOG_SORT_OPTIONS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Filtros ativos */}
              {catalog.activeChips.length > 0 ? (
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <ul className="flex flex-wrap gap-2" aria-label="Filtros ativos">
                    {catalog.activeChips.map((chip) => (
                      <li key={chip.key}>
                        <button
                          type="button"
                          onClick={chip.remove}
                          aria-label={`Remover filtro ${chip.label}`}
                          className="sol-chip sol-chip-active gap-1.5 text-xs"
                        >
                          {chip.label}
                          <span aria-hidden className="text-base leading-none">
                            ×
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={catalog.reset}
                    className="inline-flex min-h-11 items-center rounded-full px-3 text-xs font-bold text-primary transition-colors hover:underline"
                  >
                    Limpar filtros
                  </button>
                </div>
              ) : null}

              {/* Resultados */}
              {catalog.error ? (
                <div role="alert" className="sol-card mt-8 p-8 text-center">
                  <p className="text-sm font-semibold text-foreground">{catalog.error}</p>
                  <button
                    type="button"
                    onClick={catalog.refetch}
                    disabled={catalog.isFetching}
                    aria-busy={catalog.isFetching}
                    className="sol-pill mt-4 text-sm"
                  >
                    {catalog.isFetching ? "Tentando novamente…" : "Tentar novamente"}
                  </button>
                </div>
              ) : (
                <div className="mt-8">
                  <SolProductGrid
                    products={catalog.visibleProducts}
                    onRedeem={modals.openRedeem}
                    onSelect={modals.openDetails}
                    isLoading={catalog.isLoading}
                    skeletonCount={CATALOG_PAGE_SIZE}
                    emptyState={
                      <SolEmptyState
                        title={
                          live
                            ? catalog.isActive
                              ? "Nenhuma oferta corresponde a esses filtros"
                              : "Ainda não há ofertas publicadas"
                            : "Nenhuma oferta encontrada"
                        }
                        description={
                          live
                            ? catalog.isActive
                              ? "Tente remover filtros ou buscar outro produto. Você também pode consultar as lojas pelos links abaixo."
                              : "O catálogo está conectado, mas ainda não recebeu ofertas verificadas. Digite um produto acima para pesquisar diretamente nas lojas."
                            : "Tente remover alguns filtros ou buscar outro produto."
                        }
                        onReset={catalog.reset}
                        showReset={!live || catalog.isActive}
                      />
                    }
                  />
                </div>
              )}

              {catalog.hasMore && !catalog.isLoading && !catalog.error ? (
                <div className="mt-10 flex justify-center">
                  <button
                    type="button"
                    onClick={catalog.loadMore}
                    className="sol-pill-ghost px-8 text-sm"
                  >
                    Carregar mais
                  </button>
                </div>
              ) : null}

              <p className="mt-10 text-xs leading-relaxed text-muted-foreground">
                {live
                  ? "Preços e disponibilidade podem mudar; confirme os dados e as condições na loja."
                  : "Produtos, preços e descontos demonstrativos nesta versão inicial."}
              </p>
            </div>
          </div>
        </Shell>
      </section>

      <ProductModals modals={modals} />
    </SolPageShell>
  );
}
