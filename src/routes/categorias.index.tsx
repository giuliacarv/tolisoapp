import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useState } from "react";

import { categoryArt, CategoryIcon } from "@/components/brand/category-visual";
import { SolFooter } from "@/components/home3/sol-footer";
import { SITE_NAME } from "@/config/site";
import { useResource } from "@/hooks/use-async-resource";
import { buildPageHead, buildWebPageStructuredData } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { categoryQueries, productQueries } from "@/services";

const TITLE = `Categorias de Ofertas, Promoções e Achados | ${SITE_NAME}`;
const DESCRIPTION = `Navegue pelas categorias de ofertas da ${SITE_NAME}: tecnologia, casa, beleza, moda e muito mais. Encontre descontos reais e confira condições nas lojas.`;
const STRUCTURED_DATA = buildWebPageStructuredData({
  type: "CollectionPage",
  title: TITLE,
  description: DESCRIPTION,
  path: "/categorias",
  breadcrumbs: [
    { name: "Início", path: "/" },
    { name: "Categorias", path: "/categorias" },
  ],
});

export const Route = createFileRoute("/categorias/")({
  loader: async ({ context }) => {
    const [initialCategories, initialProducts] = await Promise.all([
      context.queryClient.ensureQueryData(categoryQueries.list()).catch(() => undefined),
      context.queryClient.ensureQueryData(productQueries.list()).catch(() => undefined),
    ]);
    return { initialCategories, initialProducts };
  },
  head: () =>
    buildPageHead({
      title: TITLE,
      description: DESCRIPTION,
      path: "/categorias",
      ogType: "website",
    }),
  component: CategoriesPage,
});

function CategoriesPage() {
  const { initialCategories, initialProducts } = Route.useLoaderData();
  const categories = useResource({
    ...categoryQueries.list(),
    ...(initialCategories !== undefined ? { initialData: initialCategories } : {}),
  });
  const products = useResource({
    ...productQueries.list(),
    ...(initialProducts !== undefined ? { initialData: initialProducts } : {}),
  });
  const [activeId, setActiveId] = useState<string | null>(null);
  const list = categories.data ?? [];
  const active = list.find((category) => category.id === activeId) ?? list[0];
  const activeLabel = active?.label.trim().toLowerCase() ?? "";
  const offers = (products.data ?? []).filter(
    (product) =>
      active &&
      (product.categoryId === active.id || product.category.trim().toLowerCase() === activeLabel),
  );
  const art = active ? categoryArt(active.iconName) : null;

  return (
    <div className="theme-solaris tl bg-[var(--ground)] text-[var(--ink)]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: STRUCTURED_DATA }} />
      <main id="sol-conteudo" tabIndex={-1} className="mx-auto w-full max-w-[1280px] lg:px-20">
        <h1 className="disp sr-only m-0 lg:not-sr-only lg:py-8 lg:text-[48px]">Categorias</h1>

        {categories.status === "loading" ? (
          <p role="status" className="p-6">
            Carregando categorias...
          </p>
        ) : categories.status === "error" ? (
          <div role="alert" className="p-6">
            <p>Não conseguimos carregar as categorias agora.</p>
            <button type="button" className="tl-btn tl-btn--ghost" onClick={categories.refetch}>
              Tentar novamente
            </button>
          </div>
        ) : active && art ? (
          <div className="flex flex-col gap-8">
            <div className="flex items-start gap-4 pt-4 lg:gap-8 lg:pt-0">
              <div
                role="group"
                aria-label="Categorias"
                className="flex w-[92px] shrink-0 flex-col gap-1 rounded-r-3xl bg-[var(--tint)] p-1.5 lg:w-[220px] lg:rounded-3xl lg:p-3"
              >
                {list.map((category) => {
                  const current = category.id === active.id;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      aria-pressed={current}
                      onClick={() => setActiveId(category.id)}
                      className={cn(
                        "flex cursor-pointer flex-col items-center gap-1.5 rounded-[20px] border-0 bg-transparent px-1 py-2 text-center text-[11px] font-bold text-[var(--ink)] lg:flex-row lg:gap-3 lg:text-left lg:text-sm",
                        current && "!bg-[var(--ink)] !text-[var(--surface)]",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-11 shrink-0 place-items-center rounded-[14px] bg-[var(--surface)] text-[var(--ink)]",
                          current && "!bg-[var(--pop)]",
                        )}
                      >
                        <CategoryIcon name={category.iconName} />
                      </span>
                      {category.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-4 pr-4 lg:pr-0">
                <Link
                  to="/categorias/$slug"
                  params={{ slug: active.slug }}
                  className={cn(
                    "relative flex min-h-[110px] flex-col justify-between overflow-hidden rounded-3xl p-4 no-underline lg:min-h-[220px] lg:p-8",
                    art.tone,
                  )}
                >
                  <h2 className="disp m-0 max-w-[75%] text-[26px] leading-none lg:text-[56px]">
                    {active.label}
                  </h2>
                  <span className="relative z-10 flex items-center gap-1 text-[13px] font-bold">
                    Ver todos os achados <ChevronRight className="size-4" aria-hidden />
                  </span>
                  <img
                    src={art.glyph}
                    alt=""
                    className="absolute -bottom-3 -right-2 w-[76px] -rotate-[10deg] lg:w-[220px]"
                  />
                </Link>

                <p className="m-0 text-[15px] text-[var(--ink-soft)]">{active.description}</p>
                {offers.length > 0 ? (
                  <ul className="m-0 list-none p-0">
                    {offers.map((product) => (
                      <li key={product.id} className="border-b border-[var(--line)]">
                        <Link
                          to="/ofertas/$slug"
                          params={{ slug: product.slug }}
                          className="flex min-h-[46px] items-center justify-between gap-3 py-1.5 text-[15px] text-[var(--ink-soft)] no-underline"
                        >
                          {product.name}
                          <ChevronRight className="size-4 shrink-0" aria-hidden />
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>

            {/* Links diretos indexáveis para cada página de categoria (SSR + crawlers) */}
            <nav aria-label="Todas as páginas de categorias" className="px-4 pb-6 lg:px-0 lg:pb-8">
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {list.map((category) => (
                  <li key={category.id}>
                    <Link
                      to="/categorias/$slug"
                      params={{ slug: category.slug }}
                      className="tl-chip !min-h-11 no-underline"
                    >
                      {category.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        ) : null}
      </main>
      <div className="hidden lg:block">
        <SolFooter />
      </div>
    </div>
  );
}
