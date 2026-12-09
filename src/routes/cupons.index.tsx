import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, SlidersHorizontal } from "lucide-react";

import { brand } from "@/components/brand/assets";
import { CouponCard } from "@/components/brand/coupon-card";
import { CouponFiltersPanel } from "@/components/coupons/coupon-filters-panel";
import { CouponSearch } from "@/components/coupons/coupon-search";
import { Shell, SolPageShell } from "@/components/home3/shell";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  COUPON_SORT_OPTIONS,
  DISCOUNT_TYPE_OPTIONS,
  type CouponSortId,
} from "@/domain/coupons/coupon-filters";
import { useCouponCatalog } from "@/hooks/use-coupon-catalog";

import { SITE_NAME } from "@/config/site";
import { buildPageHead, buildWebPageStructuredData } from "@/lib/seo";
import { couponQueries } from "@/services";

const TITLE = `Cupons de Desconto e Promoções de Lojas | ${SITE_NAME}`;
const DESCRIPTION =
  "Encontre cupons de desconto e páginas de promoções de lojas online na PescaOferta. Confira regras, validade e condições antes de finalizar sua compra.";
const STRUCTURED_DATA = buildWebPageStructuredData({
  type: "CollectionPage",
  title: TITLE,
  description: DESCRIPTION,
  path: "/cupons",
  breadcrumbs: [
    { name: "Início", path: "/" },
    { name: "Cupons", path: "/cupons" },
  ],
});
const RETAILER_PROMOTION_LINKS = [
  { label: "Ver promoções na Amazon", url: "https://www.amazon.com.br/deals" },
  { label: "Ver ofertas no Mercado Livre", url: "https://www.mercadolivre.com.br/ofertas" },
] as const;

export const Route = createFileRoute("/cupons/")({
  loader: async ({ context }) => {
    const initialCoupons = await context.queryClient
      .ensureQueryData(couponQueries.list())
      .catch(() => undefined);
    return { initialCoupons };
  },
  head: () =>
    buildPageHead({
      title: TITLE,
      description: DESCRIPTION,
      path: "/cupons",
      ogType: "website",
    }),
  component: CouponsPage,
});

