/**
 * ARTIGO DO BLOG (`/blog/$slug`) — MANUAL DO LISO
 * ---------------------------------------------------------------------------
 * Copy oficial de `docs/copywriting/pages/27_artigo/COPY.md`.
 * Carrega dados reais pelo loader (SEO/OG/canonical no SSR) e revalida com
 * TanStack Query; nunca publica ou expõe rascunhos.
 */

import { useEffect, useMemo, useState } from "react";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  ListTree,
  RefreshCcw,
  SearchX,
  Share2,
  UserRound,
} from "lucide-react";

import { BlogCategoryBadge, BlogPostCard } from "@/components/blog/blog-post-card";
import { MarkdownContent } from "@/components/blog/markdown-content";
import { Shell, SolPageShell } from "@/components/home3/shell";
import { CANONICAL_SITE_URL, SITE_NAME } from "@/config/site";
import { extractBlogHeadings, type PublicBlogPost } from "@/domain/blog";
import { evaluateBlogPostSeoPolicy } from "@/domain/seo";
import { useResource } from "@/hooks/use-async-resource";
import { formatDateBR } from "@/lib/format";
import { applySsrRobotsHeader, markSsrBackendUnavailable } from "@/lib/seo-http";
import {
  buildBlogPostStructuredData,
  buildCanonicalUrl,
  buildPageHead,
  formatPageTitle,
  truncateSeoText,
} from "@/lib/seo";
import { blogQueries } from "@/services";
import { getPublishedBlogPostBySlugFn } from "@/services/blog-service";

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params }) => {
    const response = await getPublishedBlogPostBySlugFn({ data: { slug: params.slug } });
    if (response.kind === "error") {
      markSsrBackendUnavailable();
      return { initialPost: null as PublicBlogPost | null, loadError: response.message };
    }
    if (!response.post) {
      throw notFound();
    }
    const seoDecision = evaluateBlogPostSeoPolicy(response.post);
    if (!seoDecision.indexable) {
      applySsrRobotsHeader("noindex, follow");
    }
    return { initialPost: response.post, loadError: null as string | null };
  },
  head: ({ params, loaderData }) => {
    const post = loaderData?.initialPost ?? null;
    const loadError = loaderData?.loadError ?? null;

    if (!post && !loadError) {
      return buildPageHead({
        title: `Artigo não encontrado | ${SITE_NAME}`,
        description: `Este artigo não foi encontrado ou foi arquivado no blog da ${SITE_NAME}. Explore outros guias de economia online.`,
        path: `/blog/${params.slug}`,
        noindex: true,
      });
    }

    const seoDecision = post ? evaluateBlogPostSeoPolicy(post) : null;
    const title = post
      ? formatPageTitle(post.seoTitle || post.title, 60)
      : `Manual do Liso | ${SITE_NAME}`;
    const description = truncateSeoText(
      post?.seoDescription ||
        post?.excerpt ||
        `Aprenda sobre promoções, cupons e decisões de compra no blog da ${SITE_NAME}.`,
      160,
    );

    return buildPageHead({
      title,
      description,
      path: `/blog/${params.slug}`,
      ogType: post ? "article" : "website",
      image: post?.coverImageUrl ?? undefined,
      imageAlt: post?.coverImageAlt || post?.title,
      noindex: Boolean((loadError && !post) || (seoDecision && !seoDecision.indexable)),
      extraMeta: post
        ? [
            { property: "article:published_time", content: post.publishedAt },
            { property: "article:modified_time", content: post.updatedAt },
            { property: "article:section", content: post.categoryLabel },
          ]
        : undefined,
    });
  },
  component: BlogArticlePage,
  notFoundComponent: () => (
    <SolPageShell mainId="artigo-nao-encontrado">
      <Shell className="py-12">
        <ArticleNotFound />
      </Shell>
    </SolPageShell>
  ),
});

