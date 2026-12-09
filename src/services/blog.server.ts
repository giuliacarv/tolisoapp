/**
 * LEITURA PÚBLICA DO BLOG (SERVER-ONLY)
 * ---------------------------------------------------------------------------
 * - Quando Supabase está configurado: consulta `public.blog_posts` via
 *   PostgREST público (publishable/anon key + RLS), retornando somente artigos
 *   publicados. Falhas de rede/HTTP/configuração são expostas como erro, nunca
 *   mascaradas por dados fictícios.
 * - Sem Supabase configurado: lê artigos publicados do sandbox local apenas
 *   quando `ADMIN_LOCAL_SANDBOX=true` em desenvolvimento/teste local; fora
 *   disso retorna lista vazia (estado editorial aprovado).
 */

import { z } from "zod";

import {
  BLOG_CATEGORY_BY_ID,
  blogCategorySchema,
  estimateReadingTimeMinutes,
  isSafeBlogMediaUrl,
  toPublicBlogPost,
  type PublicBlogPost,
} from "@/domain/blog";

import { accountConfiguration } from "./account.server";
import { readLocalSandboxBlogPosts } from "./admin-store.server";
import { ServiceError } from "./service-utils";

const liveBlogPostRowSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  excerpt: z.string(),
  content_markdown: z.string(),
  category: blogCategorySchema,
  tags: z.array(z.string()).nullable().optional(),
  cover_image_url: z.string().nullable().optional(),
  cover_image_alt: z.string().nullable().optional(),
  author_name: z.string().min(1),
  seo_title: z.string().nullable().optional(),
  seo_description: z.string().nullable().optional(),
  featured: z.boolean().nullable().optional(),
  status: z.literal("published"),
  reading_time_minutes: z.number().int().nonnegative().nullable().optional(),
  published_at: z.string().min(1),
  archived_at: z.string().nullable().optional(),
  updated_at: z.string().min(1),
});

type LiveBlogPostRow = z.infer<typeof liveBlogPostRowSchema>;

function mapLiveBlogPostRow(row: LiveBlogPostRow, nowMs: number): PublicBlogPost | null {
  if (row.archived_at) return null;
  const publishedMs = Date.parse(row.published_at);
  if (!Number.isFinite(publishedMs) || publishedMs > nowMs) return null;

  const categoryMeta = BLOG_CATEGORY_BY_ID[row.category];
  const rawCover = row.cover_image_url?.trim() ?? "";
  const coverImageUrl = rawCover && isSafeBlogMediaUrl(rawCover) ? rawCover : null;
  const calculatedMinutes =
    row.reading_time_minutes && row.reading_time_minutes > 0
      ? row.reading_time_minutes
      : estimateReadingTimeMinutes(row.content_markdown);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    contentMarkdown: row.content_markdown,
    category: row.category,
    categoryLabel: categoryMeta.label,
    tags: row.tags ?? [],
    coverImageUrl,
    coverImageAlt: coverImageUrl ? (row.cover_image_alt ?? "") : "",
    authorName: row.author_name,
    seoTitle: row.seo_title?.trim() || null,
    seoDescription: row.seo_description?.trim() || null,
    featured: Boolean(row.featured),
    readingTimeMinutes: calculatedMinutes,
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
  };
}

async function fetchRemotePublishedBlogPosts(
  base: string,
  apiKey: string,
  slug?: string,
  fetcher: typeof fetch = fetch,
): Promise<PublicBlogPost[]> {
  const endpoint = new URL(`${base}/rest/v1/blog_posts`);
  endpoint.searchParams.set("select", "*");
  endpoint.searchParams.set("status", "eq.published");
  endpoint.searchParams.set("archived_at", "is.null");
  endpoint.searchParams.set("order", "published_at.desc");
  if (slug) {
    endpoint.searchParams.set("slug", `eq.${slug}`);
    endpoint.searchParams.set("limit", "1");
  }

  let response: Response;
  try {
    response = await fetcher(endpoint.toString(), {
      headers: { apikey: apiKey, Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
  } catch (cause) {
    throw new ServiceError("Não conseguimos carregar os artigos agora.", "blog_network", { cause });
  }

  if (!response.ok) {
    throw new ServiceError(
      `Não conseguimos carregar os artigos agora (HTTP ${response.status}).`,
      "blog_http",
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (cause) {
    throw new ServiceError("Resposta inválida ao consultar os artigos do blog.", "blog_format", {
      cause,
    });
  }

  if (!Array.isArray(payload)) {
    throw new ServiceError("Formato inválido ao consultar os artigos do blog.", "blog_format");
  }

  const nowMs = Date.now();
  try {
    return payload
      .map((item) => mapLiveBlogPostRow(liveBlogPostRowSchema.parse(item), nowMs))
      .filter((post): post is PublicBlogPost => post !== null);
  } catch (cause) {
    throw new ServiceError("Os dados recebidos do blog são inválidos.", "blog_format", { cause });
  }
}

export async function listPublishedBlogPostsOp(
  fetcher: typeof fetch = fetch,
): Promise<PublicBlogPost[]> {
  const config = accountConfiguration();
  if (config.kind === "incomplete") {
    throw new ServiceError(
      "Configuração pública do banco incompleta para carregar o blog.",
      "blog_config_incomplete",
    );
  }
  if (config.kind === "invalid_url") {
    throw new ServiceError(
      "URL do banco inválida para carregar os artigos do blog.",
      "blog_config_invalid_url",
    );
  }
  if (config.kind === "configured") {
    return fetchRemotePublishedBlogPosts(config.config.base, config.config.key, undefined, fetcher);
  }

  const localPosts = await readLocalSandboxBlogPosts();
  const nowMs = Date.now();
  return localPosts
    .map((post) => toPublicBlogPost(post, nowMs))
    .filter((post): post is PublicBlogPost => post !== null)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export async function findPublishedBlogPostBySlugOp(
  slug: string,
  fetcher: typeof fetch = fetch,
): Promise<PublicBlogPost | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug) return null;

  const config = accountConfiguration();
  if (config.kind === "incomplete") {
    throw new ServiceError(
      "Configuração pública do banco incompleta para carregar este artigo.",
      "blog_config_incomplete",
    );
  }
  if (config.kind === "invalid_url") {
    throw new ServiceError(
      "URL do banco inválida para carregar este artigo.",
      "blog_config_invalid_url",
    );
  }
  if (config.kind === "configured") {
    const rows = await fetchRemotePublishedBlogPosts(
      config.config.base,
      config.config.key,
      cleanSlug,
      fetcher,
    );
    return rows[0] ?? null;
  }

  const posts = await listPublishedBlogPostsOp(fetcher);
  return posts.find((post) => post.slug === cleanSlug) ?? null;
}
