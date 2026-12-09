import { afterEach, describe, expect, it, vi } from "vitest";
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

vi.mock("@tanstack/react-start/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-start/server")>()),
  getCookie: vi.fn(() => "owner"),
}));
vi.mock("@/services/account.server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/account.server")>()),
  accountConfiguration: vi.fn(() => ({ kind: "missing" as const })),
}));
import {
  createInitialLocalState,
  createDraftInState,
  applyDraftUpdateInState,
  readOperationsState,
  mutateOperationsState,
  setLocalStatePathForTests,
  todayKey,
} from "@/services/admin-store.server";
import { evaluateOfferReadiness } from "@/domain/admin/offer-validation";
import {
  createManualDraftOp,
  reviewOfferDraftOp,
  saveAdminCouponOp,
  saveOfferDraftOp,
  captureOpportunitiesOp,
} from "@/services/admin-operations.server";
import { assertLocalAdminSandbox } from "@/services/admin-environment.server";
import { getAdminOperatorContext } from "@/services/admin-auth.server";
import { getAiEnrichmentStatus } from "@/services/extraction/ai-enrichment.server";
import type { AdminOperatorContext } from "@/domain/admin/types";

const operator: AdminOperatorContext = {
  authenticated: true,
  authorized: true,
  mode: "local-sandbox",
  userId: "probe",
  email: null,
  displayName: "Teste",
  role: "owner",
  canPublish: true,
  canManageSettings: true,
  aiAvailable: false,
  aiEnabled: false,
  aiProviderLabel: "",
  aiTier: null,
  aiModel: null,
};
afterEach(() => {
  vi.unstubAllEnvs();
  setLocalStatePathForTests(null);
});

