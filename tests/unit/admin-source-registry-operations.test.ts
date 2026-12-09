import { mkdtempSync, rmSync } from "node:fs";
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

import { SOURCE_CAPABILITIES } from "@/domain/admin/ingestion";
import { createDefaultWorkspaceSettings } from "@/domain/admin/settings";
import { createDefaultSourceCapabilityReview } from "@/domain/admin/source-registry";
import { saveWorkspaceSettingsOp } from "@/services/admin-operations.server";
import { readOperationsState, setLocalStatePathForTests } from "@/services/admin-store.server";

describe("persistência protegida do registro de fontes", () => {
  let tempDir: string;

  beforeEach(() => {
    process.env.ADMIN_LOCAL_SANDBOX = "true";
    tempDir = mkdtempSync(join(tmpdir(), "pescaoferta-source-registry-test-"));
    setLocalStatePathForTests(join(tempDir, "operations.json"));
  });

  afterEach(() => {
    setLocalStatePathForTests(null);
    rmSync(tempDir, { recursive: true, force: true });
  });

  it("persiste as referências sem alterar o estado de conexão não testada", async () => {
    const defaults = createDefaultWorkspaceSettings();
    const review = createDefaultSourceCapabilityReview(SOURCE_CAPABILITIES[0]);
    const reviewWithReference = {
      ...review,
      proofs: {
        ...review.proofs,
        channelEligibility: {
          status: "confirmed" as const,
          evidenceReference: "https://help.awin.com/docs/source-access",
        },
      },
    };
    const sourceRegistry = {
      ...defaults.sourceRegistry,
      sources: defaults.sourceRegistry.sources.map((source) =>
        source.sourceId === "awin" ? { ...source, capabilities: [reviewWithReference] } : source,
      ),
    };

    const result = await saveWorkspaceSettingsOp({ ...defaults, sourceRegistry });
    expect(result.kind).toBe("ok");

    const state = await readOperationsState();
    const savedReview = state.workspaceSettings?.sourceRegistry.sources.find(
      (source) => source.sourceId === "awin",
    )?.capabilities[0];
    expect(savedReview?.connection).toBe("not_tested");
    expect(savedReview?.proofs.channelEligibility).toEqual({
      status: "confirmed",
      evidenceReference: "https://help.awin.com/docs/source-access",
    });
  });

  it("rejeita um status de conexão enviado pelo cliente", async () => {
    const defaults = createDefaultWorkspaceSettings();
    const review = {
      ...createDefaultSourceCapabilityReview(SOURCE_CAPABILITIES[0]),
      connection: "ok" as const,
    };
    const sourceRegistry = {
      ...defaults.sourceRegistry,
      sources: defaults.sourceRegistry.sources.map((source) =>
        source.sourceId === "awin" ? { ...source, capabilities: [review] } : source,
      ),
    };

    const result = await saveWorkspaceSettingsOp({ ...defaults, sourceRegistry });

    expect(result.kind).toBe("validation");
    if (result.kind === "validation") {
      expect(result.message).toContain("teste executado no servidor");
    }
    const state = await readOperationsState();
    expect(
      state.workspaceSettings?.sourceRegistry.sources.every(
        (source) => source.capabilities.length === 0,
      ) ?? true,
    ).toBe(true);
  });
});
