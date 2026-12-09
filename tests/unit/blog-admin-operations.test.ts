import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let mockedPersona = "owner";

vi.mock("@tanstack/react-start/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-start/server")>()),
  getCookie: vi.fn(() => mockedPersona),
}));

vi.mock("@/services/account.server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/account.server")>()),
  accountConfiguration: vi.fn(() => ({ kind: "missing" as const })),
}));

import {
  deleteAdminBlogDraftOp,
  saveAdminBlogPostOp,
  setAdminBlogPostStatusOp,
} from "@/services/admin-blog.server";
import {
  mutateOperationsState,
  readOperationsState,
  setLocalStatePathForTests,
} from "@/services/admin-store.server";
import { findPublishedBlogPostBySlugOp, listPublishedBlogPostsOp } from "@/services/blog.server";

const COMPLETE_POST = {
  title: "7 sinais de que aquela promoção não é tão boa quanto parece",
  slug: "7-sinais-promocao-falsa",
  excerpt:
    "Confira preço anterior, regras de pagamento, frete e condições do cupom antes de fechar o carrinho.",
  contentMarkdown:
    "## Compare o valor total\n\nPreço riscado não prova desconto. Some o frete, confira se há exigência de Pix ou assinatura e compare com outras lojas antes de comprar.",
  category: "comprar-melhor" as const,
  tags: ["promoções", "frete"],
  coverImageUrl: "",
  coverImageAlt: "",
  authorName: "Giulia",
  seoTitle: "",
  seoDescription: "",
  featured: true,
};

describe("Operações administrativas e leitura pública do blog", () => {
  let temporaryDirectory: string;

  beforeEach(async () => {
    mockedPersona = "owner";
    process.env.ADMIN_LOCAL_SANDBOX = "true";
    temporaryDirectory = await mkdtemp(join(tmpdir(), "toliso-admin-blog-"));
    setLocalStatePathForTests(join(temporaryDirectory, "operations.json"));
    await mutateOperationsState((state) => {
      state.blogPosts = [];
      state.events = [];
      state.idempotency = {};
    });
  });

  afterEach(async () => {
    setLocalStatePathForTests(null);
    vi.unstubAllEnvs();
    await rm(temporaryDirectory, { recursive: true, force: true });
  });

  it("garante idempotência de criação, bloqueia conflito de slug e isola rascunhos da vitrine", async () => {
    const requestId = "00000000-0000-4000-8000-000000000101";
    const [first, replay] = await Promise.all([
      saveAdminBlogPostOp({ ...COMPLETE_POST, status: "draft", requestId }),
      saveAdminBlogPostOp({ ...COMPLETE_POST, status: "draft", requestId }),
    ]);

    expect(first.kind).toBe("ok");
    expect(replay.kind).toBe("ok");
    if (first.kind === "ok" && replay.kind === "ok") {
      expect(replay.data.id).toBe(first.data.id);
    }

    // Rascunho nunca aparece na leitura pública
    expect(await listPublishedBlogPostsOp()).toEqual([]);
    expect(await findPublishedBlogPostBySlugOp(COMPLETE_POST.slug)).toBeNull();

    // Outro requestId com o mesmo slug falha por conflito
    const collision = await saveAdminBlogPostOp({
      ...COMPLETE_POST,
      title: "Outro título usando mesmo slug",
      status: "draft",
      requestId: "00000000-0000-4000-8000-000000000102",
    });
    expect(collision.kind).toBe("conflict");
  });

  it("respeita RBAC: editor cria rascunho mas não publica; owner publica, arquiva e audita", async () => {
    mockedPersona = "editor";
    const draft = await saveAdminBlogPostOp({
      ...COMPLETE_POST,
      status: "draft",
      requestId: "00000000-0000-4000-8000-000000000201",
    });
    expect(draft.kind).toBe("ok");
    if (draft.kind !== "ok") return;

    const forbiddenPublish = await saveAdminBlogPostOp({
      ...COMPLETE_POST,
      id: draft.data.id,
      expectedVersion: draft.data.version,
      status: "published",
    });
    expect(forbiddenPublish.kind).toBe("forbidden");

    mockedPersona = "owner";
    const published = await setAdminBlogPostStatusOp({
      id: draft.data.id,
      expectedVersion: draft.data.version,
      status: "published",
    });
    expect(published.kind).toBe("ok");
    if (published.kind !== "ok") return;

    // Agora aparece no /blog e /blog/$slug
    const publicList = await listPublishedBlogPostsOp();
    expect(publicList).toHaveLength(1);
    expect(publicList[0].slug).toBe(COMPLETE_POST.slug);
    const bySlug = await findPublishedBlogPostBySlugOp(COMPLETE_POST.slug);
    expect(bySlug?.title).toBe(COMPLETE_POST.title);

    // Editor não pode alterar artigo já publicado
    mockedPersona = "editor";
    const forbiddenEdit = await saveAdminBlogPostOp({
      ...COMPLETE_POST,
      id: published.data.id,
      expectedVersion: published.data.version,
      title: "Tentativa de edição por editor",
      status: "draft",
    });
    expect(forbiddenEdit.kind).toBe("forbidden");

    // Versão obsoleta gera conflito otimista
    mockedPersona = "owner";
    const staleUpdate = await saveAdminBlogPostOp({
      ...COMPLETE_POST,
      id: published.data.id,
      expectedVersion: 1,
      title: "Edição atrasada",
      status: "published",
    });
    expect(staleUpdate.kind).toBe("conflict");

    // Artigo publicado não pode ser excluído — precisa ser arquivado
    const cannotDelete = await deleteAdminBlogDraftOp({
      id: published.data.id,
      expectedVersion: published.data.version,
    });
    expect(cannotDelete.kind).toBe("validation");

    // Arquivar retira imediatamente do /blog público
    const archived = await setAdminBlogPostStatusOp({
      id: published.data.id,
      expectedVersion: published.data.version,
      status: "archived",
    });
    expect(archived.kind).toBe("ok");
    expect(await listPublishedBlogPostsOp()).toEqual([]);
    expect(await findPublishedBlogPostBySlugOp(COMPLETE_POST.slug)).toBeNull();

    const state = await readOperationsState();
    const blogEvents = state.events.filter((e) => e.entityType === "blog");
    expect(blogEvents.length).toBeGreaterThanOrEqual(3);
  });

  it("permite descartar rascunho puro nunca publicado", async () => {
    const created = await saveAdminBlogPostOp({
      ...COMPLETE_POST,
      slug: "rascunho-descartavel",
      status: "draft",
      requestId: "00000000-0000-4000-8000-000000000301",
    });
    expect(created.kind).toBe("ok");
    if (created.kind !== "ok") return;

    const deleted = await deleteAdminBlogDraftOp({
      id: created.data.id,
      expectedVersion: created.data.version,
    });
    expect(deleted.kind).toBe("ok");

    const state = await readOperationsState();
    expect(state.blogPosts).toHaveLength(0);
  });
});
