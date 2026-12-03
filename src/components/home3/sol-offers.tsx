import { ArrowUpRight } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { useResource } from "@/hooks/use-async-resource";
import { useProductModals } from "@/hooks/use-product-modals";
import { ProductModals } from "@/components/home/product-modals";
import { productQueries } from "@/services";
import { hasLiveCatalog } from "@/services/live-catalog-source";

import { Shell, SolHeading, SolSection } from "./shell";
import { SolProductCard, SolProductSkeleton } from "./sol-product-card";
import { RetailerSearchLinks } from "./retailer-search-links";

export interface SolOffersProps {
  term: string;
  categoryLabel: string | null;
  onClearFilters: () => void;
}

/** Grade de ofertas reagindo em tempo real à busca e à categoria escolhida. */
export function SolOffers({ term, categoryLabel, onClearFilters }: SolOffersProps) {
  const modals = useProductModals();
  const live = hasLiveCatalog();
  const products = useResource(
    productQueries.list({
      term: term || undefined,
      categoryLabel: categoryLabel ?? undefined,
      sort: "discount",
    }),
  );

  const items = products.data ?? [];
  const hasFilters = Boolean(term || categoryLabel);

  return (
    <SolSection id="sol-ofertas" tabIndex={-1}>
      <Shell>
        <SolHeading
          eyebrow="GARIMPO TÔ LISO"
          title={live && items.length > 0 ? "Achados que fazem seu dinheiro valer mais." : live ? "Garimpo Tô Liso" : "Conheça a prévia dos achados"}
          description={
            live
              ? "Explore as oportunidades publicadas e confira preço e disponibilidade diretamente na loja."
              : "Estes produtos e preços são exemplos. Consulte as lojas para saber as condições atuais."
          }
          action={
            <Link to="/ofertas" className="sol-pill-ghost text-sm">
              Ver todas as ofertas
              <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} aria-hidden />
            </Link>
          }
        />

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-muted-foreground">
            {products.isLoading
              ? "Buscando os achados..."
              : `${items.length} ${live ? "ofertas verificadas" : "produtos demonstrativos"}`}
          </span>
          {hasFilters ? (
            <>
              {term ? <span className="sol-chip sol-chip-active text-xs">“{term}”</span> : null}
              {categoryLabel ? (
                <span className="sol-chip sol-chip-active text-xs">{categoryLabel}</span>
              ) : null}
              <button type="button" onClick={onClearFilters} className="sol-chip text-xs">
                Limpar filtros
              </button>
            </>
          ) : null}
        </div>

        {products.error ? (
          <div role="alert" className="sol-card mt-8 p-8 text-center">
            <p className="text-sm font-semibold text-foreground">{products.error}</p>
            <button
              type="button"
              onClick={products.refetch}
              disabled={products.isFetching}
              aria-busy={products.isFetching}
              className="sol-pill mt-4 text-sm"
            >
              {products.isFetching ? "Tentando novamente…" : "Tentar novamente"}
            </button>
          </div>
        ) : products.isLoading ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <SolProductSkeleton key={`sol-skeleton-${index}`} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="sol-card mt-8 p-10 text-center">
            <p className="text-lg font-extrabold text-foreground">
              {live
                ? hasFilters
                  ? "Nenhuma oferta verificada corresponde à sua busca"
                  : "Ainda não há ofertas publicadas"
                : hasFilters
                  ? "Nenhum exemplo corresponde a esses filtros"
                  : "Nenhum produto de exemplo disponível"}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {live
                ? hasFilters
                  ? "Tente outro termo ou remova os filtros. Você também pode consultar as lojas pelos links abaixo."
                  : "O catálogo está conectado, mas ainda não recebeu ofertas verificadas. Busque um produto acima para consultar preços diretamente nas lojas."
                : hasFilters
                  ? "Tente outro termo ou volte para a vitrine completa."
                  : "Pesquise um produto nas lojas usando a busca acima."}
            </p>
            {hasFilters ? (
              <button type="button" onClick={onClearFilters} className="sol-pill mt-5 text-sm">
                Limpar busca e filtros
              </button>
            ) : null}
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((product) => (
              <SolProductCard
                key={product.id}
                product={product}
                onDetails={modals.openDetails}
                onRedeem={modals.openRedeem}
              />
            ))}
          </div>
        )}

        <RetailerSearchLinks term={term} />

        <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
          {live
            ? "Preços e disponibilidade dependem da loja e podem mudar após a última verificação."
            : "Preços, cupons e descontos desta vitrine são demonstrativos e fictícios."}
        </p>
      </Shell>

      <ProductModals modals={modals} />
    </SolSection>
  );
}
