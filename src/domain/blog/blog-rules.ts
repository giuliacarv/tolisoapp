/**
 * REGRAS DE DOMÍNIO DO BLOG — MANUAL DO LISO
 * ---------------------------------------------------------------------------
 * Validação, normalização, cálculo factual de tempo de leitura, filtros,
 * busca, ordenação e prontidão para publicação.
 */

import { z } from "zod";

import {
  BLOG_CATEGORY_BY_ID,
  BLOG_CATEGORY_IDS,
  type AdminBlogPostRecord,
  type BlogCategoryId,
  type BlogFilterState,
  type BlogPostStatus,
  type BlogSortId,
  type PublicBlogPost,
} from "./types";

export const BLOG_FIELD_LIMITS = {
  title: 180,
  slug: 120,
  excerpt: 360,
  contentMarkdown: 50_000,
  authorName: 100,
  coverImageUrl: 2_000,
  coverImageAlt: 240,
  seoTitle: 120,
  seoDescription: 200,
  tag: 40,
  maxTags: 8,
} as const;

export const BLOG_SORT_OPTIONS: readonly { readonly id: BlogSortId; readonly label: string }[] = [
  { id: "recent", label: "Mais recentes" },
  { id: "oldest", label: "Mais antigos" },
  { id: "reading_time", label: "Leitura mais rápida" },
];

export function normalizeBlogSearchText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function normalizeBlogSlug(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, BLOG_FIELD_LIMITS.slug)
    .replace(/-+$/g, "");
}

export function normalizeBlogTags(tags: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of tags) {
    const clean = raw.trim().replace(/\s+/g, " ").slice(0, BLOG_FIELD_LIMITS.tag);
    if (!clean) continue;
    const key = normalizeBlogSearchText(clean);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
    if (result.length >= BLOG_FIELD_LIMITS.maxTags) break;
  }
  return result;
}

export function parseTagsInput(raw: string): string[] {
  return normalizeBlogTags(raw.split(/[,;\n]+/));
}

export function isBlogCategoryId(value: string): value is BlogCategoryId {
  return (BLOG_CATEGORY_IDS as readonly string[]).includes(value);
}

function hasControlOrWhitespace(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f || /\s/.test(value[i])) return true;
  }
  return false;
}

/**
 * URLs de capa aceitam vazio (sem imagem), caminho relativo interno (`/imagem.jpg`)
 * ou HTTPS absoluto sem credenciais.
 */
