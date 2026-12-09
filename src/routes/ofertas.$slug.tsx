import { Cost } from "@/components/brand/parts";
import { useRedeem } from "@/components/brand/redeem-context";
import { productPriceLabel } from "@/domain/products/price-label";
import { useMemo, useRef, type ComponentType } from "react";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarClock,
  Check,
  ExternalLink,
  RefreshCcw,
  Store as StoreIcon,
} from "lucide-react";

import { ProductModals } from "@/components/home/product-modals";
import { Shell, SolHeading, SolPageShell } from "@/components/home3/shell";
import { SolProductGrid } from "@/components/home3/sol-product-grid";
import { FavoriteButton } from "@/components/product/favorite-button";
import { ProductDetailSkeleton, ProductNotFound } from "@/components/product/product-detail-states";
import { ProductBuyBar } from "@/components/product/product-buy-bar";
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
import { formatBRL, formatDateBR } from "@/lib/format";
import { productQueries } from "@/services";
import type { Product } from "@/types";

import { SITE_NAME } from "@/config/site";
import { evaluateOfferSeoPolicy } from "@/domain/seo";
import { applySsrRobotsHeader, markSsrBackendUnavailable } from "@/lib/seo-http";
import {
  buildPageHead,
  buildProductDetailStructuredData,
  formatPageTitle,
  truncateSeoText,
} from "@/lib/seo";

const EXTERNAL_NOTICE =
  "A compra, o pagamento, a entrega, a garantia e o atendimento são realizados pela loja indicada.";

