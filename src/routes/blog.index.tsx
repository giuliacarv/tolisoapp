/**
 * BLOG PÚBLICO (`/blog`) — MANUAL DO LISO
 * ---------------------------------------------------------------------------
 * Copy oficial de `docs/copywriting/pages/26_blog/COPY.md`.
 * Exibe exclusivamente artigos publicados; loading, vazio, sem resultados e
 * erro permanecem estados distintos e acessíveis. Filtros sincronizam na URL.
 */

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, ChevronDown, RefreshCcw, Search, X } from "lucide-react";

import { BlogFeaturedCard, BlogPostCard } from "@/components/blog/blog-post-card";
import { Shell, SolPageShell } from "@/components/home3/shell";
import { SITE_NAME } from "@/config/site";
import {
  BLOG_CATEGORY_IDS,
  BLOG_SORT_OPTIONS,
  type BlogCategoryId,
  type BlogFilterState,
  type BlogSortId,
} from "@/domain/blog";
import { useBlogCatalog } from "@/hooks/use-blog";
import { buildPageHead, buildWebPageStructuredData } from "@/lib/seo";
import { listPublishedBlogPostsFn } from "@/services/blog-service";

const TITLE = `Manual do Liso: Guias para Economizar Online | ${SITE_NAME}`;
const DESCRIPTION = `Guias práticos para identificar falsas promoções, usar cupons de desconto e fazer compras online mais inteligentes. Leia o blog editorial da ${SITE_NAME}.`;
const STRUCTURED_DATA = buildWebPageStructuredData({
  type: "Blog",
  title: TITLE,
  description: DESCRIPTION,
  path: "/blog",
  breadcrumbs: [
    { name: "Início", path: "/" },
    { name: "Blog", path: "/blog" },
  ],
});

const VALID_SORT_IDS = new Set<BlogSortId>(BLOG_SORT_OPTIONS.map((option) => option.id));
const VALID_CATEGORY_IDS = new Set<BlogCategoryId>(BLOG_CATEGORY_IDS);

export interface BlogIndexSearch {
  readonly q?: string;
  readonly categoria?: BlogCategoryId;
  readonly tag?: string;
  readonly ordem?: BlogSortId;
}

function validateBlogIndexSearch(search: Record<string, unknown>): BlogIndexSearch {
  const rawQ = typeof search.q === "string" ? search.q.slice(0, 120) : "";
  const q = rawQ.trim() ? rawQ : undefined;

  const rawCategoria = typeof search.categoria === "string" ? search.categoria : "";
  const categoria = VALID_CATEGORY_IDS.has(rawCategoria as BlogCategoryId)
    ? (rawCategoria as BlogCategoryId)
    : undefined;

  const rawTag = typeof search.tag === "string" ? search.tag.trim().toLowerCase().slice(0, 40) : "";
  const tag = rawTag || undefined;

  const rawOrdem = typeof search.ordem === "string" ? search.ordem : "";
  const ordem =
    rawOrdem && rawOrdem !== "recent" && VALID_SORT_IDS.has(rawOrdem as BlogSortId)
      ? (rawOrdem as BlogSortId)
      : undefined;

  const next: {
    q?: string;
    categoria?: BlogCategoryId;
    tag?: string;
    ordem?: BlogSortId;
  } = {};
  if (q) next.q = q;
  if (categoria) next.categoria = categoria;
  if (tag) next.tag = tag;
  if (ordem) next.ordem = ordem;
  return next;
}

function toBlogIndexSearch(filters: BlogFilterState): BlogIndexSearch {
  const next: {
    q?: string;
    categoria?: BlogCategoryId;
    tag?: string;
    ordem?: BlogSortId;
  } = {};
  if (filters.term.trim()) next.q = filters.term.trim().slice(0, 120);
  if (filters.category !== "all") next.categoria = filters.category;
  if (filters.tag?.trim()) next.tag = filters.tag.trim().toLowerCase().slice(0, 40);
  if (filters.sort !== "recent") next.ordem = filters.sort;
  return next;
}

