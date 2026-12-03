import { useMemo } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarClock,
  Coins,
  ExternalLink,
  RefreshCcw,
  Store as StoreIcon,
} from "lucide-react";

import { ProductModals } from "@/components/home/product-modals";
import { Shell, SolHeading, SolPageShell } from "@/components/home3/shell";
import { SolProductGrid } from "@/components/home3/sol-product-grid";
import { FavoriteButton } from "@/components/product/favorite-button";
import { ProductDetailSkeleton, ProductNotFound } from "@/components/product/product-detail-states";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductShare } from "@/components/product/product-share";
import {
  calculateSavings,
  formatUnavailableLabel,
  getProductUnavailableReason,
} from "@/domain/products/product-rules";
import { useResource } from "@/hooks/use-async-resource";
import { useProductModals } from "@/hooks/use-product-modals";
import { useRegisterRecentlyViewed } from "@/hooks/use-recently-viewed";
import { getProductRetailerLink } from "@/lib/catalog-links";
import { formatBRL, formatCreditsLabel, formatDateBR } from "@/lib/format";
import { productQueries } from "@/services";
import { hasLiveCatalog } from "@/services/live-catalog-source";
import type { Product } from "@/types";

import { SITE_URL } from "@/config/site";

/** Mensagem exigida após a confirmação enquanto não há contas nem créditos. */
const REDEEM_CONFIRMATION_MESSAGE =
  "O resgate real será ativado após a integração segura com o sistema de contas e créditos.";

const EXTERNAL_NOTICE =
  "A compra, o pagamento, a entrega, a garantia e o atendimento são realizados pela loja indicada.";

export const Route = createFileRoute("/ofertas/$slug")({
  head: ({ params }) => {
    const title = "Detalhes da oferta | EconomizAI";
    const description = hasLiveCatalog()
      ? "Consulte os dados publicados do produto e confirme preço, disponibilidade e condições na loja."
      : "Produto de demonstração: preço e desconto são ilustrativos. Consulte as lojas para conferir condições atuais.";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:type", content: "product" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `${SITE_URL}/ofertas/${params.slug}` },
        { property: "og:image", content: `${SITE_URL}/og-descontai.jpg` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: `${SITE_URL}/og-descontai.jpg` },
      ],
      links: [{ rel: "canonical", href: `${SITE_URL}/ofertas/${params.slug}` }],
    };
  },
  component: ProductDetailPage,
  errorComponent: () => (
    <PageShell>
      <ProductNotFound />
    </PageShell>
  ),
  notFoundComponent: () => (
    <PageShell>
      <ProductNotFound />
    </PageShell>
  ),
});

/** Moldura comum Solaris usada também pelos estados de erro. */
function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <SolPageShell>
      <Shell className="py-[clamp(2rem,5vw,4rem)]">{children}</Shell>
    </SolPageShell>
  );
}

