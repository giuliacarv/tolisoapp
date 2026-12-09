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

import { createManualDraftOp, saveOfferDraftOp } from "@/services/admin-operations.server";
import {
  mutateOperationsState,
  readOperationsState,
  setLocalStatePathForTests,
} from "@/services/admin-store.server";

describe("Validação do cadastro manual de produto no servidor", () => {
  let temporaryDirectory: string;

  beforeEach(async () => {
    process.env.ADMIN_LOCAL_SANDBOX = "true";
    temporaryDirectory = await mkdtemp(join(tmpdir(), "pescaoferta-admin-manual-validation-"));
    setLocalStatePathForTests(join(temporaryDirectory, "operations.json"));
    await mutateOperationsState((state) => {
      state.drafts = [];
      state.events = [];
    });
  });

  afterEach(async () => {
    setLocalStatePathForTests(null);
    vi.unstubAllEnvs();
    await rm(temporaryDirectory, { recursive: true, force: true });
  });

  it("rejeita criar rascunho sem nome", async () => {
    const result = await createManualDraftOp({
      requestId: "00000000-0000-4000-8000-000000000020",
      initialPayload: {},
    });

    expect(result.kind).toBe("validation");
    if (result.kind === "validation") expect(result.message).toContain("nome");
    expect((await readOperationsState()).drafts).toHaveLength(0);
  });

  it("aceita nome sem preço para completar o rascunho depois", async () => {
    const result = await createManualDraftOp({
      requestId: "00000000-0000-4000-8000-000000000021",
      initialPayload: { name: "Produto sem preço inicial" },
    });

    expect(result.kind).toBe("ok");
    if (result.kind === "ok") {
      expect(result.data.payload.name).toBe("Produto sem preço inicial");
      expect(result.data.payload.currentPrice).toBeNull();
    }
    expect((await readOperationsState()).drafts).toHaveLength(1);
  });

  it("impede dois cadastros concorrentes com a mesma URL e chaves diferentes", async () => {
    const initialPayload = {
      name: "Produto isolado",
      storeId: "str_amazon",
      destinationUrl: "https://www.amazon.com.br/dp/MANUAL_FIXTURE",
    };
    const results = await Promise.all([
      createManualDraftOp({ requestId: "manual-url-fixture-one", initialPayload }),
      createManualDraftOp({ requestId: "manual-url-fixture-two", initialPayload }),
    ]);
    expect(results.map((r) => r.kind).sort()).toEqual(["conflict", "ok"]);
    expect((await readOperationsState()).drafts).toHaveLength(1);
  });

  it("não mescla nomes semelhantes com URLs distintas", async () => {
    for (const suffix of ["A", "B"]) {
      const result = await createManualDraftOp({
        requestId: `manual-variant-${suffix}`,
        initialPayload: {
          name: "Mesmo nome de produto e outra variante",
          destinationUrl: `https://www.amazon.com.br/dp/VARIANT_${suffix}`,
        },
      });
      expect(result.kind).toBe("ok");
    }
    expect((await readOperationsState()).drafts).toHaveLength(2);
  });

  it("confere duplicidade ao completar dois rascunhos criados sem URL", async () => {
    const drafts = await Promise.all(
      ["one", "two"].map((suffix) =>
        createManualDraftOp({
          requestId: `incomplete-${suffix}`,
          initialPayload: { name: `Fixture incompleta ${suffix}` },
        }),
      ),
    );
    for (const [index, draft] of drafts.entries()) {
      if (draft.kind !== "ok") throw new Error("Fixture não criada");
      const saved = await saveOfferDraftOp({
        id: draft.data.id,
        expectedVersion: draft.data.version,
        payload: {
          destinationUrl: "https://www.amazon.com.br/dp/SAME_COMPLETED_FIXTURE",
        },
      });
      expect(saved.kind).toBe(index === 0 ? "ok" : "conflict");
    }
    const state = await readOperationsState();
    expect(state.drafts.filter((draft) => draft.payload.destinationUrl)).toHaveLength(1);
    expect(state.drafts.filter((draft) => !draft.payload.destinationUrl)[0].version).toBe(1);
  });

  it("limita o identificador externo à loja e preserva caminhos de URL sensíveis a maiúsculas", async () => {
    for (const storeId of ["str_amazon", "str_mercado_livre"]) {
      expect(
        (
          await createManualDraftOp({
            requestId: `external-${storeId}`,
            initialPayload: {
              name: "Fixture com SKU de loja",
              storeId,
              externalId: "SKU-ISOLADO",
            },
          })
        ).kind,
      ).toBe("ok");
    }
    expect(
      (
        await createManualDraftOp({
          requestId: "same-sku-same-store",
          initialPayload: {
            name: "Outra descrição",
            storeId: "str_amazon",
            externalId: "SKU-ISOLADO",
          },
        })
      ).kind,
    ).toBe("conflict");
    for (const path of ["CASE", "case"]) {
      expect(
        (
          await createManualDraftOp({
            requestId: `path-${path}`,
            initialPayload: {
              name: "Fixture de caminho",
              destinationUrl: `https://www.amazon.com.br/product/${path}`,
            },
          })
        ).kind,
      ).toBe("ok");
    }
    expect((await readOperationsState()).drafts).toHaveLength(4);
  });
});
