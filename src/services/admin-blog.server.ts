/**
 * OPERAÇÕES ADMINISTRATIVAS DO BLOG (SERVER-ONLY)
 * ---------------------------------------------------------------------------
 * Criação, edição, publicação, arquivamento e descarte de rascunhos do blog
 * (`/admin/blog`) com RBAC (Editor rascunhos, Gestor/Owner publica e arquiva),
 * idempotência por `requestId`, bloqueio otimista por versão, unicidade de slug
 * e trilha de auditoria imutável.
 */

import { randomUUID } from "node:crypto";

import type { AdminActionResult } from "@/domain/admin/types";
import {
  adminBlogPostInputSchema,
  estimateReadingTimeMinutes,
  evaluateBlogPostPublishReadiness,
  isSafeBlogMediaUrl,
  normalizeBlogSlug,
  normalizeBlogTags,
  type AdminBlogPostInput,
  type AdminBlogPostRecord,
  type BlogPostStatus,
} from "@/domain/blog";

import { AdminAuthError, requireAdminOperator } from "./admin-auth.server";
import { appendAuditEvent, hashPayload, mutateOperationsState } from "./admin-store.server";

function handleBlogAdminError<T>(error: unknown): AdminActionResult<T> {
  if (error instanceof AdminAuthError) {
    return { kind: error.kind, message: error.message };
  }
  const message =
    error instanceof Error && error.message
      ? error.message
      : "Não foi possível concluir a operação no blog. Suas edições foram preservadas.";
  return { kind: "unavailable", message };
}

function buildFieldErrorMap(
  issues: readonly { readonly field: string; readonly message: string }[],
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const issue of issues) {
    if (!map[issue.field]) map[issue.field] = issue.message;
  }
  return map;
}

