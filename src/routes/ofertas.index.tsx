import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, SlidersHorizontal } from "lucide-react";

import { brand } from "@/components/brand/assets";
import { CatalogFiltersPanel } from "@/components/catalog/catalog-filters-panel";
import { CatalogSearch } from "@/components/catalog/catalog-search";
import { GridDensityControl } from "@/components/catalog/grid-density-control";
import { ProductModals } from "@/components/home/product-modals";
import { Shell, SolPageShell } from "@/components/home3/shell";
import { SolProductGrid } from "@/components/home3/sol-product-grid";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CATALOG_SORT_OPTIONS, type CatalogSortId } from "@/domain/products/catalog-filters";
import { CATALOG_AUTOLOAD_LIMIT, CATALOG_PAGE_SIZE, useCatalog } from "@/hooks/use-catalog";
import { useGridDensityPreference, useGridLayout } from "@/hooks/use-grid-density";
import { useProductModals } from "@/hooks/use-product-modals";
import { autoColumns } from "@/lib/grid-density";
import { getRetailerSearchLinks } from "@/lib/retailer-search";
import { SITE_URL } from "@/config/site";
const TITLE = "Pesquisa de produtos nas lojas | pescapromo.com";
const DESCRIPTION = "Pesquise produtos e consulte preços e condições diretamente nas lojas.";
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
  validateSearch: (search: Record<string, unknown>) => {
    const q = typeof search.q === "string" ? search.q.trim().slice(0, 120) : "";
    return q ? { q } : {};
  },
  component: CatalogPage,
});