export function isSafeBlogMediaUrl(rawUrl: string): boolean {
  const value = rawUrl.trim();
  if (!value) return true;
  if (hasControlOrWhitespace(value)) return false;
  if (value.startsWith("/")) return !value.startsWith("//") && !value.startsWith("/\\");
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    return Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Calcula tempo de leitura exclusivamente a partir das palavras reais do artigo
 * (200 palavras/minuto). Retorna 0 quando não há texto suficiente.
 */
export function countBlogWords(markdown: string): number {
  const stripped = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#>*_~\-|]+/g, " ")
    .trim();
  if (!stripped) return 0;
  return stripped.split(/\s+/).filter(Boolean).length;
}

export function estimateReadingTimeMinutes(markdown: string): number {
  const words = countBlogWords(markdown);
  if (words === 0) return 0;
  return Math.max(1, Math.ceil(words / 200));
}

export const blogCategorySchema = z.enum([
  "comprar-melhor",
  "cupons-e-descontos",
  "economia-no-dia-a-dia",
  "seguranca-nas-compras",
]);

export const blogStatusSchema = z.enum(["draft", "published", "archived"]);

export const adminBlogPostInputSchema = z.object({
  requestId: z.string().min(6).max(120).optional(),
  id: z.string().min(1).max(80).optional(),
  expectedVersion: z.number().int().positive().optional(),
  title: z.string().trim().min(1, "Informe o título do artigo.").max(BLOG_FIELD_LIMITS.title),
  slug: z.string().trim().max(BLOG_FIELD_LIMITS.slug).default(""),
  excerpt: z.string().trim().max(BLOG_FIELD_LIMITS.excerpt).default(""),
  contentMarkdown: z.string().max(BLOG_FIELD_LIMITS.contentMarkdown).default(""),
  category: blogCategorySchema.default("comprar-melhor"),
  tags: z.array(z.string().max(BLOG_FIELD_LIMITS.tag)).max(BLOG_FIELD_LIMITS.maxTags).default([]),
  coverImageUrl: z.string().trim().max(BLOG_FIELD_LIMITS.coverImageUrl).default(""),
  coverImageAlt: z.string().trim().max(BLOG_FIELD_LIMITS.coverImageAlt).default(""),
  authorName: z.string().trim().max(BLOG_FIELD_LIMITS.authorName).default(""),
  seoTitle: z.string().trim().max(BLOG_FIELD_LIMITS.seoTitle).default(""),
  seoDescription: z.string().trim().max(BLOG_FIELD_LIMITS.seoDescription).default(""),
  featured: z.boolean().default(false),
  status: blogStatusSchema.default("draft"),
});

export type AdminBlogPostInput = z.input<typeof adminBlogPostInputSchema>;

export interface BlogPublishCheckIssue {
  readonly field: string;
  readonly message: string;
}

export function evaluateBlogPostPublishReadiness(input: {
  readonly title: string;
  readonly slug: string;
  readonly excerpt: string;
  readonly contentMarkdown: string;
  readonly category: string;
  readonly authorName: string;
  readonly coverImageUrl: string;
  readonly coverImageAlt: string;
}): readonly BlogPublishCheckIssue[] {
  const issues: BlogPublishCheckIssue[] = [];
  const title = input.title.trim();
  const slug = normalizeBlogSlug(input.slug || title);
  const excerpt = input.excerpt.trim();
  const content = input.contentMarkdown.trim();
  const author = input.authorName.trim();
  const coverUrl = input.coverImageUrl.trim();
  const coverAlt = input.coverImageAlt.trim();

  if (title.length < 6) {
    issues.push({
      field: "title",
      message: "O título precisa ter pelo menos 6 caracteres antes de publicar.",
    });
  }
  if (slug.length < 3) {
    issues.push({
      field: "slug",
      message: "Informe um slug válido (letras e números separados por hífen).",
    });
  }
  if (excerpt.length < 20) {
    issues.push({
      field: "excerpt",
      message: "Escreva um resumo factual com pelo menos 20 caracteres.",
    });
  }
  if (content.length < 60) {
    issues.push({
      field: "contentMarkdown",
      message: "O corpo do artigo precisa ter pelo menos 60 caracteres antes de publicar.",
    });
  }
  if (!isBlogCategoryId(input.category)) {
    issues.push({
      field: "category",
      message: "Selecione uma categoria editorial válida.",
    });
  }
  if (author.length < 2) {
    issues.push({
      field: "authorName",
      message: "Informe o nome do autor responsável pelo artigo.",
    });
  }
  if (coverUrl && !isSafeBlogMediaUrl(coverUrl)) {
    issues.push({
      field: "coverImageUrl",
      message: "A imagem de capa precisa ser um endereço HTTPS válido ou caminho interno.",
    });
  }
  if (coverUrl && coverAlt.length < 4) {
    issues.push({
      field: "coverImageAlt",
      message: "Descreva a imagem de capa no texto alternativo (acessibilidade).",
    });
  }

  return issues;
}

export function toPublicBlogPost(
  record: AdminBlogPostRecord,
  nowMs: number = Date.now(),
): PublicBlogPost | null {
  if (record.status !== "published") return null;
  if (record.archivedAt) return null;
  if (!record.publishedAt) return null;
  const publishedMs = Date.parse(record.publishedAt);
  if (!Number.isFinite(publishedMs) || publishedMs > nowMs) return null;

  const categoryMeta = BLOG_CATEGORY_BY_ID[record.category];
  if (!categoryMeta) return null;

  const coverUrl = record.coverImageUrl.trim();
  const safeCover = coverUrl && isSafeBlogMediaUrl(coverUrl) ? coverUrl : null;

  return {
    id: record.id,
    slug: record.slug,
    title: record.title,
    excerpt: record.excerpt,
    contentMarkdown: record.contentMarkdown,
    category: record.category,
    categoryLabel: categoryMeta.label,
    tags: [...record.tags],
    coverImageUrl: safeCover,
    coverImageAlt: safeCover ? record.coverImageAlt : "",
    authorName: record.authorName,
    seoTitle: record.seoTitle.trim() || null,
    seoDescription: record.seoDescription.trim() || null,
    featured: record.featured,
    readingTimeMinutes: record.contentMarkdown.trim()
      ? estimateReadingTimeMinutes(record.contentMarkdown)
      : record.readingTimeMinutes,
    publishedAt: record.publishedAt,
    updatedAt: record.updatedAt,
  };
}

export function filterAndSortPublicBlogPosts(
  posts: readonly PublicBlogPost[],
  filters: BlogFilterState,
): PublicBlogPost[] {
  const needle = normalizeBlogSearchText(filters.term);
  const tagNeedle = filters.tag ? normalizeBlogSearchText(filters.tag) : null;

  const filtered = posts.filter((post) => {
    if (filters.category !== "all" && post.category !== filters.category) return false;
    if (tagNeedle && !post.tags.some((t) => normalizeBlogSearchText(t) === tagNeedle)) {
      return false;
    }
    if (!needle) return true;
    const haystack = normalizeBlogSearchText(
      [post.title, post.excerpt, post.categoryLabel, post.authorName, ...post.tags].join(" "),
    );
    return haystack.includes(needle);
  });

  return [...filtered].sort((a, b) => {
    if (filters.sort === "oldest") {
      return Date.parse(a.publishedAt) - Date.parse(b.publishedAt);
    }
    if (filters.sort === "reading_time") {
      const diff = a.readingTimeMinutes - b.readingTimeMinutes;
      if (diff !== 0) return diff;
      return Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
    }
    // Padrão: mais recentes primeiro
    return Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
  });
}

export function findRelatedBlogPosts(
  current: PublicBlogPost,
  allPosts: readonly PublicBlogPost[],
  limit = 3,
): PublicBlogPost[] {
  if (limit <= 0) return [];
  const currentTags = new Set(current.tags.map(normalizeBlogSearchText));

  return allPosts
    .filter((post) => post.id !== current.id)
    .map((post) => {
      let score = 0;
      if (post.category === current.category) score += 3;
      for (const tag of post.tags) {
        if (currentTags.has(normalizeBlogSearchText(tag))) score += 2;
      }
      return { post, score };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return Date.parse(b.post.publishedAt) - Date.parse(a.post.publishedAt);
    })
    .slice(0, limit)
    .map((entry) => entry.post);
}

export function getBlogStatusLabel(status: BlogPostStatus): string {
  switch (status) {
    case "published":
      return "Publicado";
    case "archived":
      return "Arquivado";
    default:
      return "Rascunho";
  }
}