function ArticleNotFound() {
  return (
    <div className="tl mx-auto flex max-w-lg flex-col items-center gap-3.5 rounded-[28px] bg-[var(--surface)] px-6 py-12 text-center ring-1 ring-[var(--line)]">
      <span
        aria-hidden
        className="grid size-14 place-items-center rounded-2xl bg-[var(--tint)] text-[var(--brand)]"
      >
        <SearchX className="size-6" />
      </span>
      <h1 className="disp mt-1 text-balance text-[28px] text-[var(--ink)] lg:text-[34px]">
        Não encontramos esse conteúdo.
      </h1>
      <p className="text-pretty text-sm !leading-[1.6] text-[var(--ink-soft)]">
        O artigo pode ter sido arquivado ou o endereço pode estar incorreto.
      </p>
      <Link to="/blog" className="tl-btn tl-btn--brand tl-btn--sm mt-3 !min-h-11">
        <ArrowLeft className="size-4" aria-hidden />
        Voltar ao Manual do Liso
      </Link>
    </div>
  );
}

function ArticleSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Carregando artigo"
      className="mx-auto flex max-w-3xl flex-col gap-5 rounded-[28px] bg-[var(--surface)] p-6 ring-1 ring-[var(--line)] lg:p-10"
    >
      <div className="h-5 w-36 rounded-full bg-[var(--tint)] motion-safe:animate-pulse" />
      <div className="h-12 w-full rounded-2xl bg-[var(--tint)] motion-safe:animate-pulse" />
      <div className="h-20 w-full rounded-2xl bg-[var(--tint)] motion-safe:animate-pulse" />
      <div className="h-64 w-full rounded-2xl bg-[var(--tint)] motion-safe:animate-pulse" />
    </div>
  );
}

