/**
 * SERVIÇO PÚBLICO DO BLOG (CAMADA CLIENTE/SSR)
 * ---------------------------------------------------------------------------
 * Encapsula as funções de servidor somente-leitura para listagem, detalhe e
 * artigos relacionados, preservando erros explícitos sem mascarar falhas.
 */

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { findRelatedBlogPosts, type PublicBlogPost } from "@/domain/blog";

import { findPublishedBlogPostBySlugOp, listPublishedBlogPostsOp } from "./blog.server";
import { ServiceError, ValidationError } from "./service-utils";

type BlogListResponse =
  | { readonly kind: "ok"; readonly posts: readonly PublicBlogPost[] }
  | { readonly kind: "error"; readonly message: string; readonly code?: string };

type BlogDetailResponse =
  | { readonly kind: "ok"; readonly post: PublicBlogPost | null }
  | { readonly kind: "error"; readonly message: string; readonly code?: string };

export const listPublishedBlogPostsFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<BlogListResponse> => {
    try {
      const posts = await listPublishedBlogPostsOp();
      return { kind: "ok", posts };
    } catch (error) {
      if (error instanceof ServiceError) {
        return { kind: "error", message: error.message, code: error.code };
      }
      return { kind: "error", message: "Não conseguimos carregar os artigos agora." };
    }
  },
);

export const getPublishedBlogPostBySlugFn = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().trim().min(1).max(160) }))
  .handler(async ({ data }): Promise<BlogDetailResponse> => {
    try {
      const post = await findPublishedBlogPostBySlugOp(data.slug);
      return { kind: "ok", post };
    } catch (error) {
      if (error instanceof ServiceError) {
        return { kind: "error", message: error.message, code: error.code };
      }
      return { kind: "error", message: "Não conseguimos carregar os artigos agora." };
    }
  });

export interface BlogService {
  list(): Promise<PublicBlogPost[]>;
  findBySlug(slug: string): Promise<PublicBlogPost | null>;
  listRelated(postId: string, limit?: number): Promise<PublicBlogPost[]>;
}

export const blogService: BlogService = {
  async list() {
    const response = await listPublishedBlogPostsFn();
    if (response.kind === "error") {
      throw new ServiceError(response.message, response.code);
    }
    return [...response.posts];
  },

  async findBySlug(slug) {
    const clean = slug.trim();
    if (!clean) throw new ValidationError("Slug de artigo obrigatório.");
    const response = await getPublishedBlogPostBySlugFn({ data: { slug: clean } });
    if (response.kind === "error") {
      throw new ServiceError(response.message, response.code);
    }
    return response.post;
  },

  async listRelated(postId, limit = 3) {
    const posts = await blogService.list();
    const current = posts.find((post) => post.id === postId);
    if (!current) return [];
    return findRelatedBlogPosts(current, posts, limit);
  },
};