export const Route = createFileRoute("/ofertas/$slug")({
  loader: async ({ context, params }) => {
    let initialProduct: Product | null = null;
    try {
      initialProduct = await context.queryClient.ensureQueryData(
        productQueries.bySlug(params.slug),
      );
    } catch {
      markSsrBackendUnavailable();
      return { initialProduct: null as Product | null, loadError: true };
    }
    if (!initialProduct) {
      throw notFound();
    }
    const seoDecision = evaluateOfferSeoPolicy(initialProduct);
    if (!seoDecision.indexable) {
      applySsrRobotsHeader(
        seoDecision.robots === "noindex, nofollow" ? "noindex, nofollow" : "noindex, follow",
      );
    }
    return { initialProduct, loadError: false };
  },
  head: ({ params, loaderData }) => {
    const product = loaderData?.initialProduct ?? null;
    const loadError = loaderData?.loadError ?? false;

    if (!product && !loadError) {
      return buildPageHead({
        title: `Oferta não encontrada | ${SITE_NAME}`,
        description: `Esta oferta não está disponível ou o endereço não foi encontrado na ${SITE_NAME}. Explore outras ofertas online.`,
        path: `/ofertas/${params.slug}`,
        noindex: true,
      });
    }

    if (product) {
      const seoDecision = evaluateOfferSeoPolicy(product);
      const title = formatPageTitle(`${product.name} — ${product.store}`, 60);
      const description = product.symbolicFallback
        ? truncateSeoText(
            `${product.name} (${product.category}) em ${product.store}. Confira detalhes, validade e condições disponíveis antes de comprar na ${SITE_NAME}.`,
            158,
          )
        : truncateSeoText(
            `${product.name} em ${product.store}: ${product.description || `confira preço, validade e condições de compra na ${SITE_NAME}.`}`,
            158,
          );

      return buildPageHead({
        title,
        description,
        path: `/ofertas/${params.slug}`,
        ogType: seoDecision.emitCommercialSchema ? "product" : "website",
        image: product.symbolicFallback ? undefined : product.image,
        imageAlt: product.name,
        noindex: !seoDecision.indexable,
      });
    }

    return buildPageHead({
      title: `Detalhes da oferta | ${SITE_NAME}`,
      description: `Confira preço, loja, validade e condições disponíveis para este produto antes de comprar na ${SITE_NAME}.`,
      path: `/ofertas/${params.slug}`,
      ogType: "website",
      noindex: true,
    });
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
      <Shell className="pb-[clamp(6rem,8vw,4rem)] pt-4 sm:pt-[clamp(2rem,5vw,4rem)] lg:pb-16">
        {children}
      </Shell>
    </SolPageShell>
  );
}

function ProductDetailPage() {
  const { slug } = Route.useParams();
  const { initialProduct, loadError } = Route.useLoaderData();
  const modals = useProductModals();

  const product = useResource({
    ...productQueries.bySlug(slug),
    ...(loadError ? {} : { initialData: initialProduct }),
  });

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

/** Título de seção no padrão do design system: filete laranja + rótulo em caixa alta. */
function SectionTitle({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2
      id={id}
      className="flex items-center gap-3 font-sans text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground"
    >
      <span aria-hidden className="h-px w-6 shrink-0 bg-primary" />
      {children}
    </h2>
  );
}

function Fact({
  icon: Icon,
  label,
  value,
  wide = false,
}: {
  icon: ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean }>;
  label: string;
  value: string;
  wide?: boolean;
}) {
  return (
    <div className={`rounded-2xl bg-secondary px-4 py-3.5 ${wide ? "col-span-2" : ""}`}>
      <dt className="inline-flex items-center gap-1.5 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
        <Icon className="size-3.5 shrink-0 text-primary" strokeWidth={2} aria-hidden />
        {label}
      </dt>
      <dd className="mt-1.5 text-sm font-bold text-foreground">{value}</dd>
    </div>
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
  const seoDecision = useMemo(() => evaluateOfferSeoPolicy(product), [product]);
  const showVerifiedBadge =
    Boolean(seoDecision.freshness?.shouldShowVerifiedBadge) && !unavailableReason;
  const retailerLink = getProductRetailerLink(product);
  const { redeemProduct } = useRedeem();
  const highlights = product.highlights ?? [];
  const hasComparableSavings = product.priceMode !== "free" && savings > 0;
  const ctaRef = useRef<HTMLDivElement>(null);

  const canRedeem = Boolean(retailerLink) && !unavailableReason;
  const priceLabel = productPriceLabel(product);
  const structuredData = useMemo(() => buildProductDetailStructuredData(product), [product]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />
      {/* Navegação de retorno — nunca deixa o usuário sem saída. */}
      <Link to="/ofertas" className="sol-pill-ghost text-sm">
        <ArrowLeft className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
        Voltar para as ofertas
      </Link>

      <article className="mt-5 grid gap-6 sm:mt-7 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-start lg:gap-12">
        <div className="min-w-0 lg:sticky lg:top-[calc(var(--site-header-height)+1.5rem)]">
          <ProductGallery
            image={product.image}
            gallery={product.gallery}
            name={product.name}
            discountPercentage={product.discountPercentage}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          {/* Caixa de decisão: identidade, preço e ação principal */}
          <div className="sol-card min-w-0 p-5 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-[var(--sol-strong)]">
                {product.category}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-bold text-foreground">
                <StoreIcon
                  className="size-3.5 shrink-0 text-primary"
                  strokeWidth={2.2}
                  aria-hidden
                />
                {product.store}
              </span>
              {showVerifiedBadge ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-saving/10 px-3 py-1 text-xs font-bold text-saving">
                  <BadgeCheck className="size-3.5 shrink-0" strokeWidth={2.2} aria-hidden />
                  Conferido pela equipe PescaOferta
                </span>
              ) : (
                <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-muted-foreground">
                  {unavailableReason === "expired"
                    ? "Oferta expirada"
                    : unavailableReason === "unavailable"
                      ? "Indisponível"
                      : seoDecision.freshnessState === "stale_sla"
                        ? "Rechecagem pendente"
                        : "Verificação pendente"}
                </span>
              )}
            </div>

            <h1 className="mt-4 text-[clamp(1.5rem,5.2vw,2.5rem)] font-semibold text-balance text-foreground">
              {product.name}
            </h1>

            {/* Bloco de preço em tinta Solaris: o número é o ponto focal */}
            <dl className="relative isolate bg-[var(--brand-deep,var(--ink))] text-[var(--on-brand,var(--ink-foreground))] mt-5 overflow-hidden rounded-[1.25rem] p-5 sm:p-6">
              <span
                aria-hidden
                className="pointer-events-none absolute -right-10 -top-12 -z-10 size-40 rounded-full border border-white/10"
              />
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <dt className="sr-only">Preço atual</dt>
                <dd className="font-display text-[clamp(2rem,9vw,3rem)] font-bold leading-none tracking-[-0.045em]">
                  {priceLabel}
                </dd>
                {hasComparableSavings ? (
                  <>
                    <dt className="sr-only">Preço de referência</dt>
                    <dd className="text-sm text-white/60 line-through">
                      {formatBRL(product.originalPrice)}
                    </dd>
                  </>
                ) : null}
              </div>

              {hasComparableSavings ? (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {product.discountPercentage > 0 ? (
                    <span className="rounded-full bg-[var(--pop,var(--primary))] px-3 py-1 text-xs font-bold text-[var(--on-pop,var(--primary-foreground))]">
                      -{product.discountPercentage}%
                    </span>
                  ) : null}
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-[var(--pop,oklch(0.86_0.13_158))]">
                    {formatBRL(savings)} a menos na compra
                  </span>
                </div>
              ) : null}
            </dl>

            {/* Ação principal */}
            <div className="mt-5 flex flex-col gap-3">
              <div ref={ctaRef} className="flex flex-col gap-3 sm:flex-row sm:items-center">
                {canRedeem ? (
                  <button
                    type="button"
                    className="sol-pill min-h-14 w-full gap-2 text-base sm:w-auto sm:min-w-64"
                    onClick={() => redeemProduct(product)}
                  >
                    Resgatar oferta <Cost value={product.creditsRequired} />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="sol-pill-ghost min-h-14 w-full cursor-not-allowed bg-secondary text-sm text-muted-foreground sm:w-auto sm:min-w-64"
                  >
                    {unavailableReason
                      ? formatUnavailableLabel(unavailableReason)
                      : "Link da loja indisponível"}
                  </button>
                )}

                <FavoriteButton
                  productId={product.id}
                  productName={product.name}
                  symbolicFallback={product.symbolicFallback}
                  variant="label"
                  className="w-full justify-center sm:w-auto"
                />
              </div>

              <ProductShare title={product.name} text={`${product.name} — ${product.store}`} />
            </div>

            <p className="mt-5 flex items-start gap-2.5 rounded-2xl bg-secondary px-4 py-3.5 text-xs leading-relaxed text-muted-foreground">
              <ExternalLink
                className="mt-0.5 size-4 shrink-0 text-primary"
                strokeWidth={2}
                aria-hidden
              />
              <span>{EXTERNAL_NOTICE}</span>
            </p>
          </div>

          {/* Descrição e características */}
          <section className="sol-card p-5 sm:p-8" aria-labelledby="sobre-a-oferta">
            <SectionTitle id="sobre-a-oferta">Sobre esse achado.</SectionTitle>
            <p className="mt-4 text-sm leading-relaxed text-pretty text-muted-foreground">
              {product.description}
            </p>

            {highlights.length > 0 ? (
              <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 rounded-2xl bg-secondary px-3.5 py-3 text-xs font-medium leading-relaxed text-foreground"
                  >
                    <Check
                      className="mt-0.5 size-4 shrink-0 text-primary"
                      strokeWidth={2.4}
                      aria-hidden
                    />
                    {item}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          {/* Condições e datas */}
          <section className="sol-card p-5 sm:p-8" aria-labelledby="condicoes-da-oferta">
            <SectionTitle id="condicoes-da-oferta">
              O que você precisa saber antes de comprar.
            </SectionTitle>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{product.terms}</p>

            <dl className="mt-5 grid grid-cols-2 gap-3">
              <Fact icon={StoreIcon} label="Loja responsável" value={product.store} wide />
              <Fact
                icon={RefreshCcw}
                label="Última atualização"
                value={formatDateBR(product.updatedAt ?? product.publishedAt)}
              />
              <Fact
                icon={CalendarClock}
                label="Validade da oferta"
                value={formatDateBR(product.expiresAt)}
              />
            </dl>

            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              O preço pode ter mudado desde a última conferência. Confira frete, estoque e condições
              na loja.
            </p>
          </section>
        </div>
      </article>

      {canRedeem ? (
        <ProductBuyBar
          watchRef={ctaRef}
          productName={product.name}
          priceLabel={priceLabel}
          creditsRequired={product.creditsRequired}
          onRedeem={() => redeemProduct(product)}
        />
      ) : null}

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
              onSelect={modals.openDetails}
              isLoading={relatedLoading}
              skeletonCount={4}
            />
          </div>
        </section>
      ) : null}

      <ProductModals modals={modals} />
    </>
  );
}
