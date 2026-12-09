import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, ChevronRight, SearchX } from "lucide-react";

import { categoryArt } from "@/components/brand/category-visual";
import { ProductModals } from "@/components/home/product-modals";
import { Shell, SolPageShell } from "@/components/home3/shell";
import { SolProductGrid } from "@/components/home3/sol-product-grid";
import { SITE_NAME } from "@/config/site";
import { useResource } from "@/hooks/use-async-resource";
import { useProductModals } from "@/hooks/use-product-modals";
import {
  buildPageHead,
  buildWebPageStructuredData,
  formatPageTitle,
  truncateSeoText,
} from "@/lib/seo";
import { cn } from "@/lib/utils";
import { categoryQueries, productQueries } from "@/services";
import type { Category } from "@/types";

export const Route = createFileRoute("/categorias/$slug")({
  loader: async ({ context, params }) => {
    let initialCategory: Category | null = null;
    try {
      initialCategory = await context.queryClient.ensureQueryData(
        categoryQueries.bySlug(params.slug),
      );
    } catch {
      return {
        initialCategory: null as Category | null,
        initialCategories: undefined,
        initialProducts: undefined,
        loadError: true,
      };
    }

    if (!initialCategory) {
      throw notFound();
    }

    const [initialCategories, initialProducts] = await Promise.all([
      context.queryClient.ensureQueryData(categoryQueries.list()).catch(() => undefined),
      context.queryClient.ensureQueryData(productQueries.list()).catch(() => undefined),
    ]);

    return { initialCategory, initialCategories, initialProducts, loadError: false };
  },
  head: ({ params, loaderData }) => {
    const category = loaderData?.initialCategory ?? null;
    const loadError = loaderData?.loadError ?? false;

    if (!category && !loadError) {
      return buildPageHead({
        title: `Categoria não encontrada | ${SITE_NAME}`,
        description: `Esta categoria não foi encontrada na ${SITE_NAME}. Explore ofertas e cupons online nas demais categorias.`,
        path: `/categorias/${params.slug}`,
        noindex: true,
      });
    }

    if (!category) {
      return buildPageHead({
        title: `Categorias de Ofertas | ${SITE_NAME}`,
        description: `Explore ofertas e descontos por categoria na ${SITE_NAME}.`,
        path: `/categorias/${params.slug}`,
        noindex: true,
      });
    }

    const title = formatPageTitle(`Ofertas de ${category.label}`, 60);
    const description = truncateSeoText(
      `${category.description} Confira ofertas de ${category.label} na ${SITE_NAME} e valide preço, frete e condições direto na loja.`,
      158,
    );

    return buildPageHead({
      title,
      description,
      path: `/categorias/${category.slug}`,
      ogType: "website",
    });
  },
  component: CategoryHubPage,
  notFoundComponent: () => (
    <SolPageShell mainId="categoria-nao-encontrada">
      <Shell className="py-12">
        <CategoryNotFound />
      </Shell>
    </SolPageShell>
  ),
});

function CategoryNotFound() {
  return (
    <div className="tl mx-auto flex max-w-lg flex-col items-center gap-3.5 rounded-[28px] bg-[var(--surface)] px-6 py-12 text-center ring-1 ring-[var(--line)]">
      <span
        aria-hidden
        className="grid size-14 place-items-center rounded-2xl bg-[var(--tint)] text-[var(--brand)]"
      >
        <SearchX className="size-6" />
      </span>
      <h1 className="disp mt-1 text-balance text-[28px] text-[var(--ink)] lg:text-[34px]">
        Categoria não encontrada.
      </h1>
      <p className="text-pretty text-sm !leading-[1.6] text-[var(--ink-soft)]">
        O endereço pode estar incorreto ou esta categoria não está disponível agora.
      </p>
      <Link to="/categorias" className="tl-btn tl-btn--brand tl-btn--sm mt-3 !min-h-11">
        <ArrowLeft className="size-4" aria-hidden />
        Ver todas as categorias
      </Link>
    </div>
  );
}

