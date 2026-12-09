import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-start/server")>()),
  getCookie: vi.fn(() => "owner"),
}));
vi.mock("@/services/account.server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/account.server")>()),
  accountConfiguration: vi.fn(() => ({ kind: "missing" as const })),
}));

import { saveAdminCouponOp } from "@/services/admin-operations.server";
import {
  mutateOperationsState,
  readOperationsState,
  setLocalStatePathForTests,
} from "@/services/admin-store.server";

const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const baseInput = {
  storeId: "str_amazon",
  title: "Cupom de teste idempotente",
  description: "Oferta de teste isolada",
  code: "TESTE10",
  isAutomaticOffer: false,
  discountType: "percentage" as const,
  discountValue: 10,
  minimumPurchase: null,
  expiresAt,
  terms: "Válido para o exemplo de teste",
  destinationUrl: "",
  sourceUrl: "",
  status: "draft" as const,
  markValidatedNow: false,
};

describe("Idempotência de criação de cupom", () => {
  let temporaryDirectory: string;

  beforeEach(async () => {
    process.env.ADMIN_LOCAL_SANDBOX = "true";
    temporaryDirectory = await mkdtemp(join(tmpdir(), "pescaoferta-admin-coupon-idempotency-"));
    setLocalStatePathForTests(join(temporaryDirectory, "operations.json"));
    await mutateOperationsState((state) => {
      state.coupons = [];
      state.events = [];
    });
  });

  afterEach(async () => {
    setLocalStatePathForTests(null);
    vi.unstubAllEnvs();
    await rm(temporaryDirectory, { recursive: true, force: true });
  });

  it("retorna o mesmo cupom e audita replay concorrente sem dados comerciais", async () => {
    const request = {
      ...baseInput,
      requestId: "00000000-0000-4000-8000-000000000001",
    };

    const [first, replay] = await Promise.all([
      saveAdminCouponOp(request),
      saveAdminCouponOp(request),
    ]);

    expect(first.kind).toBe("ok");
    expect(replay.kind).toBe("ok");
    if (first.kind !== "ok" || replay.kind !== "ok") return;
    expect(replay.data.id).toBe(first.data.id);

    const state = await readOperationsState();
    expect(state.coupons).toHaveLength(1);
    expect(state.events.filter((event) => event.action === "coupon_created")).toHaveLength(1);
    const retryEvents = state.events.filter((event) => event.action === "coupon_create_replayed");
    expect(retryEvents).toHaveLength(1);
    expect(retryEvents[0]).toMatchObject({
      entityType: "coupon",
      entityId: "creation-request",
      reason: "Retentativa idempotente; resposta original devolvida.",
    });
    expect(JSON.stringify(retryEvents[0])).not.toContain(baseInput.title);
    expect(JSON.stringify(retryEvents[0])).not.toContain(baseInput.code);
    expect(JSON.stringify(retryEvents[0])).not.toContain(request.requestId);
  });

  it("rejeita chave repetida com conteúdo divergente sem duplicar cupom", async () => {
    const request = {
      ...baseInput,
      requestId: "00000000-0000-4000-8000-000000000002",
    };
    const first = await saveAdminCouponOp(request);
    expect(first.kind).toBe("ok");

    const replay = await saveAdminCouponOp({
      ...request,
      title: "Conteúdo divergente",
    });

    expect(replay.kind).toBe("conflict");
    const state = await readOperationsState();
    expect(state.coupons).toHaveLength(1);
    expect(state.events.filter((event) => event.action === "coupon_created")).toHaveLength(1);
    const conflictEvents = state.events.filter(
      (event) => event.action === "coupon_create_conflict",
    );
    expect(conflictEvents).toHaveLength(1);
    expect(conflictEvents[0]).toMatchObject({
      entityType: "coupon",
      entityId: "creation-request",
      reason: "requestId reutilizado com conteúdo divergente; nenhum cupom novo criado.",
    });
    expect(JSON.stringify(conflictEvents[0])).not.toContain(baseInput.title);
    expect(JSON.stringify(conflictEvents[0])).not.toContain(baseInput.code);
    expect(JSON.stringify(conflictEvents[0])).not.toContain(request.requestId);
    expect(JSON.stringify(conflictEvents[0])).not.toContain("Conteúdo divergente");
  });

  it("identifica o mesmo cupom comercial mesmo com um requestId novo", async () => {
    const first = await saveAdminCouponOp({
      ...baseInput,
      requestId: "00000000-0000-4000-8000-000000000005",
    });
    expect(first.kind).toBe("ok");

    const duplicate = await saveAdminCouponOp({
      ...baseInput,
      title: "Outro título editorial",
      code: " teste 10 ",
      requestId: "00000000-0000-4000-8000-000000000006",
    });

    expect(duplicate.kind).toBe("conflict");
    if (duplicate.kind !== "conflict") return;
    expect(duplicate.message).toContain("mesma loja, código, validade e condições");
    expect(duplicate.message).not.toContain(baseInput.code);
    const state = await readOperationsState();
    expect(state.coupons).toHaveLength(1);
    expect(state.events).toHaveLength(1);
    expect(state.events[0].action).toBe("coupon_created");
  });

  it("permite reutilizar código quando as condições comerciais distinguem a campanha", async () => {
    const first = await saveAdminCouponOp({
      ...baseInput,
      requestId: "00000000-0000-4000-8000-000000000007",
    });
    expect(first.kind).toBe("ok");

    const distinctCampaign = await saveAdminCouponOp({
      ...baseInput,
      discountValue: 15,
      expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      requestId: "00000000-0000-4000-8000-000000000008",
    });

    expect(distinctCampaign.kind).toBe("ok");
    const state = await readOperationsState();
    expect(state.coupons).toHaveLength(2);
  });

  it("permite editar o próprio cupom sem detectar a identidade como duplicada", async () => {
    const created = await saveAdminCouponOp({
      ...baseInput,
      requestId: "00000000-0000-4000-8000-000000000009",
    });
    expect(created.kind).toBe("ok");
    if (created.kind !== "ok") return;

    const updated = await saveAdminCouponOp({
      ...baseInput,
      id: created.data.id,
      expectedVersion: created.data.publicVersion,
      title: "Título editorial revisado",
    });

    expect(updated.kind).toBe("ok");
    if (updated.kind !== "ok") return;
    expect(updated.data.id).toBe(created.data.id);
    expect(updated.data.title).toBe("Título editorial revisado");
    const state = await readOperationsState();
    expect(state.coupons).toHaveLength(1);
  });

  it("audita conflito de versão sem incluir dados do cupom", async () => {
    const created = await saveAdminCouponOp({
      ...baseInput,
      requestId: "00000000-0000-4000-8000-000000000003",
    });
    expect(created.kind).toBe("ok");
    if (created.kind !== "ok") return;

    const conflict = await saveAdminCouponOp({
      ...baseInput,
      id: created.data.id,
      expectedVersion: created.data.publicVersion - 1,
      title: "Título atualizado em outra sessão",
    });
    expect(conflict.kind).toBe("conflict");

    const state = await readOperationsState();
    expect(state.coupons).toHaveLength(1);
    const conflictEvents = state.events.filter((event) => event.action === "coupon_edit_conflict");
    expect(conflictEvents).toHaveLength(1);
    expect(conflictEvents[0]).toMatchObject({
      entityType: "coupon",
      entityId: "draft-version",
      reason: "Conflito de versão do rascunho; edição existente preservada.",
    });
    expect(JSON.stringify(conflictEvents[0])).not.toContain(baseInput.title);
    expect(JSON.stringify(conflictEvents[0])).not.toContain(baseInput.code);
    expect(JSON.stringify(conflictEvents[0])).not.toContain("Título atualizado em outra sessão");
  });

  it("audita conflito da versão pública sem guardar conteúdo comercial", async () => {
    const request = {
      ...baseInput,
      requestId: "00000000-0000-4000-8000-000000000004",
      sourceUrl: "https://www.amazon.com.br/dp/TESTE",
      destinationUrl: "https://www.amazon.com.br/dp/TESTE",
      permissionReference: "Referência de autorização isolada",
      status: "published" as const,
      markValidatedNow: true,
    };
    const published = await saveAdminCouponOp(request);
    expect(published.kind).toBe("ok");
    if (published.kind !== "ok") return;

    const conflict = await saveAdminCouponOp({
      ...request,
      id: published.data.id,
      expectedVersion: published.data.publicVersion,
      expectedPublicVersion: published.data.publicVersion - 1,
    });
    expect(conflict.kind).toBe("conflict");

    const state = await readOperationsState();
    expect(state.coupons).toHaveLength(1);
    expect(state.coupons[0].publicVersion).toBe(published.data.publicVersion);
    const conflictEvents = state.events.filter(
      (event) => event.action === "coupon_public_version_conflict",
    );
    expect(conflictEvents).toHaveLength(1);
    expect(conflictEvents[0]).toMatchObject({
      entityType: "coupon",
      entityId: "public-version",
      reason: "Conflito de versão pública; publicação existente preservada.",
    });
    const serializedEvent = JSON.stringify(conflictEvents[0]);
    expect(serializedEvent).not.toContain(baseInput.title);
    expect(serializedEvent).not.toContain(baseInput.code);
    expect(serializedEvent).not.toContain(request.sourceUrl);
    expect(serializedEvent).not.toContain(request.permissionReference);
    expect(serializedEvent).not.toContain(request.requestId);
  });
});
