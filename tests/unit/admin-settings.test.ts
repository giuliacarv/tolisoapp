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

import { generateDistributionPack } from "@/domain/admin/distribution-templates";
import { createEmptyOfferDraftPayload } from "@/domain/admin/offer-validation";
import { createDefaultSourceCapabilityReview } from "@/domain/admin/source-registry";
import {
  adminWorkspaceSettingsSchema,
  buildSanitizedConfigExport,
  createDefaultWorkspaceSettings,
  normalizeWorkspaceSettings,
  parseHashtagsInput,
} from "@/domain/admin/settings";
import {
  createManualDraftOp,
  getWorkspaceSnapshotOp,
  saveWorkspaceSettingsOp,
} from "@/services/admin-operations.server";
import {
  createInitialLocalState,
  readOperationsState,
  setLocalStatePathForTests,
} from "@/services/admin-store.server";

describe("Domínio de configurações administrativas", () => {
  it("normaliza hashtags e rejeita URLs não-HTTPS ou janela de revisão acima de 7 dias", () => {
    expect(parseHashtagsInput("#PescaOférta, outra #ofertas #pescaoferta")).toEqual([
      "#PescaOferta",
      "#outra",
      "#ofertas",
    ]);

    const defaults = createDefaultWorkspaceSettings();
    const badReview = adminWorkspaceSettingsSchema.safeParse({
      ...defaults,
      editorial: { ...defaults.editorial, defaultReviewWindowDays: 10 },
    });
    expect(badReview.success).toBe(false);

    const badUrl = adminWorkspaceSettingsSchema.safeParse({
      ...defaults,
      distribution: {
        ...defaults.distribution,
        publicSiteBaseUrl: "http://inseguro.example.com",
      },
    });
    expect(badUrl.success).toBe(false);

    const okUrl = adminWorkspaceSettingsSchema.safeParse({
      ...defaults,
      distribution: {
        ...defaults.distribution,
        publicSiteBaseUrl: "https://pescaoferta.example.com/",
      },
    });
    expect(okUrl.success).toBe(true);
    if (okUrl.success) {
      expect(okUrl.data.distribution.publicSiteBaseUrl).toBe("https://pescaoferta.example.com");
    }
  });

  it("faz fallback defensivo para estados antigos sem workspaceSettings", () => {
    const normalized = normalizeWorkspaceSettings(undefined);
    expect(normalized).toEqual(createDefaultWorkspaceSettings());
  });

  it("valida referências de evidência no registro de fontes", () => {
    const settings = createDefaultWorkspaceSettings();
    const review = createDefaultSourceCapabilityReview("resolveProduct");
    const approvedProof = {
      status: "confirmed" as const,
      evidenceReference: "https://help.awin.com/docs/source-access",
    };
    const validReview = {
      ...review,
      connection: "ok" as const,
      proofs: { ...review.proofs, channelEligibility: approvedProof },
    };
    const validSettings = {
      ...settings,
      sourceRegistry: {
        sources: settings.sourceRegistry.sources.map((source, index) =>
          index === 0 ? { ...source, capabilities: [validReview] } : source,
        ),
      },
    };

    expect(adminWorkspaceSettingsSchema.safeParse(validSettings).success).toBe(true);
    expect(
      adminWorkspaceSettingsSchema.safeParse({
        ...validSettings,
        sourceRegistry: {
          sources: validSettings.sourceRegistry.sources.map((source, index) =>
            index === 0
              ? {
                  ...source,
                  capabilities: [
                    {
                      ...validReview,
                      proofs: {
                        ...validReview.proofs,
                        channelEligibility: { status: "confirmed", evidenceReference: "" },
                      },
                    },
                  ],
                }
              : source,
          ),
        },
      }).success,
    ).toBe(false);
  });

  it("aplica configurações de distribuição no gerador determinístico", () => {
    const payload = createEmptyOfferDraftPayload({
      name: "Monitor Ultrawide 29",
      slug: "monitor-ultrawide-29",
      description: "Tela IPS 75Hz com ajuste de inclinação.",
      originalPrice: 1299.9,
      currentPrice: 899.9,
      destinationUrl: "https://www.amazon.com.br/dp/B000000099",
      expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
    });

    const pack = generateDistributionPack({
      payload,
      storeName: "Amazon Brasil",
      categoryLabel: "Informática",
      status: "published",
      verifiedAt: new Date().toISOString(),
      settings: {
        publicSiteBaseUrl: "https://app.pescaoferta.example",
        seoBrandSuffix: "Tô Liso",
        defaultHashtags: ["#OfertaDoDia", "#TechBR"],
        whatsappFooterNote: "_Verifique o valor final no checkout._",
        instagramCtaLine: "Link direto: {link}",
      },
    });

    expect(pack.whatsapp).toContain("https://app.pescaoferta.example/ofertas/monitor-ultrawide-29");
    expect(pack.whatsapp).toContain("_Verifique o valor final no checkout._");
    expect(pack.instagram).toContain(
      "Link direto: https://app.pescaoferta.example/ofertas/monitor-ultrawide-29",
    );
    expect(pack.instagram).toContain("#OfertaDoDia #TechBR");
    expect(pack.seo.title).toContain("| Tô Liso");
  });

  it("gera exportação sanitizada sem vazar permissionReference ou segredos", () => {
    const initial = createInitialLocalState();
    const exported = buildSanitizedConfigExport({
      mode: "local-sandbox",
      workspaceSettings: createDefaultWorkspaceSettings(),
      operatingCosts: { hourlyRateBrl: 50, infrastructureDailyBrl: 10, usdToBrl: 5.5 },
      stores: [
        { ...initial.stores[0], permissionReference: "https://interno.privado/doc-secreto" },
      ],
      categories: initial.categories,
      aiProviderLabel: "Nenhum",
      aiEnabled: false,
      aiTier: null,
    });

    const serialized = JSON.stringify(exported);
    expect(serialized).not.toContain("doc-secreto");
    expect(exported.stores[0].hasPermissionReference).toBe(true);
  });
});