export async function saveAdminBlogPostOp(
  rawInput: AdminBlogPostInput,
): Promise<AdminActionResult<AdminBlogPostRecord>> {
  try {
    const parsed = adminBlogPostInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      const field = first?.path?.[0] ? String(first.path[0]) : undefined;
      return {
        kind: "validation",
        message: first?.message ?? "Confira os campos do artigo antes de salvar.",
        fieldErrors: field && first?.message ? { [field]: first.message } : undefined,
      };
    }

    const input = parsed.data;
    const isCreate = !input.id?.trim();
    const requestId = input.requestId?.trim();
    const targetStatus: BlogPostStatus = input.status;

    const requiredRole = targetStatus === "draft" ? "editor" : "owner";
    const operator = await requireAdminOperator(requiredRole);

    if (isCreate && (!requestId || requestId.length < 6 || requestId.length > 120)) {
      return {
        kind: "validation",
        message: "Atualize o editor antes de criar o artigo e tente novamente.",
      };
    }

    if (input.coverImageUrl && !isSafeBlogMediaUrl(input.coverImageUrl)) {
      return {
        kind: "validation",
        message: "A imagem de capa precisa usar HTTPS válido ou caminho interno do site.",
        fieldErrors: {
          coverImageUrl: "Informe uma URL HTTPS válida ou deixe em branco.",
        },
      };
    }

    const derivedSlug = normalizeBlogSlug(input.slug || input.title);
    if (derivedSlug.length < 3) {
      return {
        kind: "validation",
        message: "Informe um título ou slug com pelo menos 3 caracteres alfanuméricos.",
        fieldErrors: {
          slug: "O endereço do artigo precisa ter pelo menos 3 caracteres.",
        },
      };
    }

    const effectiveAuthor = input.authorName.trim() || operator.displayName.trim();
    if (targetStatus === "published") {
      const readinessIssues = evaluateBlogPostPublishReadiness({
        title: input.title,
        slug: derivedSlug,
        excerpt: input.excerpt,
        contentMarkdown: input.contentMarkdown,
        category: input.category,
        authorName: effectiveAuthor,
        coverImageUrl: input.coverImageUrl,
        coverImageAlt: input.coverImageAlt,
      });
      if (readinessIssues.length > 0) {
        return {
          kind: "validation",
          message: readinessIssues[0].message,
          fieldErrors: buildFieldErrorMap(readinessIssues),
        };
      }
    }

    const normalizedTags = normalizeBlogTags(input.tags);
    const idempotencyKey = isCreate ? `${operator.userId}:blog:create:${requestId}` : null;
    const idempotencyPayloadHash = hashPayload({
      ...input,
      slug: derivedSlug,
      tags: normalizedTags,
      requestId,
    });

    const outcome = await mutateOperationsState((state) => {
      state.blogPosts ??= [];
      state.idempotency ??= {};

      if (idempotencyKey) {
        const previous = state.idempotency[idempotencyKey];
        if (previous) {
          if (previous.payloadHash !== idempotencyPayloadHash) {
            appendAuditEvent(state, operator, {
              entityType: "blog",
              entityId: "creation-request",
              action: "blog_create_conflict",
              reason: "requestId reutilizado com conteúdo divergente; nenhum artigo criado.",
            });
            return {
              kind: "conflict" as const,
              message:
                "Esta solicitação já foi usada com outro conteúdo. Recarregue os artigos e confira se o rascunho anterior foi salvo.",
            };
          }
          appendAuditEvent(state, operator, {
            entityType: "blog",
            entityId: "creation-request",
            action: "blog_create_replayed",
            reason: "Retentativa idempotente; resposta original devolvida.",
          });
          return {
            kind: "ok" as const,
            data: previous.response.post as unknown as AdminBlogPostRecord,
          };
        }
      }

      const existingIndex = input.id
        ? state.blogPosts.findIndex((post) => post.id === input.id)
        : -1;
      const existing = existingIndex >= 0 ? state.blogPosts[existingIndex] : null;

      if (input.id && !existing) {
        return {
          kind: "conflict" as const,
          message:
            "Artigo não encontrado. Recarregue a lista do blog para conferir o estado atual.",
        };
      }

      // Editores não podem modificar artigos já publicados ou arquivados.
      if (
        existing &&
        operator.role !== "owner" &&
        (existing.status !== "draft" || existing.publishedAt !== null)
      ) {
        return {
          kind: "forbidden" as const,
          message: "Somente o perfil Gestor (Owner) pode alterar artigos publicados ou arquivados.",
        };
      }

      if (existing && input.expectedVersion !== existing.version) {
        appendAuditEvent(state, operator, {
          entityType: "blog",
          entityId: existing.id,
          action: "blog_edit_conflict",
          reason: "Conflito de versão do artigo; edição existente preservada.",
          publicVersion: existing.version,
        });
        return {
          kind: "conflict" as const,
          message:
            "Este artigo foi atualizado em outra sessão. Recarregue a página para comparar antes de salvar.",
          currentVersion: existing.version,
        };
      }

      const slugCollision = state.blogPosts.find(
        (post) => post.slug === derivedSlug && post.id !== existing?.id,
      );
      if (slugCollision) {
        return {
          kind: "conflict" as const,
          message: `Já existe um artigo usando o endereço "/blog/${derivedSlug}". Escolha outro slug.`,
        };
      }

      const nowIso = new Date().toISOString();
      const nextVersion = (existing?.version ?? 0) + 1;
      const publishedAt =
        targetStatus === "published"
          ? (existing?.publishedAt ?? nowIso)
          : (existing?.publishedAt ?? null);
      const archivedAt = targetStatus === "archived" ? (existing?.archivedAt ?? nowIso) : null;

      const record: AdminBlogPostRecord = {
        id: existing?.id ?? `pst_${randomUUID().slice(0, 10)}`,
        slug: derivedSlug,
        title: input.title.trim(),
        excerpt: input.excerpt.trim(),
        contentMarkdown: input.contentMarkdown,
        category: input.category,
        tags: normalizedTags,
        coverImageUrl: input.coverImageUrl.trim(),
        coverImageAlt: input.coverImageUrl.trim() ? input.coverImageAlt.trim() : "",
        authorName: effectiveAuthor,
        seoTitle: input.seoTitle.trim(),
        seoDescription: input.seoDescription.trim(),
        featured: input.featured,
        status: targetStatus,
        version: nextVersion,
        readingTimeMinutes: estimateReadingTimeMinutes(input.contentMarkdown),
        publishedAt,
        archivedAt,
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
        createdBy: existing?.createdBy ?? operator.userId ?? "local-operator",
        updatedBy: operator.userId ?? "local-operator",
      };

      if (existingIndex >= 0) {
        state.blogPosts[existingIndex] = record;
      } else {
        state.blogPosts.unshift(record);
      }

      const auditAction = !existing
        ? targetStatus === "published"
          ? "blog_post_published"
          : "blog_post_created"
        : targetStatus === "published" && existing.status !== "published"
          ? "blog_post_published"
          : targetStatus === "archived" && existing.status !== "archived"
            ? "blog_post_archived"
            : "blog_post_updated";

      appendAuditEvent(state, operator, {
        entityType: "blog",
        entityId: record.id,
        action: auditAction,
        reason: `Status: ${record.status} · /blog/${record.slug}`,
        publicVersion: record.version,
      });

      if (idempotencyKey) {
        state.idempotency[idempotencyKey] = {
          payloadHash: idempotencyPayloadHash,
          response: { post: record },
          createdAt: nowIso,
        };
      }

      return { kind: "ok" as const, data: record };
    });

    return outcome;
  } catch (error) {
    return handleBlogAdminError(error);
  }
}

