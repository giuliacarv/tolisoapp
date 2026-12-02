import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, SlidersHorizontal } from "lucide-react";

import { CouponFiltersPanel } from "@/components/coupons/coupon-filters-panel";
import { CouponSearch } from "@/components/coupons/coupon-search";
import { RedeemCouponModal } from "@/components/home/coupon-redeem-dialog";
import { Shell, SolPageHero, SolPageShell } from "@/components/home3/shell";
import {
  SolCouponCard,
  SolCouponCardSkeleton,
  SolCouponDisclaimer,
} from "@/components/home3/sol-coupon-card";
import { SolEmptyState } from "@/components/home3/sol-empty-state";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { COUPON_SORT_OPTIONS, type CouponSortId } from "@/domain/coupons/coupon-filters";
import { useCouponCatalog } from "@/hooks/use-coupon-catalog";
import { hasLiveCatalog } from "@/services/live-catalog-source";
import type { Coupon } from "@/types";

import { SITE_URL } from "@/config/site";
const TITLE = "Cupons | EconomizAI";
const OG_IMAGE = `${SITE_URL}/og-descontai.jpg`;
const RETAILER_PROMOTION_LINKS = [
  { label: "Ver promoções na Amazon", url: "https://www.amazon.com.br/deals" },
  { label: "Ver ofertas no Mercado Livre", url: "https://www.mercadolivre.com.br/ofertas" },
] as const;

export const Route = createFileRoute("/cupons/")({
  head: () => {
    const description = hasLiveCatalog()
      ? "Consulte o status e a validade informados dos cupons publicados; confirme código e condições diretamente na loja."
      : "Os cupons desta demonstração são fictícios. Consulte as lojas para encontrar códigos e condições atuais.";

    return {
      meta: [
        { title: TITLE },
        { name: "description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:title", content: TITLE },
        { property: "og:description", content: description },
        { property: "og:url", content: `${SITE_URL}/cupons` },
        { property: "og:image", content: OG_IMAGE },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: TITLE },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: OG_IMAGE },
      ],
      links: [{ rel: "canonical", href: `${SITE_URL}/cupons` }],
    };
  },
  component: CouponsPage,
});

function CouponsPage() {
  const catalog = useCouponCatalog();
  const live = hasLiveCatalog();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selected, setSelected] = useState<Coupon | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  function handleRedeem(coupon: Coupon) {
    setSelected(coupon);
    setModalOpen(true);
  }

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
      <SolPageHero
        title={live ? "Consulte o catálogo de cupons" : "Exemplos de cupons"}
        description={
          live
            ? "Confira o status e a validade informados. O catálogo público não libera códigos nem realiza resgates; confirme tudo na loja."
            : "Os cupons desta demonstração são fictícios e não podem ser usados. Consulte a loja para encontrar códigos e condições atuais."
        }
      >
        <CouponSearch
          value={catalog.filters.term}
          onSearch={(term) => catalog.patch({ term })}
          className="max-w-2xl"
        />
      </SolPageHero>

      <section className="pb-[clamp(3.5rem,7vw,6rem)] pt-4">
        <Shell>
          <div className="grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10">
            <aside aria-label="Filtros de cupons" className="hidden lg:block">
              <div className="sol-card sticky top-28 p-6">
                <CouponFiltersPanel {...panelProps} />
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
                    ? "Carregando cupons…"
                    : `${total} ${total === 1 ? "cupom encontrado" : "cupons encontrados"}`}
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
                          Filtrar cupons
                        </SheetTitle>
                      </SheetHeader>
                      <CouponFiltersPanel {...panelProps} className="mt-6" />
                      <button
                        type="button"
                        onClick={() => setDrawerOpen(false)}
                        className="sol-pill mt-8 w-full text-sm"
                      >
                        Ver {total} {total === 1 ? "resultado" : "resultados"}
                      </button>
                    </SheetContent>
                  </Sheet>

                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="ordenar-cupons"
                      className="text-xs font-semibold text-muted-foreground"
                    >
                      Ordenar por
                    </label>
                    <select
                      id="ordenar-cupons"
                      value={catalog.sort}
                      onChange={(event) => catalog.setSort(event.target.value as CouponSortId)}
                      className="h-11 min-h-11 max-w-full rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground shadow-soft transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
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
                <div className="mt-8 grid gap-6 sm:grid-cols-2">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <SolCouponCardSkeleton key={`coupon-skeleton-${index}`} />
                  ))}
                </div>
              ) : total === 0 ? (
                <div className="mt-8">
                  <SolEmptyState
                    title={
                      live
                        ? catalog.isActive
                          ? "Nenhum cupom corresponde a esses filtros"
                          : "Ainda não há cupons publicados"
                        : "Nenhum cupom encontrado"
                    }
                    description={
                      live
                        ? catalog.isActive
                          ? "Tente buscar outra loja ou remover os filtros selecionados."
                          : "O catálogo está conectado, mas ainda não tem cupons verificados. Os cupons publicados aparecerão aqui."
                        : "Tente buscar outra loja ou remover os filtros selecionados."
                    }
                    onReset={catalog.reset}
                    showReset={!live || catalog.isActive}
                  />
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
                <ul className="mt-8 grid gap-6 sm:grid-cols-2">
                  {catalog.results.map((coupon) => (
                    <li key={coupon.id} className="min-w-0">
                      <SolCouponCard coupon={coupon} onRedeem={handleRedeem} />
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-10">
                <SolCouponDisclaimer />
              </div>
            </div>
          </div>
        </Shell>
      </section>

      <RedeemCouponModal coupon={selected} open={modalOpen} onOpenChange={setModalOpen} />
    </SolPageShell>
  );
}