describe("Persistência e integração de configurações no servidor", () => {
  let tempDir: string;

  beforeEach(() => {
    process.env.ADMIN_LOCAL_SANDBOX = "true";
    tempDir = mkdtempSync(join(tmpdir(), "pescaoferta-settings-test-"));
    setLocalStatePathForTests(join(tempDir, "operations.json"));
  });

  afterEach(() => {
    setLocalStatePathForTests(null);
    rmSync(tempDir, { recursive: true, force: true });
  });

  it("persiste workspaceSettings, registra auditoria e pré-preenche novos rascunhos manuais", async () => {
    const defaults = createDefaultWorkspaceSettings();
    const nextSettings = {
      ...defaults,
      editorial: {
        ...defaults.editorial,
        defaultReviewWindowDays: 5,
        defaultOfferExpiryDays: 10,
        defaultProductType: "digital" as const,
        defaultStoreId: "str_udemy",
        defaultCategoryId: "informatica",
      },
      capture: {
        preferAiOnCapture: false,
        defaultQueueFilter: "ready" as const,
      },
      distribution: {
        ...defaults.distribution,
        seoBrandSuffix: "Tô Liso",
      },
    };

    const saved = await saveWorkspaceSettingsOp(nextSettings);
    expect(saved.kind).toBe("ok");

    const state = await readOperationsState();
    expect(state.events[0]?.entityType).toBe("settings");
    expect(state.events[0]?.action).toBe("workspace_settings_updated");

    const snapshot = await getWorkspaceSnapshotOp();
    expect(snapshot.kind).toBe("ok");
    if (snapshot.kind === "ok") {
      expect(snapshot.data.workspaceSettings.editorial.defaultOfferExpiryDays).toBe(10);
      expect(snapshot.data.workspaceSettings.capture.defaultQueueFilter).toBe("ready");
      expect(snapshot.data.workspaceSettings.distribution.seoBrandSuffix).toBe("Tô Liso");
      expect(snapshot.data.mediaSummary).toEqual({ totalCount: 0, totalBytes: 0 });
    }

    // Novo rascunho manual herda defaults configurados + afiliação da loja ativa
    const draftRes = await createManualDraftOp({
      initialPayload: { name: "Rascunho para verificar configurações" },
    });
    expect(draftRes.kind).toBe("ok");
    if (draftRes.kind === "ok") {
      expect(draftRes.data.payload.productType).toBe("digital");
      expect(draftRes.data.payload.storeId).toBe("str_udemy");
      expect(draftRes.data.payload.categoryId).toBe("informatica");
      expect(draftRes.data.payload.affiliateProgram).toBe("Afiliação cursos");
    }
  });

  it("rejeita loja ou categoria padrão inexistente", async () => {
    const defaults = createDefaultWorkspaceSettings();
    const res = await saveWorkspaceSettingsOp({
      ...defaults,
      editorial: {
        ...defaults.editorial,
        defaultStoreId: "str_inexistente",
      },
    });
    expect(res.kind).toBe("validation");
  });
});
