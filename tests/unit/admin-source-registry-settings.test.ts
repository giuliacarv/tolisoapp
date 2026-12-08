import { describe, expect, it } from "vitest";

import {
  SOURCE_CAPABILITIES,
  SOURCE_CAPABILITY_PROOF_FIELDS,
  type SourceCapabilityProofField,
  type SourceCapabilityProofs,
} from "@/domain/admin/ingestion";
import {
  buildSanitizedConfigExport,
  createDefaultWorkspaceSettings,
} from "@/domain/admin/settings";
import {
  ADMIN_SOURCE_CANDIDATES,
  adminSourceRegistrySettingsSchema,
  createDefaultSourceCapabilityReview,
  createDefaultSourceRegistrySettings,
  evaluateSourceCapabilityReview,
  isSafeSourceEvidenceReference,
  normalizeSourceRegistrySettings,
} from "@/domain/admin/source-registry";

function confirmedProofs(): SourceCapabilityProofs {
  return Object.fromEntries(
    SOURCE_CAPABILITY_PROOF_FIELDS.map((field: SourceCapabilityProofField) => [
      field,
      { status: "confirmed", evidenceReference: "https://docs.awin.com/publisher/terms" },
    ]),
  ) as SourceCapabilityProofs;
}

describe("registro administrativo de evidências de fontes", () => {
  it("começa com candidatas identificadas e nenhuma capacidade comprovada", () => {
    const defaults = createDefaultSourceRegistrySettings();

    expect(defaults.sources.map((source) => source.sourceId)).toEqual(
      ADMIN_SOURCE_CANDIDATES.map((source) => source.id),
    );
    expect(defaults.sources.every((source) => source.capabilities.length === 0)).toBe(true);
    expect(normalizeSourceRegistrySettings(undefined)).toEqual(defaults);
  });

  it("não considera uma capacidade aprovada antes de testar a conexão", () => {
    const untested = createDefaultSourceCapabilityReview(SOURCE_CAPABILITIES[0]);
    const withCompleteDocumentaryProof = {
      ...untested,
      proofs: confirmedProofs(),
    };

    expect(evaluateSourceCapabilityReview(withCompleteDocumentaryProof)).toBe("incomplete");
    expect(
      evaluateSourceCapabilityReview({
        ...withCompleteDocumentaryProof,
        connection: "ok",
      }),
    ).toBe("approved");
  });

  it("exige referência HTTPS segura para evidência confirmada ou rejeitada", () => {
    const defaults = createDefaultSourceRegistrySettings();
    const review = createDefaultSourceCapabilityReview(SOURCE_CAPABILITIES[0]);
    const withReview = {
      ...defaults,
      sources: defaults.sources.map((source) =>
        source.sourceId === "awin" ? { ...source, capabilities: [review] } : source,
      ),
    };
    expect(adminSourceRegistrySettingsSchema.safeParse(withReview).success).toBe(true);

    const missingReference = {
      ...withReview,
      sources: withReview.sources.map((source) =>
        source.sourceId === "awin"
          ? {
              ...source,
              capabilities: [
                {
                  ...review,
                  proofs: {
                    ...review.proofs,
                    accessApproval: { status: "confirmed", evidenceReference: "" },
                  },
                },
              ],
            }
          : source,
      ),
    };
    expect(adminSourceRegistrySettingsSchema.safeParse(missingReference).success).toBe(false);
  });

  it.each([
    "http://docs.awin.com/publisher/terms",
    "https://docs.awin.com/publisher/terms?token=secret",
    "https://docs.awin.com/publisher/terms#private",
    "https://user:pass@docs.awin.com/publisher/terms",
    "https://service.localhost/publisher/terms",
  ])("rejeita referência que pode conter credenciais ou apontar para origem local: %s", (url) => {
    expect(isSafeSourceEvidenceReference(url)).toBe(false);
  });

  it("rejeita capacidades repetidas na mesma fonte", () => {
    const defaults = createDefaultSourceRegistrySettings();
    const review = createDefaultSourceCapabilityReview(SOURCE_CAPABILITIES[0]);
    const duplicate = {
      ...defaults,
      sources: defaults.sources.map((source) =>
        source.sourceId === "awin" ? { ...source, capabilities: [review, review] } : source,
      ),
    };

    expect(adminSourceRegistrySettingsSchema.safeParse(duplicate).success).toBe(false);
  });

  it("omite as URLs das evidências na exportação sanitizada", () => {
    const defaults = createDefaultWorkspaceSettings();
    const review = createDefaultSourceCapabilityReview(SOURCE_CAPABILITIES[0]);
    const reference = "https://docs.awin.com/publisher/private-review-48291";
    const registry = {
      ...defaults.sourceRegistry,
      sources: defaults.sourceRegistry.sources.map((source) =>
        source.sourceId === "awin"
          ? {
              ...source,
              capabilities: [
                {
                  ...review,
                  proofs: {
                    ...review.proofs,
                    accessApproval: { status: "confirmed" as const, evidenceReference: reference },
                  },
                },
              ],
            }
          : source,
      ),
    };
    const exported = buildSanitizedConfigExport({
      mode: "local-sandbox",
      workspaceSettings: { ...defaults, sourceRegistry: registry },
      operatingCosts: {
        hourlyRateBrl: null,
        infrastructureDailyBrl: null,
        usdToBrl: null,
      },
      stores: [],
      categories: [],
      aiProviderLabel: "Nenhum",
      aiEnabled: false,
      aiTier: null,
    });
    const serialized = JSON.stringify(exported);

    expect(serialized).not.toContain(reference);
    expect(serialized).toContain('"evidenceReferenceRecorded":true');
  });
});
