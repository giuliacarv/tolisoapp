/**
 * CARTÃO EDITORIAL DE ARTIGO DO BLOG (TEMA FEIRA)
 */

import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Calendar, Clock3 } from "lucide-react";

import {
  BLOG_CATEGORY_BY_ID,
  type BlogCategoryBadgeTone,
  type PublicBlogPost,
} from "@/domain/blog";
import { formatDateBR } from "@/lib/format";
import { cn } from "@/lib/utils";

const TONE_CLASSES: Record<BlogCategoryBadgeTone, string> = {
  sky: "bg-[var(--sky,#A8DCEF)] text-[var(--on-sky,#0E2A1C)]",
  candy: "bg-[var(--candy,#FF9BD2)] text-[var(--on-candy,#0E2A1C)]",
  pop: "bg-[var(--pop,#C5F02E)] text-[var(--on-pop,#0E2A1C)]",
  tint: "bg-[var(--tint,#F0EBDF)] text-[var(--ink,#0E2A1C)]",
};

export function BlogCategoryBadge({
  category,
  className,
}: {
  readonly category: PublicBlogPost["category"];
  readonly className?: string;
}) {
  const meta = BLOG_CATEGORY_BY_ID[category];
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-bold leading-none",
        TONE_CLASSES[meta.badgeTone],
        className,
      )}
    >
      {meta.label}
    </span>
  );
}

