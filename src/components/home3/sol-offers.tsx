import { ArrowUpRight } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { useResource } from "@/hooks/use-async-resource";
import { useProductModals } from "@/hooks/use-product-modals";
import { ProductModals } from "@/components/home/product-modals";
import { getProductUnavailableReason } from "@/domain/products/product-rules";
import { productQueries } from "@/services";

import { Shell, SolHeading, SolSection } from "./shell";
import { SolProductCard, SolProductSkeleton } from "./sol-product-card";
import { RetailerSearchLinks } from "./retailer-search-links";

export interface SolOffersProps {
  term: string;
  categoryLabel: string | null;
  onClearFilters: () => void;
}

export function SolOffers({ term, categoryLabel, onClearFilters }: SolOffersProps) {
  const modals = useProductModals();
  const products = useResource(
    productQueries.list({
      term: term || undefined,
      categoryLabel: categoryLabel ?? undefined,
      sort: "discount",
    }),
  );
  const items = products.data ?? [];
  const availableItems = items.filter((product) => !getProductUnavailableReason(product));
  const hasFilters = Boolean(term || categoryLabel);

  return (
    <SolSection id="sol-ofertas" tabIndex={-1} className="bg-card">
      <Shell>
        <SolHeading
          eyebrow="Garimpo Tô Liso"
          title="Achados que fazem seu dinheiro valer mais."
          description={
            availableItems.length > 0
              ? "Produtos em promoção, condições especiais e oportunidades selecionadas para quem gosta de fazer bons negócios."
              : undefined
          }
          action={
            <Link to="/ofertas" className="sol-pill-ghost text-sm">
              Ver todas as ofertas
              <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} aria-hidden />
            </Link>
          }
        />

        {!products.error && (products.isLoading || availableItems.length > 0 || hasFilters) ? (
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {products.isLoading ? (
              <span
                role="status"
                aria-live="polite"
                className="text-sm font-semibold text-muted-foreground"
              >
                Buscando os achados...
              </span>
            ) : availableItems.length > 0 ? (
              <span
                role="status"
                aria-live="polite"
                className="text-sm font-semibold text-muted-foreground"
              >
                {`${availableItems.length} ${availableItems.length === 1 ? "achado disponível" : "achados disponíveis"}`}
              </span>
            ) : null}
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
        ) : null}

        {products.error ? (
          <div role="alert" className="sol-card mt-8 p-8 text-center">
            <p className="text-sm font-semibold text-foreground">
              Não conseguimos carregar as ofertas agora.
            </p>
            <button
              type="button"
              onClick={() => void products.refetch()}
              disabled={products.isFetching}
              aria-busy={products.isFetching}
              className="sol-pill mt-4 text-sm"
            >
              {products.isFetching ? "Tentando novamente..." : "Tentar novamente"}
            </button>
          </div>
        ) : products.isLoading ? (
          <div
            role="status"
            aria-busy="true"
            className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            <span className="sr-only">Buscando os achados...</span>
            {Array.from({ length: 8 }).map((_, index) => (
              <SolProductSkeleton key={`sol-skeleton-${index}`} />
            ))}
          </div>
        ) : items.length === 0 && hasFilters ? (
          <div className="sol-card mt-8 p-10 text-center">
            <p className="text-lg font-extrabold text-foreground">
              Não encontramos ofertas para essa busca.
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Tente outro termo ou limpe os filtros. Você também pode pesquisar diretamente nas
              lojas.
            </p>
            <button type="button" onClick={onClearFilters} className="sol-pill mt-5 text-sm">
              Limpar busca e filtros
            </button>
          </div>
        ) : items.length > 0 ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((product) => (
              <SolProductCard
                key={product.id}
                product={product}
                onDetails={modals.openDetails}
                editorial
              />
            ))}
          </div>
        ) : null}

        <RetailerSearchLinks term={term} />
        {availableItems.length > 0 && !products.error ? (
          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
            Confira preço, frete, disponibilidade e condições no site da loja antes de comprar.
          </p>
        ) : null}
      </Shell>
      <ProductModals modals={modals} />
    </SolSection>
  );
}