describe("Regressões da auditoria administrativa", () => {
  it("nega sandbox sem opt-in e em produção, inclusive sem Supabase", async () => {
    vi.stubEnv("ADMIN_LOCAL_SANDBOX", "false");
    expect(() => assertLocalAdminSandbox()).toThrow();
    await expect(getAdminOperatorContext()).rejects.toThrow();
    vi.stubEnv("ADMIN_LOCAL_SANDBOX", "true");
    vi.stubEnv("DEV", false);
    vi.stubEnv("NODE_ENV", "production");
    expect(() => assertLocalAdminSandbox()).toThrow();
  });

  it("configurar chave/endpoint não habilita IA e endpoint customizado não é presumido gratuito", () => {
    vi.stubEnv("AI_PROVIDER", "custom");
    vi.stubEnv("AI_BASE_URL", "https://ai.example/v1");
    vi.stubEnv("ADMIN_AI_ENRICHMENT_ENABLED", "");
    const status = getAiEnrichmentStatus();
    expect(status.available).toBe(true);
    expect(status.enabled).toBe(false);
    expect(status.tier).toBe("paid");
  });

  it("rejeita fonte externa à loja e conferência falsa sem permissão ou snapshot", () => {
    const state = createInitialLocalState();
    const draft = createDraftInState(state, operator, {
      initialPayload: {
        name: "Produto",
        description: "Descrição de teste suficiente",
        storeId: "str_amazon",
        categoryId: "eletronicos",
        currentPrice: 50,
        originalPrice: 100,
        imageUrl: "https://example.com/p.png",
        imageRightsConfirmed: true,
        sourceUrl: "https://example.com/source",
        destinationUrl: "https://example.com/dest",
        expiresAt: new Date(Date.now() + 86400000).toISOString(),
      },
    });
    const report = evaluateOfferReadiness(draft, {
      stores: state.stores,
      categories: state.categories,
    });
    expect(report.readyToPublish).toBe(false);
    expect(report.blockers.map((b) => b.field)).toEqual(
      expect.arrayContaining(["sourceUrl", "destinationUrl", "permissionReference"]),
    );
  });

  it("rejeitar sugestão de IA remove o valor e a proveniência sugerida", () => {
    const state = createInitialLocalState();
    const draft = createDraftInState(state, operator, {
      initialPayload: { name: "Sugestão rejeitada" },
      fieldProvenance: {
        name: { source: "ai_suggested", method: "fixture", extractedAt: new Date().toISOString() },
      },
    });
    const result = applyDraftUpdateInState(state, operator, {
      id: draft.id,
      expectedVersion: 1,
      payload: {},
      rejectedAiFields: ["name"],
    });
    expect(result.kind).toBe("ok");
    expect(state.drafts[0].payload.name).toBe("");
    expect(state.drafts[0].fieldProvenance.name).toBeUndefined();
  });

  it("vincula a revisão do cupom à versão comercial e permite repetir cadastro manual", async () => {
    vi.stubEnv("ADMIN_LOCAL_SANDBOX", "true");
    const directory = await mkdtemp(join(tmpdir(), "pescaoferta-coupon-review-"));
    try {
      setLocalStatePathForTests(join(directory, "state.json"));
      const first = await createManualDraftOp({
        requestId: "manual-attempt-1",
        initialPayload: { name: "Rascunho reaproveitado após falha de rede" },
      });
      const replay = await createManualDraftOp({
        requestId: "manual-attempt-1",
        initialPayload: { name: "Rascunho reaproveitado após falha de rede" },
      });
      const second = await createManualDraftOp({
        requestId: "manual-attempt-2",
        initialPayload: { name: "Próximo rascunho" },
      });
      expect(first.kind, first.kind === "ok" ? "" : first.message).toBe("ok");
      expect(replay.kind, replay.kind === "ok" ? "" : replay.message).toBe("ok");
      expect(second.kind, second.kind === "ok" ? "" : second.message).toBe("ok");
      if (first.kind !== "ok" || replay.kind !== "ok" || second.kind !== "ok")
        throw new Error("Manual draft creation failed.");
      expect(replay.data.id).toBe(first.data.id);
      expect(second.data.id).not.toBe(first.data.id);

      const expiresAt = new Date(Date.now() + 86_400_000).toISOString();
      const couponInput = {
        requestId: "00000000-0000-4000-8000-000000000004",
        storeId: "str_amazon",
        title: "Cupom de teste",
        description: "Validação isolada",
        code: "TESTE10",
        isAutomaticOffer: false,
        discountType: "percentage" as const,
        discountValue: 10,
        minimumPurchase: null,
        expiresAt,
        terms: "Válido para o exemplo de teste",
        destinationUrl: "https://www.amazon.com.br/dp/TESTE",
        sourceUrl: "https://www.amazon.com.br/dp/TESTE",
        permissionReference: "Condições conferidas no teste isolado",
      };
      const published = await saveAdminCouponOp({
        ...couponInput,
        status: "published",
        markValidatedNow: true,
      });
      expect(published.kind).toBe("ok");
      if (published.kind !== "ok") throw new Error("Coupon publication failed.");
      const edit = await saveAdminCouponOp({
        ...couponInput,
        id: published.data.id,
        expectedVersion: published.data.publicVersion,
        expectedPublicVersion: published.data.publicVersion,
        title: "Cupom alterado após a revisão",
        status: "draft",
      });
      expect(edit.kind).toBe("ok");
      if (edit.kind !== "ok") throw new Error("Coupon edit failed.");
      expect(edit.data.validatedAt).toBeNull();
      expect(edit.data.validationSnapshot).toBeNull();

      const staleReview = await saveAdminCouponOp({
        ...couponInput,
        id: edit.data.id,
        expectedVersion: edit.data.publicVersion,
        expectedPublicVersion: published.data.publicVersion,
        title: edit.data.title,
        status: "published",
      });
      expect(staleReview.kind).not.toBe("ok");

      const revalidated = await saveAdminCouponOp({
        ...couponInput,
        id: edit.data.id,
        expectedVersion: edit.data.publicVersion,
        expectedPublicVersion: published.data.publicVersion,
        title: edit.data.title,
        status: "published",
        markValidatedNow: true,
      });
      expect(revalidated.kind).toBe("ok");
      if (revalidated.kind !== "ok") throw new Error("Coupon revalidation failed.");
      expect(revalidated.data.validationSnapshot?.title).toBe(edit.data.title);
    } finally {
      setLocalStatePathForTests(null);
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("mede o dia operacional no fuso de São Paulo", () => {
    expect(todayKey(new Date("2026-12-05T02:59:59.000Z"))).toBe("2026-12-04");
    expect(todayKey(new Date("2026-12-05T03:00:00.000Z"))).toBe("2026-12-05");
  });

  it("corrupção nunca é convertida em estado vazio nem sobrescrita por mutação", async () => {
    const directory = await mkdtemp(join(tmpdir(), "pescaoferta-corruption-"));
    const path = join(directory, "state.json");
    try {
      setLocalStatePathForTests(path);
      await writeFile(path, "{invalid");
      await expect(readOperationsState()).rejects.toThrow(/preservado/);
      await expect(
        mutateOperationsState((s) => {
          s.drafts = [];
        }),
      ).rejects.toThrow();
      expect(await readFile(path, "utf8")).toBe("{invalid");
    } finally {
      setLocalStatePathForTests(null);
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("reserva a captura antes de processar: repetição concorrente não duplica nem refaz o lote", async () => {
    vi.stubEnv("ADMIN_LOCAL_SANDBOX", "true");
    const directory = await mkdtemp(join(tmpdir(), "pescaoferta-capture-idem-"));
    try {
      setLocalStatePathForTests(join(directory, "state.json"));
      const input = { rawInput: "Produto exemplo por R$ 50,00", requestId: "same-operation" };
      const results = await Promise.all([
        captureOpportunitiesOp(input),
        captureOpportunitiesOp(input),
      ]);
      expect(
        results.map((r) => r.kind),
        JSON.stringify(results),
      ).toEqual(["ok", "ok"]);
      const state = await readOperationsState();
      expect(state.captures).toHaveLength(1);
      expect(state.captures[0].titleHint).toContain("Produto exemplo");
      const conflict = await captureOpportunitiesOp({
        ...input,
        rawInput: "Outro produto por R$ 90,00",
      });
      expect(conflict.kind).toBe("conflict");
    } finally {
      setLocalStatePathForTests(null);
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("conferência via servidor recusa checklist falso antes de gravar evidência", async () => {
    vi.stubEnv("ADMIN_LOCAL_SANDBOX", "true");
    const directory = await mkdtemp(join(tmpdir(), "pescaoferta-review-checks-"));
    try {
      setLocalStatePathForTests(join(directory, "state.json"));
      const created = await createManualDraftOp({
        initialPayload: { name: "Rascunho para revisão do cupom" },
      });
      expect(created.kind, created.kind === "ok" ? "" : created.message).toBe("ok");
      if (created.kind !== "ok") throw Error("create");
      const saved = await saveOfferDraftOp({
        id: created.data.id,
        expectedVersion: 1,
        payload: {
          name: "Produto de teste",
          description: "Produto de teste isolado",
          storeId: "str_amazon",
          categoryId: "eletronicos",
          currentPrice: 50,
          originalPrice: null,
          sourceUrl: "https://www.amazon.com.br/dp/TEST",
          destinationUrl: "https://www.amazon.com.br/dp/TEST",
          imageUrl: "https://example.com/test.png",
          imageRightsConfirmed: true,
          permissionReference: "Licença de teste",
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
        },
      });
      expect(saved.kind).toBe("ok");
      if (saved.kind !== "ok") throw Error("save");
      const reviewed = await reviewOfferDraftOp({
        draftId: saved.data.id,
        expectedVersion: saved.data.version,
        sourceUrl: saved.data.payload.sourceUrl,
        permissionReference: "Licença de teste",
        checks: {
          priceChecked: false,
          referencePriceChecked: false,
          storeAndVariantChecked: false,
          availabilityChecked: false,
          destinationLinkChecked: false,
          imageRightsChecked: false,
          validityChecked: false,
          couponTermsChecked: false,
        },
        notes: "",
      });
      expect(reviewed.kind).toBe("validation");
      expect((await readOperationsState()).drafts[0].lastReview).toBeNull();
    } finally {
      setLocalStatePathForTests(null);
      await rm(directory, { recursive: true, force: true });
    }
  });
});