export function BlogFeaturedCard({
  post,
  onTagClick,
}: {
  readonly post: PublicBlogPost;
  readonly onTagClick?: (tag: string) => void;
}) {
  const formattedDate = formatDateBR(post.publishedAt);

  return (
    <article className="group relative overflow-hidden rounded-[28px] bg-[var(--surface)] ring-1 ring-[var(--line)] transition-transform duration-150 hover:-translate-y-0.5 lg:grid lg:grid-cols-[1.08fr_1fr] lg:rounded-[34px]">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--tint)] lg:aspect-auto lg:min-h-[320px]">
        {post.coverImageUrl ? (
          <img
            src={post.coverImageUrl}
            alt={post.coverImageAlt || post.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col justify-between bg-[var(--ink)] p-6 text-[var(--surface)] lg:p-9">
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[var(--pop)] px-3.5 py-1 text-xs font-extrabold uppercase tracking-[0.06em] text-[var(--on-pop)]">
              <BookOpen className="size-3.5" aria-hidden />
              Destaque editorial
            </span>
            <p className="disp max-w-[16ch] text-[30px] leading-[0.95] text-[var(--surface)] lg:text-[42px]">
              {post.categoryLabel}
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-col justify-between gap-5 p-6 lg:p-8">
        <div className="flex flex-col gap-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <BlogCategoryBadge category={post.category} />
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-soft)]">
              <Calendar className="size-3.5" aria-hidden />
              <time dateTime={post.publishedAt}>{formattedDate}</time>
            </span>
            {post.readingTimeMinutes > 0 ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-soft)]">
                <Clock3 className="size-3.5" aria-hidden />
                {post.readingTimeMinutes} min de leitura
              </span>
            ) : null}
          </div>

          <h2 className="disp text-balance text-[28px] leading-[1.02] text-[var(--ink)] lg:text-[36px]">
            <Link
              to="/blog/$slug"
              params={{ slug: post.slug }}
              className="text-inherit no-underline transition-colors after:absolute after:inset-0 after:content-[''] hover:text-[var(--brand)] focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ink)]"
            >
              {post.title}
            </Link>
          </h2>

          <p className="text-pretty text-[15px] !leading-[1.6] text-[var(--ink-soft)] lg:text-[17px]">
            {post.excerpt}
          </p>

          {post.tags.length > 0 ? (
            <ul
              className="relative z-10 flex list-none flex-wrap gap-2 p-0"
              aria-label="Temas do artigo"
            >
              {post.tags.slice(0, 3).map((tag) => (
                <li key={tag}>
                  {onTagClick ? (
                    <button
                      type="button"
                      onClick={() => onTagClick(tag)}
                      className="inline-flex min-h-9 cursor-pointer items-center rounded-full border-0 bg-[var(--tint)] px-3 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-[var(--surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                    >
                      #{tag}
                    </button>
                  ) : (
                    <Link
                      to="/blog"
                      search={{ tag }}
                      className="inline-flex min-h-9 items-center rounded-full bg-[var(--tint)] px-3 text-xs font-semibold text-[var(--ink)] no-underline transition-colors hover:bg-[var(--ink)] hover:text-[var(--surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                    >
                      #{tag}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
          <p className="text-xs font-semibold text-[var(--ink-soft)]">Por {post.authorName}</p>
          <span
            aria-hidden="true"
            className="tl-btn tl-btn--brand tl-btn--sm pointer-events-none !min-h-11"
          >
            Ler artigo
            <ArrowRight className="size-4" aria-hidden />
          </span>
        </div>
      </div>
    </article>
  );
}

export function BlogPostCard({
  post,
  onTagClick,
  showPlaceholderBand = false,
}: {
  readonly post: PublicBlogPost;
  readonly onTagClick?: (tag: string) => void;
  readonly showPlaceholderBand?: boolean;
}) {
  const formattedDate = formatDateBR(post.publishedAt);

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[26px] bg-[var(--surface)] ring-1 ring-[var(--line)] transition-transform duration-150 hover:-translate-y-0.5">
      {post.coverImageUrl ? (
        <div className="aspect-[16/10] w-full overflow-hidden bg-[var(--tint)]">
          <img
            src={post.coverImageUrl}
            alt={post.coverImageAlt || post.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>
      ) : showPlaceholderBand ? (
        <div
          aria-hidden="true"
          className="flex aspect-[16/10] w-full flex-col justify-between bg-[var(--tint)] p-5 text-[var(--ink)]"
        >
          <BookOpen className="size-5 text-[var(--brand)]" />
          <p className="disp max-w-[16ch] text-2xl leading-[0.98] text-[var(--ink)]">
            {post.categoryLabel}
          </p>
        </div>
      ) : null}

      <div className="flex flex-1 flex-col gap-3.5 p-5 lg:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <BlogCategoryBadge category={post.category} />
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-soft)]">
            <Calendar className="size-3.5" aria-hidden />
            <time dateTime={post.publishedAt}>{formattedDate}</time>
          </span>
          {post.readingTimeMinutes > 0 ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-soft)]">
              <Clock3 className="size-3.5" aria-hidden />
              {post.readingTimeMinutes} min de leitura
            </span>
          ) : null}
        </div>

        <h3 className="text-balance text-[20px] font-extrabold leading-[1.2] tracking-[-0.02em] text-[var(--ink)]">
          <Link
            to="/blog/$slug"
            params={{ slug: post.slug }}
            className="text-inherit no-underline transition-colors after:absolute after:inset-0 after:content-[''] hover:text-[var(--brand)] focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
          >
            {post.title}
          </Link>
        </h3>

        <p className="flex-1 text-pretty text-[14.5px] !leading-[1.6] text-[var(--ink-soft)]">
          {post.excerpt}
        </p>

        {post.tags.length > 0 ? (
          <ul
            className="relative z-10 flex list-none flex-wrap gap-1.5 p-0"
            aria-label="Temas do artigo"
          >
            {post.tags.slice(0, 3).map((tag) => (
              <li key={tag}>
                {onTagClick ? (
                  <button
                    type="button"
                    onClick={() => onTagClick(tag)}
                    className="inline-flex min-h-9 cursor-pointer items-center rounded-full border-0 bg-[var(--tint)] px-3 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-[var(--surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                  >
                    #{tag}
                  </button>
                ) : (
                  <Link
                    to="/blog"
                    search={{ tag }}
                    className="inline-flex min-h-9 items-center rounded-full bg-[var(--tint)] px-3 text-xs font-semibold text-[var(--ink)] no-underline transition-colors hover:bg-[var(--ink)] hover:text-[var(--surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                  >
                    #{tag}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-1 flex items-center justify-between gap-2 border-t border-[var(--line)] pt-3.5">
          <span className="truncate text-xs font-semibold text-[var(--ink-soft)]">
            Por {post.authorName}
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-bold text-[var(--brand)] group-hover:underline"
          >
            Ler artigo
            <ArrowRight className="size-4" aria-hidden />
          </span>
        </div>
      </div>
    </article>
  );
}