function CouponsPage() {
  const { initialCoupons } = Route.useLoaderData();
  const catalog = useCouponCatalog(initialCoupons);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Uma única configuração alimenta a barra lateral e o drawer.
  const panelProps = {
    filters: catalog.filters,
    storeOptions: catalog.storeOptions,
    onToggle: catalog.toggle,
    onPatch: catalog.patch,
    onReset: catalog.reset,
    isActive: catalog.isActive,
  };

  const total = catalog.results.length;

  return (
    <SolPageShell mainId="cupons">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: STRUCTURED_DATA }} />
      <section className="tl pb-1 pt-3 lg:pt-1">
        <Shell className="!px-3 lg:!px-[var(--gutter)]">
          <div className="relative overflow-hidden rounded-[30px] bg-[var(--candy)] px-5 py-6 text-[var(--on-candy)] lg:rounded-[40px] lg:px-12 lg:py-10">
            <img
              src={brand.cupom}
              alt=""
              className="absolute -right-10 top-12 w-[140px] rotate-[6deg] lg:right-16 lg:w-[300px]"
            />
            <h1 className="disp relative m-0 max-w-[9ch] text-[40px] leading-[0.9] lg:max-w-[12ch] lg:text-[72px]">
              Antes de pagar, procura um cupom.
            </h1>
            <p className="relative m-0 mt-3 max-w-[26ch] text-[15px] lg:max-w-[44ch] lg:text-[19px]">
              Cupons por loja. O código aparece quando você resgata.
            </p>
            <CouponSearch
              value={catalog.filters.term}
              onSearch={(term) => catalog.patch({ term })}
              className="relative mt-4 max-w-2xl"
            />
          </div>

          <div className="mt-4 flex flex-col gap-3 lg:hidden">
            {catalog.storeOptions.length > 0 ? (
              <div role="group" aria-label="Lojas" className="flex gap-2 overflow-x-auto">
                {catalog.storeOptions.map((store) => (
                  <button
                    key={store.id}
                    type="button"
                    data-logo-slot={store.id}
                    className="slogo !h-11 shrink-0 cursor-pointer !px-3.5 !text-[13px] aria-pressed:!shadow-[inset_0_0_0_2px_var(--ink)]"
                    aria-pressed={catalog.filters.storeIds.includes(store.id)}
                    onClick={() => catalog.toggle("storeIds", store.id)}
                  >
                    {store.label}
                  </button>
                ))}
              </div>
            ) : null}
            <div role="group" aria-label="Tipo de benefício" className="flex gap-2 overflow-x-auto">
              <button
                type="button"
                className="tl-chip !min-h-11 shrink-0"
                aria-pressed={catalog.filters.discountTypes.length === 0}
                onClick={() => catalog.patch({ discountTypes: [] })}
              >
                Todos
              </button>
              {DISCOUNT_TYPE_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className="tl-chip !min-h-11 shrink-0"
                  aria-pressed={catalog.filters.discountTypes.includes(option.id)}
                  onClick={() => catalog.toggle("discountTypes", option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </Shell>
      </section>

      <section className="tl band-white on-white mt-3 pb-12 pt-3 lg:mt-8 lg:pt-10">
        <Shell className="!px-3 lg:!px-[var(--gutter)]">
          <div className="grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10">
            <aside aria-label="Filtros de cupons" className="hidden lg:block">
              <div className="sticky top-28 rounded-[28px] bg-[var(--tint)] p-6">
                <CouponFiltersPanel {...panelProps} />
              </div>
            </aside>

            <div className="min-w-0">
              {/* Régua de controle: contagem, drawer mobile e ordenação. */}
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                {catalog.isLoading ? (
                  <p
                    role="status"
                    aria-live="polite"
                    className="text-sm font-semibold text-muted-foreground"
                  >
                    Procurando cupons...
                  </p>
                ) : total > 0 ? (
                  <p
                    role="status"
                    aria-live="polite"
                    className="text-sm font-semibold text-muted-foreground"
                  >
                    {`${total} ${total === 1 ? "cupom encontrado" : "cupons encontrados"}`}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-2">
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
                          Filtrar cupons
                        </SheetTitle>
                      </SheetHeader>
                      <CouponFiltersPanel {...panelProps} className="mt-6" />
                      <button
                        type="button"
                        onClick={() => setDrawerOpen(false)}
                        className="sol-pill mt-8 w-full text-sm"
                      >
                        {total > 0
                          ? `Ver ${total} ${total === 1 ? "resultado" : "resultados"}`
                          : "Ver resultados"}
                      </button>
                    </SheetContent>
                  </Sheet>

                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="ordenar-cupons"
                      className="sr-only text-xs font-semibold text-muted-foreground lg:not-sr-only"
                    >
                      Ordenar por
                    </label>
                    <select
                      id="ordenar-cupons"
                      value={catalog.sort}
                      onChange={(event) => catalog.setSort(event.target.value as CouponSortId)}
                      className="h-11 min-h-11 max-w-full rounded-full border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground shadow-soft transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                      {COUPON_SORT_OPTIONS.map((option) => (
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
              ) : catalog.isLoading ? (
                <div aria-hidden className="mt-4 grid gap-3 sm:grid-cols-2 lg:gap-4">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <div
                      key={`coupon-skeleton-${index}`}
                      className="h-[280px] animate-pulse rounded-3xl bg-[var(--tint)]"
                    />
                  ))}
                </div>
              ) : total === 0 ? (
                <div className="mt-8">
                  <ul
                    aria-label="Páginas de promoções das lojas"
                    className="mt-5 flex flex-wrap justify-center gap-3"
                  >
                    {RETAILER_PROMOTION_LINKS.map(({ label, url }) => (
                      <li key={url}>
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="sol-pill-ghost text-sm"
                        >
                          {label}
                          <ArrowUpRight className="size-4" aria-hidden />
                        </a>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-center text-xs text-muted-foreground">
                    As lojas podem exibir promoções sem cupom. Confirme preço, validade e condições
                    diretamente nelas.
                  </p>
                </div>
              ) : (
                <ul className="m-0 mt-4 grid list-none gap-3 p-0 sm:grid-cols-2 lg:gap-4">
                  {catalog.results.map((coupon) => (
                    <li key={coupon.id} className="min-w-0">
                      <CouponCard coupon={coupon} />
                    </li>
                  ))}
                </ul>
              )}

              <p className="m-0 mt-5 px-1 text-[13px] text-muted-foreground">
                Confira as regras, a validade e o valor mínimo antes de finalizar a compra.
              </p>
            </div>
          </div>
        </Shell>
      </section>
    </SolPageShell>
  );
}