function BlogArticlePage() {
  const { slug } = Route.useParams();
  const { initialPost, loadError } = Route.useLoaderData();
  const [shareFeedback, setShareFeedback] = useState<{
    readonly tone: "ok" | "error";
    readonly text: string;
  } | null>(null);
  const [activeHeadingId, setActiveHeadingId] = useState<string | null>(null);

  const postResource = useResource({
    ...blogQueries.bySlug(slug),
    initialData: loadError ? undefined : initialPost,
  });

  const post = postResource.data;
  const related = useResource(blogQueries.related(post?.id ?? null, 3));

  const headings = useMemo(() => (post ? extractBlogHeadings(post.contentMarkdown) : []), [post]);

  // Limpa feedback de compartilhamento automaticamente após alguns segundos
  useEffect(() => {
    if (!shareFeedback) return undefined;
    const timer = window.setTimeout(() => setShareFeedback(null), 4500);
    return () => window.clearTimeout(timer);
  }, [shareFeedback]);

  // Destaca a seção ativa no índice lateral conforme a leitura avança
  useEffect(() => {
    if (headings.length < 2 || typeof window === "undefined") {
      setActiveHeadingId(null);
      return undefined;
    }

    setActiveHeadingId(headings[0]?.id ?? null);

    if (typeof IntersectionObserver === "undefined") {
      return undefined;
    }

    const elements = headings
      .map((heading) => document.getElementById(heading.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveHeadingId(visible[0].target.id);
        }
      },
      { rootMargin: "-96px 0px -60% 0px", threshold: [0, 1] },
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [headings]);

  async function handleShare(article: PublicBlogPost) {
    const shareUrl =
      typeof window !== "undefined"
        ? window.location.href
        : buildCanonicalUrl(`/blog/${article.slug}`, CANONICAL_SITE_URL);
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({
          title: article.title,
          text: article.excerpt,
          url: shareUrl,
        });
        setShareFeedback({ tone: "ok", text: "Artigo compartilhado!" });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setShareFeedback({ tone: "ok", text: "Link copiado! Agora é só compartilhar." });
        return;
      }
      setShareFeedback({
        tone: "ok",
        text: "Copie o endereço na barra do navegador para compartilhar.",
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      try {
        if (typeof navigator !== "undefined" && navigator.clipboard) {
          await navigator.clipboard.writeText(shareUrl);
          setShareFeedback({ tone: "ok", text: "Link copiado! Agora é só compartilhar." });
          return;
        }
      } catch {
        // Segue para orientação manual caso a área de transferência também esteja bloqueada.
      }
      setShareFeedback({
        tone: "error",
        text: "Não foi possível copiar automaticamente. Copie o endereço na barra do navegador.",
      });
    }
  }

  if (postResource.isLoading && !initialPost && !loadError) {
    return (
      <SolPageShell mainId="artigo-conteudo">
        <Shell className="py-8 lg:py-12">
          <ArticleSkeleton />
        </Shell>
      </SolPageShell>
    );
  }

  const effectiveError = postResource.error ?? loadError;
  if (effectiveError && !post) {
    return (
      <SolPageShell mainId="artigo-erro">
        <Shell className="py-12">
          <div
            role="alert"
            className="tl mx-auto flex max-w-lg flex-col items-center gap-3 rounded-[28px] bg-[var(--surface)] p-8 text-center ring-1 ring-[var(--line)]"
          >
            <h1 className="disp text-balance text-[26px] text-[var(--ink)] lg:text-[32px]">
              Não conseguimos carregar os artigos agora.
            </h1>
            <p className="text-pretty text-sm !leading-[1.6] text-[var(--ink-soft)]">
              {effectiveError}
            </p>
            <button
              type="button"
              onClick={postResource.refetch}
              disabled={postResource.isFetching}
              aria-busy={postResource.isFetching}
              className="tl-btn tl-btn--brand tl-btn--sm mt-3 !min-h-11"
            >
              <RefreshCcw className="size-4" aria-hidden />
              {postResource.isFetching ? "Tentando novamente…" : "Tentar novamente"}
            </button>
          </div>
        </Shell>
      </SolPageShell>
    );
  }

  if (!post) {
    return (
      <SolPageShell mainId="artigo-nao-encontrado">
        <Shell className="py-12">
          <ArticleNotFound />
        </Shell>
      </SolPageShell>
    );
  }

  const publishedDate = formatDateBR(post.publishedAt);
  const updatedDate = formatDateBR(post.updatedAt);
  const showUpdated = updatedDate !== publishedDate;
  const jsonLd = buildBlogPostStructuredData(post);

  const relatedPosts = related.data ?? [];
  const relatedHasMixedCovers =
    relatedPosts.some((item) => Boolean(item.coverImageUrl)) &&
    relatedPosts.some((item) => !item.coverImageUrl);
  const relatedGridColsClass =
    relatedPosts.length <= 2
      ? "grid gap-6 md:grid-cols-2"
      : "grid gap-6 md:grid-cols-2 xl:grid-cols-3";

  return (
    <SolPageShell mainId="artigo-conteudo">
      {/* JSON-LD no corpo evita mismatch de hidratação com injeções da hospedagem no head */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <div className="tl py-5 lg:py-8">
        <Shell className="!px-3 lg:!px-0">
          {/* Breadcrumb acessível com pivô real para /blog e categoria */}
          <nav aria-label="Navegação estrutural" className="mb-4 lg:mb-6">
            <ol className="flex list-none flex-wrap items-center gap-x-1.5 gap-y-1 p-0 text-xs font-semibold text-[var(--ink-soft)]">
              <li>
                <Link
                  to="/blog"
                  className="inline-flex min-h-11 items-center text-[var(--brand)] no-underline hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] lg:min-h-8"
                >
                  Manual do Liso
                </Link>
              </li>
              <li aria-hidden>
                <ChevronRight className="size-3.5" />
              </li>
              <li>
                <Link
                  to="/blog"
                  search={{ categoria: post.category }}
                  className="inline-flex min-h-11 items-center text-[var(--brand)] no-underline hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] lg:min-h-8"
                >
                  {post.categoryLabel}
                </Link>
              </li>
              <li aria-hidden>
                <ChevronRight className="size-3.5" />
              </li>
              <li aria-current="page" className="max-w-[34ch] truncate text-[var(--ink)]">
                {post.title}
              </li>
            </ol>
          </nav>

          <div
            className={
              headings.length >= 2
                ? "grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-10"
                : "mx-auto max-w-4xl"
            }
          >
            <article className="min-w-0 rounded-[30px] bg-[var(--surface)] px-5 py-7 ring-1 ring-[var(--line)] sm:px-8 sm:py-10 lg:px-12 lg:py-12">
              <header className="flex flex-col gap-4 border-b border-[var(--line)] pb-7">
                <BlogCategoryBadge category={post.category} />

                <h1 className="disp text-balance text-[32px] leading-[0.98] text-[var(--ink)] sm:text-[42px] lg:text-[50px]">
                  {post.title}
                </h1>

                <p className="max-w-[62ch] text-pretty text-[16px] !leading-[1.6] text-[var(--ink-soft)] sm:text-[18px]">
                  {post.excerpt}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs font-semibold text-[var(--ink-soft)]">
                  <span className="inline-flex items-center gap-1.5 text-[var(--ink)]">
                    <UserRound className="size-3.5 text-[var(--brand)]" aria-hidden />
                    {post.authorName}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="size-3.5" aria-hidden />
                    Publicado em <time dateTime={post.publishedAt}>{publishedDate}</time>
                  </span>
                  {showUpdated ? (
                    <span>
                      Atualizado em <time dateTime={post.updatedAt}>{updatedDate}</time>
                    </span>
                  ) : null}
                  {post.readingTimeMinutes > 0 ? (
                    <span className="inline-flex items-center gap-1">
                      <Clock3 className="size-3.5" aria-hidden />
                      {post.readingTimeMinutes} min de leitura
                    </span>
                  ) : null}
                </div>
              </header>

              {post.coverImageUrl ? (
                <figure className="mt-7 overflow-hidden rounded-[22px] bg-[var(--tint)]">
                  <img
                    src={post.coverImageUrl}
                    alt={post.coverImageAlt || post.title}
                    className="max-h-[460px] w-full object-cover"
                  />
                </figure>
              ) : null}

              {/* Índice colapsável no topo do artigo em telas móveis/tablet */}
              {headings.length >= 2 ? (
                <details className="group mt-6 rounded-2xl bg-[var(--tint)] lg:hidden">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-xs font-extrabold uppercase tracking-[0.08em] text-[var(--brand)] [&::-webkit-details-marker]:hidden">
                    <span className="inline-flex items-center gap-2">
                      <ListTree className="size-4" aria-hidden />
                      Neste artigo ({headings.length} seções)
                    </span>
                    <ChevronDown
                      aria-hidden
                      className="size-4 transition-transform group-open:rotate-180"
                    />
                  </summary>
                  <nav
                    aria-label="Seções deste artigo"
                    className="border-t border-[var(--line)] px-3 py-2.5"
                  >
                    <ol className="flex list-none flex-col gap-1 p-0">
                      {headings.map((heading) => (
                        <li key={heading.id} className={heading.level === 3 ? "pl-3.5" : undefined}>
                          <a
                            href={`#${heading.id}`}
                            className="flex min-h-11 items-center rounded-xl px-2.5 py-2 text-sm font-medium leading-snug text-[var(--ink-soft)] no-underline transition-colors hover:bg-[var(--surface)] hover:text-[var(--ink)]"
                          >
                            {heading.text}
                          </a>
                        </li>
                      ))}
                    </ol>
                  </nav>
                </details>
              ) : null}

              {/* Corpo editorial seguro em Markdown */}
              <div className="mt-8 max-w-[68ch]">
                <MarkdownContent markdown={post.contentMarkdown} />
              </div>

              {/* Tags clicáveis + Compartilhar + CTA contextual */}
              <footer className="mt-10 flex flex-col gap-6 border-t border-[var(--line)] pt-6">
                {post.tags.length > 0 ? (
                  <ul
                    className="flex list-none flex-wrap gap-2 p-0"
                    aria-label="Temas deste artigo"
                  >
                    {post.tags.map((tag) => (
                      <li key={tag}>
                        <Link
                          to="/blog"
                          search={{ tag }}
                          className="inline-flex min-h-10 items-center rounded-full bg-[var(--tint)] px-3.5 text-xs font-semibold text-[var(--ink)] no-underline transition-colors hover:bg-[var(--ink)] hover:text-[var(--surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                        >
                          #{tag}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => void handleShare(post)}
                    className="tl-btn tl-btn--ghost tl-btn--sm !min-h-11"
                  >
                    {shareFeedback?.tone === "ok" ? (
                      <Check className="size-4 text-[var(--brand)]" aria-hidden />
                    ) : (
                      <Share2 className="size-4" aria-hidden />
                    )}
                    Compartilhar este artigo
                  </button>

                  <Link to="/blog" className="tl-btn tl-btn--quiet tl-btn--sm !min-h-11">
                    <ArrowLeft className="size-4" aria-hidden />
                    Voltar ao Manual do Liso
                  </Link>
                </div>

                {shareFeedback ? (
                  <p
                    role={shareFeedback.tone === "error" ? "alert" : "status"}
                    aria-live="polite"
                    className={
                      shareFeedback.tone === "error"
                        ? "text-xs font-semibold text-[var(--danger)]"
                        : "text-xs font-semibold text-[var(--brand)]"
                    }
                  >
                    {shareFeedback.text}
                  </p>
                ) : null}

                {/* CTA contextual aprovado */}
                <div className="flex flex-col gap-3 rounded-[24px] bg-[var(--tint)] p-6 sm:p-7">
                  <h2 className="disp text-balance text-[24px] leading-tight text-[var(--ink)] sm:text-[28px]">
                    Antes de fechar o carrinho, abre o {SITE_NAME}.
                  </h2>
                  <p className="max-w-[54ch] text-pretty text-sm !leading-[1.6] text-[var(--ink-soft)]">
                    Pesquise ofertas nas lojas e confira as condições antes de comprar.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    <Link to="/ofertas" className="tl-btn tl-btn--pop tl-btn--sm !min-h-11">
                      Ver ofertas
                      <ArrowRight className="size-4" aria-hidden />
                    </Link>
                    <Link to="/cupons" className="tl-btn tl-btn--ghost tl-btn--sm !min-h-11">
                      Encontrar cupons
                    </Link>
                  </div>
                </div>
              </footer>
            </article>

            {/* Índice lateral (ToC) desktop com scrollspy */}
            {headings.length >= 2 ? (
              <aside aria-label="Índice do artigo" className="hidden lg:sticky lg:top-28 lg:block">
                <div className="flex flex-col gap-3 rounded-[24px] bg-[var(--tint)] p-5 ring-1 ring-[var(--line)]">
                  <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.08em] text-[var(--brand)]">
                    <ListTree className="size-4" aria-hidden />
                    Neste artigo
                  </p>
                  <nav aria-label="Seções deste artigo">
                    <ol className="flex list-none flex-col gap-1 p-0">
                      {headings.map((heading) => {
                        const isActive = activeHeadingId === heading.id;
                        return (
                          <li
                            key={heading.id}
                            className={heading.level === 3 ? "pl-3.5" : undefined}
                          >
                            <a
                              href={`#${heading.id}`}
                              aria-current={isActive ? "location" : undefined}
                              className={
                                isActive
                                  ? "flex min-h-10 items-center rounded-xl bg-[var(--surface)] px-2.5 py-1.5 text-sm font-bold leading-snug text-[var(--ink)] no-underline ring-1 ring-[var(--line)]"
                                  : "flex min-h-10 items-center rounded-xl px-2.5 py-1.5 text-sm font-medium leading-snug text-[var(--ink-soft)] no-underline transition-colors hover:bg-[var(--surface)]/70 hover:text-[var(--ink)]"
                              }
                            >
                              {heading.text}
                            </a>
                          </li>
                        );
                      })}
                    </ol>
                  </nav>
                </div>
              </aside>
            ) : null}
          </div>

          {/* Artigos relacionados */}
          {relatedPosts.length > 0 ? (
            <section aria-labelledby="artigos-relacionados" className="mt-12 flex flex-col gap-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <h2
                  id="artigos-relacionados"
                  className="disp text-balance text-[28px] text-[var(--ink)] lg:text-[36px]"
                >
                  Continue aprendendo a comprar melhor.
                </h2>
                <Link to="/blog" className="tl-btn tl-btn--quiet tl-btn--sm !min-h-11">
                  Ver todos os artigos
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>

              <div className={relatedGridColsClass}>
                {relatedPosts.map((item) => (
                  <BlogPostCard
                    key={item.id}
                    post={item}
                    showPlaceholderBand={relatedHasMixedCovers}
                  />
                ))}
              </div>
            </section>
          ) : null}
        </Shell>
      </div>
    </SolPageShell>
  );
}