export const Route = createFileRoute("/blog/")({
  validateSearch: validateBlogIndexSearch,
  loaderDeps: ({ search }) => ({
    hasQueryFilters: Boolean(search.q || search.categoria || search.tag || search.ordem),
  }),
  loader: async ({ deps }) => {
    const response = await listPublishedBlogPostsFn();
    return {
      initialPosts: response.kind === "ok" ? [...response.posts] : undefined,
      hasQueryFilters: deps.hasQueryFilters,
    };
  },
  head: ({ loaderData }) =>
    buildPageHead({
      title: TITLE,
      description: DESCRIPTION,
      path: "/blog",
      ogType: "website",
      noindex: loaderData?.hasQueryFilters ?? false,
    }),
  component: BlogIndexPage,
});

function BlogListSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Carregando artigos do blog"
      className="grid gap-6 md:grid-cols-2 xl:grid-cols-3"
    >
      {Array.from({ length: 3 }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col gap-3 rounded-[26px] bg-[var(--surface)] p-6 ring-1 ring-[var(--line)]"
        >
          <div className="h-5 w-28 rounded-full bg-[var(--tint)] motion-safe:animate-pulse" />
          <div className="h-8 w-full rounded-xl bg-[var(--tint)] motion-safe:animate-pulse" />
          <div className="h-16 w-full rounded-xl bg-[var(--tint)] motion-safe:animate-pulse" />
          <div className="mt-2 h-4 w-1/2 rounded-full bg-[var(--tint)] motion-safe:animate-pulse" />
        </div>
      ))}
    </div>
  );
}

