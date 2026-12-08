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

import { createManualDraftOp } from "@/services/admin-operations.server";
import {
  mutateOperationsState,
  readOperationsState,
  setLocalStatePathForTests,
} from "@/services/admin-store.server";

describe("Validação do cadastro manual de produto no servidor", () => {
  let temporaryDirectory: string;

  beforeEach(async () => {
    process.env.ADMIN_LOCAL_SANDBOX = "true";
    temporaryDirectory = await mkdtemp(join(tmpdir(), "toliso-admin-manual-validation-"));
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
});