function ProductDetailPage() {
  const { slug } = Route.useParams();
  const modals = useProductModals();

  const product = useResource(productQueries.bySlug(slug));

  const currentId = product.data?.id ?? null;

  // Histórico local "Vistos recentemente" (apenas o id público do produto).
  useRegisterRecentlyViewed(currentId ?? undefined);

  const related = useResource(productQueries.related(currentId, 4));

  if (product.isLoading) {
    return (
      <PageShell>
        <ProductDetailSkeleton />
      </PageShell>
    );
  }

  if (product.error) {
    return (
      <PageShell>
        <div role="alert" className="sol-card mx-auto max-w-md p-8 text-center">
          <p className="text-sm font-semibold text-foreground">{product.error}</p>
          <button
            type="button"
            onClick={product.refetch}
            disabled={product.isFetching}
            aria-busy={product.isFetching}
            className="sol-pill mt-6 text-sm"
          >
            {product.isFetching ? "Tentando novamente…" : "Tentar novamente"}
          </button>
        </div>
      </PageShell>
    );
  }

  if (!product.data) {
    return (
      <PageShell>
        <ProductNotFound />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <ProductDetailContent
        product={product.data}
        related={related.data ?? []}
        relatedLoading={related.isLoading}
        modals={modals}
      />
    </PageShell>
  );
}

interface ProductDetailContentProps {
  product: Product;
  related: Product[];
  relatedLoading: boolean;
  modals: ReturnType<typeof useProductModals>;
}

function ProductDetailContent({
  product,
  related,
  relatedLoading,
  modals,
}: ProductDetailContentProps) {
  const savings = useMemo(
    () => calculateSavings(product.originalPrice, product.currentPrice),
    [product.originalPrice, product.currentPrice],
  );
  const unavailableReason = getProductUnavailableReason(product);
  const live = hasLiveCatalog();
  const retailerLink = getProductRetailerLink(product);
  const highlights = product.highlights ?? [];

  return (
    <>
      {/* Navegação de retorno — nunca deixa o usuário sem saída. */}
      <Link to="/ofertas" className="sol-pill-ghost text-sm">
        <ArrowLeft className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
        Voltar para as ofertas
      </Link>

      <article className="mt-7 grid gap-8 lg:grid-cols-2 lg:items-start lg:gap-12">
        <ProductGallery
          image={product.image}
          gallery={product.gallery}
          name={product.name}
          discountPercentage={product.discountPercentage}
        />

        <div className="sol-card min-w-0 p-6 sm:p-8">
          {/* Categoria, loja e verificação */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-[var(--sol-strong)]">
              {product.category}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-bold text-foreground">
              <StoreIcon className="size-3.5 shrink-0 text-primary" strokeWidth={2.2} aria-hidden />
              {product.store}
            </span>
            {!live ? (
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-muted-foreground">
                Produto demonstrativo
              </span>
            ) : product.verified && !unavailableReason ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-saving/10 px-3 py-1 text-xs font-bold text-saving">
                <BadgeCheck className="size-3.5 shrink-0" strokeWidth={2.2} aria-hidden />
                Oferta verificada
              </span>
            ) : (
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-muted-foreground">
                {unavailableReason === "expired"
                  ? "Oferta expirada"
                  : unavailableReason === "unavailable"
                    ? "Indisponível"
                    : "Verificação pendente"}
              </span>
            )}
          </div>

          <h1 className="mt-4 text-[clamp(1.65rem,4vw,2.5rem)] text-balance text-foreground">
            {product.name}
          </h1>

          {/* Bloco de preço */}
          <dl className="mt-6 rounded-[1.5rem] bg-secondary p-5">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <dt className="sr-only">Preço atual</dt>
              <dd className="text-[clamp(1.75rem,4vw,2.5rem)] font-extrabold leading-none tracking-[-0.04em] text-foreground">
                {formatBRL(product.currentPrice)}
              </dd>
              <dt className="sr-only">Preço anterior</dt>
              <dd className="text-sm text-muted-foreground line-through">
                {formatBRL(product.originalPrice)}
              </dd>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">
                -{product.discountPercentage}%
              </span>
              <span className="rounded-full bg-saving/10 px-3 py-1 text-xs font-bold text-saving">
                Economia de {formatBRL(savings)}
              </span>
              {!live ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-bold text-foreground shadow-soft">
                  <Coins className="size-3.5 shrink-0 text-primary" strokeWidth={2.2} aria-hidden />
                  {formatCreditsLabel(product.creditsRequired)}
                </span>
              ) : null}
            </div>
          </dl>

          {/* Ação principal */}
          <div className="mt-6 flex flex-col gap-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              {live && retailerLink && !unavailableReason ? (
                <a
                  href={retailerLink.href}
                  target="_blank"
                  rel={retailerLink.rel}
                  className="sol-pill w-full text-sm sm:w-auto sm:min-w-64"
                >
                  {retailerLink.isAffiliate
                    ? "Abrir oferta na loja (link comissionado)"
                    : "Abrir oferta na loja"}
                  <ExternalLink className="size-4" aria-hidden />
                </a>
              ) : live ? (
                <button
                  type="button"
                  disabled
                  className="sol-pill-ghost w-full cursor-not-allowed bg-secondary text-sm text-muted-foreground sm:w-auto sm:min-w-64"
                >
                  {unavailableReason
                    ? formatUnavailableLabel(unavailableReason)
                    : "Link da loja indisponível"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => modals.openRedeem(product)}
                  disabled={unavailableReason !== null}
                  className="sol-pill w-full text-sm disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-64"
                >
                  {unavailableReason
                    ? formatUnavailableLabel(unavailableReason)
                    : "Simular resgate"}
                </button>
              )}

              <FavoriteButton
                productId={product.id}
                productName={product.name}
                variant="label"
                className="w-full justify-center sm:w-auto"
              />
            </div>

            <ProductShare title={product.name} text={`${product.name} — ${product.store}`} />
          </div>

          <p className="mt-6 flex items-start gap-2.5 rounded-2xl bg-secondary px-4 py-3.5 text-xs leading-relaxed text-muted-foreground">
            <ExternalLink
              className="mt-0.5 size-4 shrink-0 text-primary"
              strokeWidth={2}
              aria-hidden
            />
            <span>{EXTERNAL_NOTICE}</span>
          </p>

          {/* Descrição e características */}
          <section className="mt-8 border-t border-border pt-6" aria-labelledby="sobre-a-oferta">
            <h2
              id="sobre-a-oferta"
              className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground"
            >
              Sobre a oferta
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-pretty text-muted-foreground">
              {product.description}
            </p>

            {highlights.length > 0 ? (
              <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-xs font-medium leading-relaxed text-foreground"
                  >
                    <span
                      aria-hidden
                      className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          {/* Condições e datas */}
          <section
            className="mt-8 border-t border-border pt-6"
            aria-labelledby="condicoes-da-oferta"
          >
            <h2
              id="condicoes-da-oferta"
              className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground"
            >
              Condições
            </h2>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{product.terms}</p>

            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-secondary px-4 py-3.5">
                <dt className="inline-flex items-center gap-1.5 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                  <RefreshCcw
                    className="size-3.5 shrink-0 text-primary"
                    strokeWidth={2}
                    aria-hidden
                  />
                  Última atualização
                </dt>
                <dd className="mt-1.5 text-sm font-bold text-foreground">
                  {formatDateBR(product.updatedAt ?? product.publishedAt)}
                </dd>
              </div>
              <div className="rounded-2xl bg-secondary px-4 py-3.5">
                <dt className="inline-flex items-center gap-1.5 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                  <CalendarClock
                    className="size-3.5 shrink-0 text-primary"
                    strokeWidth={2}
                    aria-hidden
                  />
                  Validade da oferta
                </dt>
                <dd className="mt-1.5 text-sm font-bold text-foreground">
                  {formatDateBR(product.expiresAt)}
                </dd>
              </div>
            </dl>

            <p className="mt-4 text-xs text-muted-foreground">
              {live
                ? "Preço da última verificação. Confirme a disponibilidade e o valor final na loja."
                : "Produto, preço e desconto demonstrativos nesta versão inicial."}
            </p>
          </section>
        </div>
      </article>

      {/* Produtos relacionados */}
      {relatedLoading || related.length > 0 ? (
        <section className="mt-16 border-t border-border pt-12" aria-labelledby="relacionados">
          <SolHeading
            eyebrow="Veja também"
            title={<span id="relacionados">Ofertas relacionadas</span>}
            description={`Outras oportunidades em ${product.category}.`}
          />
          <div className="mt-8">
            <SolProductGrid
              products={related}
              onRedeem={modals.openRedeem}
              onSelect={modals.openDetails}
              isLoading={relatedLoading}
              skeletonCount={4}
              className="sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4"
            />
          </div>
        </section>
      ) : null}

      <ProductModals modals={modals} confirmationMessage={REDEEM_CONFIRMATION_MESSAGE} />
    </>
  );
}
