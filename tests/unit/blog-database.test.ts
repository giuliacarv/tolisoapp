import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { AdminBlogPostRecord } from "@/domain/blog";
import { createInitialLocalState } from "@/services/admin-store.server";

const ownerId = "00000000-0000-4000-8000-000000000011";
const editorId = "00000000-0000-4000-8000-000000000012";

function makeBlogPost(overrides: Partial<AdminBlogPostRecord> = {}): AdminBlogPostRecord {
  const now = new Date(Date.now() - 60_000).toISOString();
  return {
    id: "pst_sql_01",
    slug: "guia-real-de-economia",
    title: "Como conferir se o desconto vale a pena na prática",
    excerpt: "Compare preço final, condições do cupom e valor do frete antes de fechar o carrinho.",
    contentMarkdown:
      "## Compare o total no carrinho\n\nPreço riscado sozinho não comprova economia. Verifique o valor com frete e as regras de pagamento antes de decidir.",
    category: "comprar-melhor",
    tags: ["economia", "frete"],
    coverImageUrl: "",
    coverImageAlt: "",
    authorName: "Giulia",
    seoTitle: "",
    seoDescription: "",
    featured: true,
    status: "draft",
    version: 1,
    readingTimeMinutes: 1,
    publishedAt: null,
    archivedAt: null,
    createdAt: now,
    updatedAt: now,
    createdBy: editorId,
    updatedBy: editorId,
    ...overrides,
  };
}