export async function setAdminBlogPostStatusOp(input: {
  readonly id: string;
  readonly expectedVersion: number;
  readonly status: BlogPostStatus;
  readonly reason?: string;
}): Promise<AdminActionResult<AdminBlogPostRecord>> {
  try {
    const operator = await requireAdminOperator("owner");

    const outcome = await mutateOperationsState((state) => {
      state.blogPosts ??= [];
      const index = state.blogPosts.findIndex((post) => post.id === input.id);
      if (index < 0) {
        return {
          kind: "conflict" as const,
          message: "Artigo não encontrado. Recarregue a lista do blog.",
        };
      }

      const existing = state.blogPosts[index];
      if (existing.version !== input.expectedVersion) {
        return {
          kind: "conflict" as const,
          message: "O artigo mudou em outra sessão. Recarregue antes de alterar o status.",
          currentVersion: existing.version,
        };
      }

      if (input.status === "published") {
        const readinessIssues = evaluateBlogPostPublishReadiness({
          title: existing.title,
          slug: existing.slug,
          excerpt: existing.excerpt,
          contentMarkdown: existing.contentMarkdown,
          category: existing.category,
          authorName: existing.authorName,
          coverImageUrl: existing.coverImageUrl,
          coverImageAlt: existing.coverImageAlt,
        });
        if (readinessIssues.length > 0) {
          return {
            kind: "validation" as const,
            message: readinessIssues[0].message,
            fieldErrors: buildFieldErrorMap(readinessIssues),
          };
        }
      }

      const nowIso = new Date().toISOString();
      const updated: AdminBlogPostRecord = {
        ...existing,
        status: input.status,
        version: existing.version + 1,
        publishedAt:
          input.status === "published" ? (existing.publishedAt ?? nowIso) : existing.publishedAt,
        archivedAt: input.status === "archived" ? nowIso : null,
        updatedAt: nowIso,
        updatedBy: operator.userId ?? "local-operator",
      };

      state.blogPosts[index] = updated;
      appendAuditEvent(state, operator, {
        entityType: "blog",
        entityId: updated.id,
        action:
          input.status === "published"
            ? "blog_post_published"
            : input.status === "archived"
              ? "blog_post_archived"
              : "blog_post_unpublished",
        reason:
          input.reason?.trim() || `Status alterado de ${existing.status} para ${input.status}`,
        publicVersion: updated.version,
      });

      return { kind: "ok" as const, data: updated };
    });

    return outcome;
  } catch (error) {
    return handleBlogAdminError(error);
  }
}

export async function deleteAdminBlogDraftOp(input: {
  readonly id: string;
  readonly expectedVersion: number;
}): Promise<AdminActionResult<{ readonly id: string }>> {
  try {
    const operator = await requireAdminOperator("editor");

    const outcome = await mutateOperationsState((state) => {
      state.blogPosts ??= [];
      const index = state.blogPosts.findIndex((post) => post.id === input.id);
      if (index < 0) {
        return {
          kind: "conflict" as const,
          message: "Rascunho não encontrado. Recarregue a lista do blog.",
        };
      }

      const existing = state.blogPosts[index];
      if (existing.version !== input.expectedVersion) {
        return {
          kind: "conflict" as const,
          message: "O rascunho mudou em outra sessão. Recarregue antes de excluir.",
          currentVersion: existing.version,
        };
      }

      if (existing.status !== "draft" || existing.publishedAt !== null) {
        return {
          kind: "validation" as const,
          message:
            "Artigos publicados ou que já estiveram no ar não podem ser excluídos — arquive o artigo para preservar o histórico.",
        };
      }

      state.blogPosts.splice(index, 1);
      appendAuditEvent(state, operator, {
        entityType: "blog",
        entityId: existing.id,
        action: "blog_draft_deleted",
        reason: `Rascunho não publicado descartado (/blog/${existing.slug}).`,
      });

      return { kind: "ok" as const, data: { id: existing.id } };
    });

    return outcome;
  } catch (error) {
    return handleBlogAdminError(error);
  }
}