function BlogIndexPage() {
  const search = Route.useSearch();
  const { initialPosts } = Route.useLoaderData();
  const navigate = useNavigate();
  const [termInput, setTermInput] = useState(search.q ?? "");
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Preserva o termo digitado caso o usuário comece a buscar antes da hidratação SSR.
  useEffect(() => {
    const domValue = searchInputRef.current?.value;
    if (domValue && !search.q) {
      setTermInput(domValue);
    }
  }, [search.q]);

  // Sincroniza o input quando o usuário navega pelo histórico (Voltar/Avançar) ou via links com `?q=`
  useEffect(() => {
    const urlTerm = search.q ?? "";
    setTermInput((prev) => (prev.trim() === urlTerm.trim() ? prev : urlTerm));
  }, [search.q]);

  const controlledFilters = useMemo<BlogFilterState>(
    () => ({
      term: termInput,
      category: search.categoria ?? "all",
      tag: search.tag ?? null,
      sort: search.ordem ?? "recent",
    }),
    [search.categoria, search.ordem, search.tag, termInput],
  );

  const blog = useBlogCatalog({
    initialPosts,
    filters: controlledFilters,
    onFiltersChange: (next, reason) => {
      if (reason === "term") {
        setTermInput(next.term);
      } else if (reason === "reset") {
        setTermInput("");
      }
      void navigate({
        to: "/blog",
        search: toBlogIndexSearch(next),
        replace: reason === "term",
        resetScroll: false,
      });
    },
  });

  function scrollToResults() {
    if (typeof window === "undefined") return;
    const target = document.getElementById("blog-resultados");
    if (!target) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void navigate({
      to: "/blog",
      search: toBlogIndexSearch(controlledFilters),
      replace: true,
      resetScroll: false,
    });
    scrollToResults();
  }

  const totalPublished = blog.allPosts.length;
  const totalFiltered = blog.results.length;
  const hasMixedCovers =
    blog.gridPosts.some((post) => Boolean(post.coverImageUrl)) &&
    blog.gridPosts.some((post) => !post.coverImageUrl);
  const gridColsClass =
    blog.gridPosts.length <= 2
      ? "grid gap-6 md:grid-cols-2"
      : "grid gap-6 md:grid-cols-2 xl:grid-cols-3";

  const resultsSummaryLabel = blog.hasActiveFilters
    ? `Mostrando ${totalFiltered} de ${totalPublished} ${totalPublished === 1 ? "artigo" : "artigos"}`
    : totalFiltered === 1
      ? "1 artigo publicado"
      : `${totalFiltered} artigos publicados`;

  return (
    <SolPageShell mainId="blog-conteudo">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: STRUCTURED_DATA }} />
      {/* Hero editorial Feira compacto para manter categorias e destaque acima da dobra */}
      <section className="tl pb-1 pt-2 lg:pt-2">
        <Shell className="!px-3 lg:!px-0">
          <div className="rounded-[28px] bg-[var(--brand)] px-5 py-5 text-[var(--on-brand)] sm:px-7 sm:py-6 lg:rounded-[34px] lg:px-10 lg:py-8">
            <div className="flex flex-col gap-3.5 lg:max-w-3xl">
              <h1 className="disp text-balance text-[30px] leading-[0.96] text-[var(--on-brand)] sm:text-[40px] lg:text-[48px]">
                O Manual de quem não gosta de jogar dinheiro fora.
              </h1>

              <p className="max-w-[58ch] text-pretty text-[15px] !leading-[1.55] text-[var(--on-brand)]/90 lg:text-[17px]">
                Não é só sobre ganhar desconto. É sobre parar de perder dinheiro. Aprenda a
                identificar falsas promoções, escapar de ciladas, encontrar bons negócios e fazer
                seu dinheiro render mais.
              </p>

              <form
                role="search"
                aria-label="Buscar artigos no Manual do Liso"
                method="get"
                action="/blog"
                onSubmit={handleSearchSubmit}
                className="tl-search mt-1 !min-h-[54px] max-w-2xl !gap-1.5 !pl-3.5 !pr-1.5 sm:!min-h-[60px] sm:!gap-2 sm:!pl-5"
              >
                <Search className="size-4 shrink-0 text-[var(--ink-soft)] sm:size-5" aria-hidden />
                <input
                  ref={searchInputRef}
                  id="busca-blog"
                  name="q"
                  type="search"
                  value={blog.filters.term}
                  onChange={(event) => blog.setTerm(event.target.value)}
                  placeholder="O que você quer aprender?"
                  aria-label="O que você quer aprender?"
                  maxLength={120}
                  className="!min-h-11 py-2 !text-[14px] sm:!text-base"
                />
                {blog.filters.term ? (
                  <button
                    type="button"
                    onClick={() => blog.setTerm("")}
                    aria-label="Limpar busca"
                    className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-[var(--ink-soft)] hover:bg-[var(--tint)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                ) : null}
                <button
                  type="submit"
                  className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-[var(--ink)] px-4 text-sm font-bold text-[var(--surface)] transition-colors hover:bg-[var(--brand-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] sm:px-5"
                >
                  Buscar
                </button>
              </form>
            </div>
          </div>
        </Shell>
      </section>

      {/* Filtros + listagem de artigos publicados */}
      <section id="blog-resultados" className="tl scroll-mt-24 pb-12 pt-5 lg:pt-6">
        <Shell className="!px-3 lg:!px-0">
          {blog.isLoading ? (
            <BlogListSkeleton />
          ) : blog.error ? (
            <div
              role="alert"
              className="mx-auto flex max-w-lg flex-col items-center gap-3 rounded-[28px] bg-[var(--surface)] p-8 text-center ring-1 ring-[var(--line)]"
            >
              <p className="text-base font-bold text-[var(--ink)]">
                Não conseguimos carregar os artigos agora.
              </p>
              <p className="text-pretty text-sm text-[var(--ink-soft)]">{blog.error}</p>
              <button
                type="button"
                onClick={blog.refetch}
                disabled={blog.isFetching}
                aria-busy={blog.isFetching}
                className="tl-btn tl-btn--brand tl-btn--sm mt-3 !min-h-11"
              >
                <RefreshCcw className="size-4" aria-hidden />
                {blog.isFetching ? "Tentando novamente…" : "Tentar novamente"}
              </button>
            </div>
          ) : totalPublished === 0 ? (
            <div className="mx-auto flex max-w-xl flex-col items-center gap-3.5 rounded-[28px] bg-[var(--surface)] px-6 py-12 text-center ring-1 ring-[var(--line)]">
              <span
                aria-hidden
                className="grid size-14 place-items-center rounded-2xl bg-[var(--tint)] text-[var(--brand)]"
              >
                <BookOpen className="size-6" />
              </span>
              <h2 className="disp mt-1 text-balance text-[26px] text-[var(--ink)] lg:text-[32px]">
                Estamos preparando os primeiros conteúdos do Manual do Liso.
              </h2>
              <p className="max-w-[44ch] text-pretty text-sm !leading-[1.6] text-[var(--ink-soft)]">
                Assim que os artigos forem revisados e publicados pela curadoria, eles aparecem por
                aqui.
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-3">
                <Link to="/" className="tl-btn tl-btn--brand tl-btn--sm !min-h-11">
                  <ArrowLeft className="size-4" aria-hidden />
                  Voltar ao início
                </Link>
                <Link to="/ofertas" className="tl-btn tl-btn--ghost tl-btn--sm !min-h-11">
                  Ver ofertas
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-7">
              {/* Barra de categorias (somente com conteúdo publicado) e ordenação */}
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div
                  role="group"
                  aria-label="Categorias do blog"
                  className="flex flex-wrap items-center gap-2"
                >
                  <button
                    type="button"
                    className="tl-chip !min-h-11"
                    aria-pressed={blog.filters.category === "all"}
                    onClick={() => blog.setCategory("all")}
                  >
                    Todos ({totalPublished})
                  </button>
                  {blog.categoryOptions.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      className="tl-chip !min-h-11"
                      aria-pressed={blog.filters.category === cat.id}
                      onClick={() => blog.setCategory(cat.id)}
                    >
                      {cat.label} ({cat.count})
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
                  <p
                    role="status"
                    aria-live="polite"
                    className="text-xs font-semibold text-[var(--ink-soft)]"
                  >
                    {resultsSummaryLabel}
                  </p>
                  <label htmlFor="ordenar-blog" className="sr-only">
                    Ordenar artigos
                  </label>
                  <div className="relative inline-flex items-center">
                    <select
                      id="ordenar-blog"
                      value={blog.filters.sort}
                      onChange={(event) => blog.setSort(event.target.value as BlogSortId)}
                      className="h-11 min-h-11 cursor-pointer appearance-none rounded-full border border-[var(--line)] bg-[var(--surface)] pl-4 pr-10 text-xs font-semibold text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
                    >
                      {BLOG_SORT_OPTIONS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      aria-hidden
                      className="pointer-events-none absolute right-3.5 size-4 text-[var(--ink-soft)]"
                    />
                  </div>
                </div>
              </div>

              {blog.filters.tag ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[var(--ink-soft)]">
                    Filtrando por tema:
                  </span>
                  <Link
                    to="/blog"
                    search={toBlogIndexSearch({ ...blog.filters, tag: null })}
                    aria-label={`Remover filtro do tema ${blog.filters.tag}`}
                    className="tl-chip !min-h-11 !bg-[var(--ink)] !text-[var(--surface)] no-underline !shadow-none"
                  >
                    #{blog.filters.tag}
                    <X className="size-3.5" aria-hidden />
                  </Link>
                </div>
              ) : null}

              {/* Sem resultados após filtros */}
              {totalFiltered === 0 ? (
                <div className="mx-auto flex max-w-lg flex-col items-center gap-3 rounded-[28px] bg-[var(--surface)] px-6 py-10 text-center ring-1 ring-[var(--line)]">
                  <p className="text-base font-bold text-[var(--ink)]">
                    Não encontramos artigos para essa busca.
                  </p>
                  <p className="text-pretty text-sm !leading-[1.6] text-[var(--ink-soft)]">
                    Tente outro termo ou volte para todas as categorias publicadas.
                  </p>
                  <button
                    type="button"
                    onClick={blog.reset}
                    className="tl-btn tl-btn--brand tl-btn--sm mt-2 !min-h-11"
                  >
                    Limpar filtros
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-7">
                  {blog.featuredPost ? (
                    <BlogFeaturedCard post={blog.featuredPost} activeTag={blog.filters.tag} />
                  ) : null}

                  {blog.gridPosts.length > 0 ? (
                    <div className={gridColsClass}>
                      {blog.gridPosts.map((post) => (
                        <BlogPostCard
                          key={post.id}
                          post={post}
                          activeTag={blog.filters.tag}
                          showPlaceholderBand={hasMixedCovers}
                        />
                      ))}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          )}
        </Shell>
      </section>
    </SolPageShell>
  );
}