describe("Banco PostgreSQL do blog: migration idempotente, RLS, RBAC e atomicidade", () => {
  let db: PGlite;

  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      CREATE ROLE anon;
      CREATE ROLE authenticated;
      CREATE ROLE service_role BYPASSRLS;
      CREATE SCHEMA auth;
      CREATE TABLE auth.users(id uuid PRIMARY KEY);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$
        SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
      INSERT INTO auth.users VALUES('${ownerId}'), ('${editorId}');
    `);

    await db.exec(await readFile("db/schema.sql", "utf8"));
    await db.exec(await readFile("db/admin-workspace.sql", "utf8"));
    await db.exec(await readFile("db/admin-workspace-authenticated-rpc.sql", "utf8"));
    const blogMigration = await readFile("db/blog-posts.sql", "utf8");
    // Aplica duas vezes para provar idempotência da migration
    await db.exec(blogMigration);
    await db.exec(blogMigration);

    await db.exec(
      `INSERT INTO public.catalog_operators(user_id, role, active) VALUES
        ('${ownerId}', 'owner', true),
        ('${editorId}', 'editor', true);`,
    );
  }, 30_000);

  afterAll(async () => {
    await db?.close();
  });

  async function asAuthenticated<T>(actor: string, fn: () => Promise<T>): Promise<T> {
    await db.exec("SET ROLE authenticated");
    await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [actor]);
    try {
      return await fn();
    } finally {
      await db.exec("RESET ROLE");
      await db.query("SELECT set_config('request.jwt.claim.sub', '', false)");
    }
  }

  it("bloqueia escrita direta em public.blog_posts por anon e authenticated", async () => {
    for (const role of ["anon", "authenticated"]) {
      await db.exec(`SET ROLE ${role}`);
      try {
        await expect(
          db.query(
            `INSERT INTO public.blog_posts(id, slug, title, category, author_name)
             VALUES ('pst_x', 'hack-post', 'Tentativa direta', 'comprar-melhor', 'Alguem')`,
          ),
        ).rejects.toThrow(/permission denied/);
        await expect(db.query("DELETE FROM public.blog_posts")).rejects.toThrow(
          /permission denied/,
        );
        await expect(db.query("TRUNCATE public.blog_posts")).rejects.toThrow(/permission denied/);
      } finally {
        await db.exec("RESET ROLE");
      }
    }
  });

  it("mantém rascunhos invisíveis via RLS, exige owner para publicar e oculta ao arquivar", async () => {
    // 1. Bootstrap inicial do workspace pelo owner
    const initial = createInitialLocalState();
    const rev1 = await asAuthenticated(ownerId, async () => {
      const res = await db.query<{ admin_commit_workspace: string }>(
        "SELECT public.admin_commit_workspace($1, $2::jsonb)",
        [0, JSON.stringify(initial)],
      );
      return Number(res.rows[0].admin_commit_workspace);
    });
    expect(rev1).toBe(1);

    // 2. Editor pode salvar um rascunho no workspace, mas não pode publicar
    const draft = makeBlogPost({ status: "draft", version: 1 });
    const withDraft = { ...initial, blogPosts: [draft] };
    const rev2 = await asAuthenticated(editorId, async () => {
      const res = await db.query<{ admin_commit_workspace: string }>(
        "SELECT public.admin_commit_workspace($1, $2::jsonb)",
        [rev1, JSON.stringify(withDraft)],
      );
      return Number(res.rows[0].admin_commit_workspace);
    });
    expect(rev2).toBe(2);

    // Editor tentando publicar deve falhar com OWNER_REQUIRED
    const editorPublishAttempt = {
      ...initial,
      blogPosts: [
        {
          ...draft,
          status: "published" as const,
          version: 2,
          publishedAt: new Date(Date.now() - 10_000).toISOString(),
        },
      ],
    };
    await expect(
      asAuthenticated(editorId, () =>
        db.query("SELECT public.admin_commit_workspace($1, $2::jsonb)", [
          rev2,
          JSON.stringify(editorPublishAttempt),
        ]),
      ),
    ).rejects.toThrow(/OWNER_REQUIRED/);

    // anon não vê rascunho
    await db.exec("SET ROLE anon");
    try {
      const visible = await db.query("SELECT id FROM public.blog_posts");
      expect(visible.rows).toHaveLength(0);
    } finally {
      await db.exec("RESET ROLE");
    }

    // 3. Owner tentando publicar artigo incompleto falha com BLOG_POST_INCOMPLETE
    const incompletePublish = {
      ...initial,
      blogPosts: [
        {
          ...draft,
          title: "Curto",
          status: "published" as const,
          version: 2,
          publishedAt: new Date(Date.now() - 10_000).toISOString(),
        },
      ],
    };
    await expect(
      asAuthenticated(ownerId, () =>
        db.query("SELECT public.admin_commit_workspace($1, $2::jsonb)", [
          rev2,
          JSON.stringify(incompletePublish),
        ]),
      ),
    ).rejects.toThrow(/BLOG_POST_INCOMPLETE/);

    // 4. Owner publica artigo completo → imediatamente visível para anon
    const publishedPost = {
      ...draft,
      status: "published" as const,
      version: 2,
      publishedAt: new Date(Date.now() - 10_000).toISOString(),
    };
    const withPublished = { ...initial, blogPosts: [publishedPost] };
    const rev3 = await asAuthenticated(ownerId, async () => {
      const res = await db.query<{ admin_commit_workspace: string }>(
        "SELECT public.admin_commit_workspace($1, $2::jsonb)",
        [rev2, JSON.stringify(withPublished)],
      );
      return Number(res.rows[0].admin_commit_workspace);
    });
    expect(rev3).toBe(3);

    await db.exec("SET ROLE anon");
    try {
      const visible = await db.query<{ slug: string; title: string }>(
        "SELECT slug, title FROM public.blog_posts",
      );
      expect(visible.rows).toEqual([{ slug: publishedPost.slug, title: publishedPost.title }]);
    } finally {
      await db.exec("RESET ROLE");
    }

    // 5. Remoção física de artigo publicado é rejeitada (ARCHIVE_INSTEAD_OF_DELETE)
    await expect(
      asAuthenticated(ownerId, () =>
        db.query("SELECT public.admin_commit_workspace($1, $2::jsonb)", [
          rev3,
          JSON.stringify({ ...initial, blogPosts: [] }),
        ]),
      ),
    ).rejects.toThrow(/ARCHIVE_INSTEAD_OF_DELETE/);

    // 6. Arquivar remove o artigo da leitura pública via RLS
    const archivedPost = {
      ...publishedPost,
      status: "archived" as const,
      version: 3,
      archivedAt: new Date().toISOString(),
    };
    const rev4 = await asAuthenticated(ownerId, async () => {
      const res = await db.query<{ admin_commit_workspace: string }>(
        "SELECT public.admin_commit_workspace($1, $2::jsonb)",
        [rev3, JSON.stringify({ ...initial, blogPosts: [archivedPost] })],
      );
      return Number(res.rows[0].admin_commit_workspace);
    });
    expect(rev4).toBe(4);

    await db.exec("SET ROLE anon");
    try {
      const visible = await db.query("SELECT id FROM public.blog_posts");
      expect(visible.rows).toHaveLength(0);
    } finally {
      await db.exec("RESET ROLE");
    }
  });
});