function CategoryHubPage() {
  const { slug } = Route.useParams();
  const { initialCategory, initialCategories, initialProducts, loadError } = Route.useLoaderData();
  const modals = useProductModals();

  const categoryResource = useResource({
    ...categoryQueries.bySlug(slug),
    ...(loadError ? {} : { initialData: initialCategory }),
  });
  const categoriesResource = useResource({
    ...categoryQueries.list(),
    ...(initialCategories !== undefined ? { initialData: initialCategories } : {}),
  });
  const productsResource = useResource({
    ...productQueries.list(),
    ...(initialProducts !== undefined ? { initialData: initialProducts } : {}),
  });

  const category = categoryResource.data;

  if (categoryResource.isLoading && !category) {
    return (
      <SolPageShell mainId="categoria-conteudo">
        <Shell className="py-12">
          <p role="status" className="text-sm text-[var(--ink-soft)]">
            Carregando categoria...
          </p>
        </Shell>
      </SolPageShell>
    );
  }

  if (categoryResource.error && !category) {
    return (
      <SolPageShell mainId="categoria-erro">
        <Shell className="py-12">
          <div
            role="alert"
            className="tl mx-auto flex max-w-lg flex-col items-center gap-3 rounded-[28px] bg-[var(--surface)] p-8 text-center ring-1 ring-[var(--line)]"
          >
            <h1 className="disp text-[26px] text-[var(--ink)]">
              Não conseguimos carregar esta categoria agora.
            </h1>
            <p className="text-sm text-[var(--ink-soft)]">{categoryResource.error}</p>
            <button
              type="button"
              onClick={categoryResource.refetch}
              className="tl-btn tl-btn--brand tl-btn--sm mt-2 !min-h-11"
            >
              Tentar novamente
            </button>
          </div>
        </Shell>
      </SolPageShell>
    );
  }

  if (!category) {
    return (
      <SolPageShell mainId="categoria-nao-encontrada">
        <Shell className="py-12">
          <CategoryNotFound />
        </Shell>
      </SolPageShell>
    );
  }

  const art = categoryArt(category.iconName);
  const allProducts = productsResource.data ?? [];
  const normalizedLabel = category.label.trim().toLowerCase();
  const categoryOffers = allProducts.filter(
    (product) =>
      product.categoryId === category.id ||
      product.category.trim().toLowerCase() === normalizedLabel,
  );
  const siblingCategories = (categoriesResource.data ?? []).filter(
    (item) => item.id !== category.id,
  );

  const structuredData = buildWebPageStructuredData({
    type: "CollectionPage",
    title: formatPageTitle(`Ofertas de ${category.label}`, 60),
    description: truncateSeoText(
      `${category.description} Confira ofertas de ${category.label} na ${SITE_NAME}.`,
      158,
    ),
    path: `/categorias/${category.slug}`,
    breadcrumbs: [
      { name: "Início", path: "/" },
      { name: "Categorias", path: "/categorias" },
      { name: category.label, path: `/categorias/${category.slug}` },
    ],
  });

  return (
    <SolPageShell mainId="categoria-conteudo">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />

      <div className="tl py-5 lg:py-8">
        <Shell className="!px-3 lg:!px-0">
          <nav aria-label="Navegação estrutural" className="mb-4 lg:mb-6">
            <ol className="m-0 flex list-none flex-wrap items-center gap-x-1.5 gap-y-1 p-0 text-xs font-semibold text-[var(--ink-soft)]">
              <li>
                <Link
                  to="/"
                  className="inline-flex min-h-11 items-center text-[var(--brand)] no-underline hover:underline lg:min-h-8"
                >
                  Início
                </Link>
              </li>
              <li aria-hidden>
                <ChevronRight className="size-3.5" />
              </li>
              <li>
                <Link
                  to="/categorias"
                  className="inline-flex min-h-11 items-center text-[var(--brand)] no-underline hover:underline lg:min-h-8"
                >
                  Categorias
                </Link>
              </li>
              <li aria-hidden>
                <ChevronRight className="size-3.5" />
              </li>
              <li aria-current="page" className="text-[var(--ink)]">
                {category.label}
              </li>
            </ol>
          </nav>

          <section
            aria-labelledby="categoria-titulo"
            className={cn(
              "relative overflow-hidden rounded-[28px] px-5 py-6 sm:px-8 sm:py-8 lg:rounded-[36px] lg:px-12 lg:py-10",
              art.tone,
            )}
          >
            <div className="relative z-10 flex max-w-2xl flex-col gap-3">
              <h1
                id="categoria-titulo"
                className="disp m-0 text-balance text-[34px] leading-[0.95] sm:text-[46px] lg:text-[58px]"
              >
                Ofertas de {category.label}
              </h1>
              <p className="m-0 max-w-[54ch] text-pretty text-[15px] !leading-[1.55] sm:text-[18px]">
                {category.description} Confira preço, validade e condições diretamente na loja antes
                de concluir sua compra.
              </p>
              <div className="mt-2 flex flex-wrap gap-2.5">
                <Link
                  to="/ofertas"
                  search={{ q: category.label }}
                  className="tl-btn tl-btn--sm !min-h-11 !bg-[var(--ink)] !text-[var(--surface)]"
                >
                  Filtrar no catálogo completo
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link to="/cupons" className="tl-btn tl-btn--ghost tl-btn--sm !min-h-11">
                  Ver cupons de lojas
                </Link>
              </div>
            </div>
            <img
              src={art.glyph}
              alt=""
              className="pointer-events-none absolute -bottom-4 -right-3 hidden w-[180px] -rotate-[10deg] md:block lg:right-8 lg:w-[230px]"
            />
          </section>

          <section aria-labelledby="ofertas-da-categoria" className="mt-8 flex flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 id="ofertas-da-categoria" className="disp m-0 text-[26px] lg:text-[34px]">
                Achados em {category.label}
              </h2>
              <Link to="/ofertas" className="tl-btn tl-btn--quiet tl-btn--sm !min-h-11">
                Ver todas as ofertas
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>

            {productsResource.error ? (
              <div
                role="alert"
                className="flex flex-col items-center gap-3 rounded-[24px] bg-[var(--surface)] p-6 text-center ring-1 ring-[var(--line)]"
              >
                <p className="m-0 text-sm font-semibold text-[var(--ink)]">
                  Não conseguimos carregar as ofertas desta categoria agora.
                </p>
                <p className="m-0 text-xs text-[var(--ink-soft)]">{productsResource.error}</p>
                <button
                  type="button"
                  onClick={productsResource.refetch}
                  disabled={productsResource.isFetching}
                  aria-busy={productsResource.isFetching}
                  className="tl-btn tl-btn--brand tl-btn--sm mt-1 !min-h-11"
                >
                  {productsResource.isFetching ? "Tentando novamente…" : "Tentar novamente"}
                </button>
              </div>
            ) : productsResource.isLoading || categoryOffers.length > 0 ? (
              <SolProductGrid
                products={categoryOffers}
                onSelect={modals.openDetails}
                isLoading={productsResource.isLoading}
                skeletonCount={4}
              />
            ) : (
              <div className="rounded-[24px] bg-[var(--surface)] p-6 text-center ring-1 ring-[var(--line)]">
                <p className="m-0 text-sm text-[var(--ink-soft)]">
                  Explore o catálogo completo de ofertas ou confira os guias do Manual do Liso.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  <Link to="/ofertas" className="tl-btn tl-btn--brand tl-btn--sm !min-h-11">
                    Explorar ofertas
                  </Link>
                  <Link to="/blog" className="tl-btn tl-btn--ghost tl-btn--sm !min-h-11">
                    Ler Manual do Liso
                  </Link>
                </div>
              </div>
            )}
          </section>

          {siblingCategories.length > 0 ? (
            <section
              aria-labelledby="outras-categorias"
              className="mt-10 border-t border-[var(--line)] pt-8"
            >
              <h2 id="outras-categorias" className="disp m-0 text-[22px] lg:text-[28px]">
                Explore outras categorias
              </h2>
              <ul className="m-0 mt-4 flex list-none flex-wrap gap-2 p-0">
                {siblingCategories.map((item) => (
                  <li key={item.id}>
                    <Link
                      to="/categorias/$slug"
                      params={{ slug: item.slug }}
                      className="tl-chip !min-h-11 no-underline"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </Shell>
      </div>

      <ProductModals modals={modals} />
    </SolPageShell>
  );
}