function CatalogPage() {
  const { q } = Route.useSearch();
  const catalog = useCatalog({ term: q ?? "" });
  const navigate = Route.useNavigate();
  const modals = useProductModals();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const patchCatalog = catalog.patch;
  useEffect(() => {
    patchCatalog({ term: q ?? "" });
  }, [q, patchCatalog]);

  function updateSearchTerm(term: string) {
    const normalizedTerm = term.trim().slice(0, 120);
    catalog.patch({ term: normalizedTerm });
    void navigate({
      search: { q: normalizedTerm || undefined },
    });
  }

  const [density, setDensity] = useGridDensityPreference();
  const gridLayout = useGridLayout(density);
  const densityControl = (className: string) => (
    <GridDensityControl
      value={gridLayout.active}
      maxColumns={gridLayout.maxColumns}
      autoColumns={autoColumns(gridLayout.width, gridLayout.gap)}
      onChange={setDensity}
      className={className}
    />
  );

  // Props compartilhadas entre a barra lateral e o drawer: uma única
  // configuração evita que as duas versões divirjam com o tempo.
  const panelProps = {
    filters: catalog.filters,
    categoryOptions: catalog.categoryOptions,
    storeOptions: catalog.storeOptions,
    onToggle: catalog.toggle,
    onPatch: (changes: Parameters<typeof catalog.patch>[0]) => {
      const normalizedTerm =
        changes.term === undefined ? undefined : changes.term.trim().slice(0, 120);
      catalog.patch({
        ...changes,
        ...(normalizedTerm === undefined ? {} : { term: normalizedTerm }),
      });
      if (normalizedTerm !== undefined) {
        void navigate({ search: { q: normalizedTerm || undefined } });
      }
    },
    onReset: () => {
      catalog.reset();
      void navigate({ search: { q: undefined } });
    },
    isActive: catalog.isActive,
  };

  return (
    <SolPageShell mainId="catalogo">
      <section className="tl pb-4 pt-3 lg:pt-1">
        <Shell className="px-3">
          <div className="relative overflow-hidden rounded-[30px] bg-[var(--ink)] px-5 py-6 text-[var(--surface)] lg:rounded-[40px] lg:px-12 lg:py-10">
            <span className="text-sm font-semibold">Garimpo pescapromo.com</span>
            <h1 className="disp m-0 mt-3 max-w-[11ch] text-[34px] leading-[0.92] lg:max-w-[14ch] lg:text-[72px]">
              Quem disse que você precisa pagar preço cheio?
            </h1>
            <p className="m-0 mt-4 max-w-[30ch] text-sm lg:max-w-[44ch] lg:text-[19px]">
              Confira preço, loja e validade. Filtre e guarde o que fizer sentido.
            </p>
            <img
              src={brand.ofertasHero}
              alt=""
              className="absolute -right-4 bottom-0 hidden w-[300px] md:block lg:right-16 lg:bottom-6"
            />
          </div>
          <div className="mt-3 grid gap-3">
            <CatalogSearch
              value={catalog.filters.term}
              onSearch={updateSearchTerm}
              className="w-full max-w-none lg:hidden"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 lg:hidden">
              {catalog.isLoading || catalog.results.length > 0 ? (
                <p
                  role="status"
                  aria-live="polite"
                  className="m-0 text-sm font-semibold text-foreground"
                >
                  {catalog.isLoading
                    ? "Carregando ofertas…"
                    : `${catalog.results.length} ${
                        catalog.results.length === 1 ? "oferta encontrada" : "ofertas encontradas"
                      }`}
                </p>
              ) : (
                <span aria-hidden className="hidden lg:block" />
              )}

              <div className="flex flex-wrap items-center justify-end gap-2">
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
                    aria-describedby={undefined}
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
                      {catalog.results.length > 0
                        ? `Ver ${catalog.results.length} ${catalog.results.length === 1 ? "resultado" : "resultados"}`
                        : "Ver resultados"}
                    </button>
                  </SheetContent>
                </Sheet>

                <div className="flex items-center gap-1.5">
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
                    className="h-11 max-w-full rounded-full border border-input bg-card px-3 text-xs font-semibold text-foreground shadow-soft transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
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
          </div>
          {catalog.filters.term.trim() ? (
            <div
              className="mt-3 flex flex-wrap items-center gap-2.5"
              aria-label="Pesquisar nas lojas"
            >
              <span className="text-xs font-semibold text-muted-foreground">
                Pesquisar nas lojas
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
        </Shell>
      </section>

      <section className="tl pb-12 pt-1 lg:bg-[var(--surface)] lg:py-14">
        <Shell className="px-3">
          <div className="mb-3 lg:hidden">{densityControl("w-full justify-end")}</div>
          <div className="grid items-start gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[17.5rem_minmax(0,1fr)] xl:gap-8">
            {/* Barra lateral — apenas no desktop. */}
            <aside aria-label="Filtros do catálogo" className="hidden lg:block">
              {/* Todos os filtros visíveis, sem barra de rolagem interna. */}
              <div className="rounded-[var(--radius-l)] bg-[var(--tint)] p-6">
                <CatalogFiltersPanel {...panelProps} />
              </div>
            </aside>

            <div ref={gridLayout.ref} className="on-white-lg min-w-0">
              {/* Contagem e ordenação — desktop. */}
              <div className="mb-5 hidden flex-col gap-3 lg:flex">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {!catalog.isLoading && catalog.results.length > 0 ? (
                    <p role="status" aria-live="polite" className="m-0 text-base">
                      <strong>
                        {catalog.results.length}{" "}
                        {catalog.results.length === 1 ? "oferta" : "ofertas"}
                      </strong>{" "}
                      {catalog.results.length === 1 ? "encontrada" : "encontradas"}
                    </p>
                  ) : (
                    <span aria-hidden />
                  )}
                  {densityControl("")}
                </div>
                <div role="group" aria-label="Ordenar por" className="flex flex-wrap gap-2">
                  {CATALOG_SORT_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className="tl-chip !min-h-11"
                      aria-pressed={catalog.sort === option.id}
                      onClick={() => catalog.setSort(option.id)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Filtros ativos */}
              {catalog.activeChips.length > 0 ? (
                <div className="mb-6 flex flex-wrap items-center gap-2">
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
                <div role="alert" className="sol-card mt-4 p-8 text-center">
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
              ) : catalog.isLoading || catalog.visibleProducts.length > 0 ? (
                <div>
                  <SolProductGrid
                    products={catalog.visibleProducts}
                    onSelect={modals.openDetails}
                    isLoading={catalog.isLoading}
                    skeletonCount={CATALOG_PAGE_SIZE}
                    columns={gridLayout.columns}
                    gap={gridLayout.gap}
                    layout={gridLayout.active === 1 ? "list" : "grid"}
                  />
                </div>
              ) : null}

              {catalog.hasMore && !catalog.isLoading && !catalog.error ? (
                catalog.visibleProducts.length < CATALOG_AUTOLOAD_LIMIT ? (
                  <AutoLoadSentinel
                    key={catalog.visibleProducts.length}
                    onVisible={catalog.loadMore}
                  />
                ) : (
                  <div className="mt-8 flex justify-center">
                    <button
                      type="button"
                      onClick={catalog.loadMore}
                      className="sol-pill-ghost px-8 text-sm"
                    >
                      Ver mais
                    </button>
                  </div>
                )
              ) : null}

              {catalog.visibleProducts.length > 0 ? (
                <p className="mt-8 text-xs leading-relaxed text-muted-foreground">
                  Preços, disponibilidade, frete e validade podem mudar. Confirme tudo na loja antes
                  de comprar.
                </p>
              ) : null}
            </div>
          </div>
        </Shell>
      </section>

      <ProductModals modals={modals} />
    </SolPageShell>
  );
}

/** Rolagem infinita: carrega o próximo lote quando o fim da grade se aproxima. */
function AutoLoadSentinel({ onVisible }: { onVisible: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const callback = useRef(onVisible);
  callback.current = onVisible;
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) callback.current();
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} role="status" className="mt-8 text-center text-xs text-muted-foreground">
      Carregando mais ofertas…
    </div>
  );
}
