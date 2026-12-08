import { z } from "zod";

import { isSafeHttpsUrl } from "@/domain/catalog-links";
import {
  SOURCE_CAPABILITIES,
  SOURCE_CAPABILITY_PROOF_FIELDS,
  SOURCE_CONNECTION_STATUSES,
  assessSourceCapability,
  type SourceCapability,
  type SourceCapabilityProof,
  type SourceCapabilityProofField,
  type SourceCapabilityProofs,
  type SourceCapabilityProofStatus,
  type SourceConnectionStatus,
} from "./ingestion";

export const ADMIN_SOURCE_IDS = ["awin", "mercado_livre"] as const;
export type AdminSourceId = (typeof ADMIN_SOURCE_IDS)[number];

export const ADMIN_SOURCE_CANDIDATES: readonly {
  readonly id: AdminSourceId;
  readonly name: string;
  readonly kind: string;
}[] = [
  { id: "awin", name: "Awin", kind: "Rede de afiliados" },
  { id: "mercado_livre", name: "Mercado Livre", kind: "Programa de afiliados" },
];

export type AdminSourceCapabilityReview = {
  readonly capability: SourceCapability;
  readonly connection: SourceConnectionStatus | "not_tested";
  readonly proofs: Readonly<Record<SourceCapabilityProofField, SourceCapabilityProof>>;
};

export type AdminSourceRecord = {
  readonly sourceId: AdminSourceId;
  readonly capabilities: readonly AdminSourceCapabilityReview[];
};

export type AdminSourceRegistrySettings = {
  readonly sources: readonly AdminSourceRecord[];
};

const evidenceReferenceSchema = z
  .string()
  .trim()
  .max(500, "Use no máximo 500 caracteres na referência.")
  .refine(
    (value) => value === "" || isSafeSourceEvidenceReference(value),
    "Use uma referência HTTPS sem credenciais, parâmetros ou fragmentos.",
  );

const sourceProofSchema = z
  .discriminatedUnion("status", [
    z.object({ status: z.literal("unknown") }).strict(),
    z
      .object({
        status: z.enum(["confirmed", "rejected"]),
        evidenceReference: evidenceReferenceSchema,
      })
      .strict(),
  ])
  .refine((proof) => proof.status === "unknown" || proof.evidenceReference.length > 0, {
    message: "Inclua uma referência HTTPS para a decisão registrada.",
    path: ["evidenceReference"],
  });

const sourceCapabilityReviewSchema = z
  .object({
    capability: z.enum(SOURCE_CAPABILITIES),
    connection: z.union([z.literal("not_tested"), z.enum(SOURCE_CONNECTION_STATUSES)]),
    proofs: z
      .object({
        channelEligibility: sourceProofSchema,
        accessApproval: sourceProofSchema,
        sampleAccess: sourceProofSchema,
        affiliateLink: sourceProofSchema,
        titleRights: sourceProofSchema,
        priceRights: sourceProofSchema,
        imageRights: sourceProofSchema,
        retentionPolicy: sourceProofSchema,
        rateLimits: sourceProofSchema,
        documentedCost: sourceProofSchema,
      })
      .strict(),
  })
  .strict();

const sourceRecordSchema = z
  .object({
    sourceId: z.enum(ADMIN_SOURCE_IDS),
    capabilities: z.array(sourceCapabilityReviewSchema).max(SOURCE_CAPABILITIES.length).readonly(),
  })
  .strict()
  .superRefine((record, context) => {
    const seen = new Set<string>();
    record.capabilities.forEach((entry, index) => {
      if (seen.has(entry.capability)) {
        context.addIssue({
          code: "custom",
          path: ["capabilities", index, "capability"],
          message: "Cada capacidade pode ter apenas uma ficha por fonte.",
        });
      }
      seen.add(entry.capability);
    });
  });

export const adminSourceRegistrySettingsSchema = z
  .object({
    sources: z.array(sourceRecordSchema).length(ADMIN_SOURCE_IDS.length).readonly(),
  })
  .strict()
  .superRefine((registry, context) => {
    const ids = registry.sources.map((source) => source.sourceId);
    if (new Set(ids).size !== ADMIN_SOURCE_IDS.length) {
      context.addIssue({
        code: "custom",
        path: ["sources"],
        message: "O registro precisa conter exatamente as fontes previstas.",
      });
      return;
    }
    for (const id of ADMIN_SOURCE_IDS) {
      if (!ids.includes(id)) {
        context.addIssue({
          code: "custom",
          path: ["sources"],
          message: "O registro precisa conter exatamente as fontes previstas.",
        });
      }
    }
  });

export function isSafeSourceEvidenceReference(value: string): boolean {
  if (!isSafeHttpsUrl(value)) return false;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return (
      !url.search &&
      !url.hash &&
      host !== "localhost" &&
      !host.endsWith(".localhost") &&
      !host.endsWith(".local")
    );
  } catch {
    return false;
  }
}

function createUnknownProofs(): Record<SourceCapabilityProofField, SourceCapabilityProof> {
  return Object.fromEntries(
    SOURCE_CAPABILITY_PROOF_FIELDS.map((field) => [field, { status: "unknown" }]),
  ) as Record<SourceCapabilityProofField, SourceCapabilityProof>;
}

export function createDefaultSourceCapabilityReview(
  capability: SourceCapability,
): AdminSourceCapabilityReview {
  return {
    capability,
    connection: "not_tested",
    proofs: createUnknownProofs(),
  };
}

export function createDefaultSourceRegistrySettings(): AdminSourceRegistrySettings {
  return {
    sources: ADMIN_SOURCE_CANDIDATES.map((source) => ({
      sourceId: source.id,
      capabilities: [],
    })),
  };
}

export function normalizeSourceRegistrySettings(raw: unknown): AdminSourceRegistrySettings {
  const parsed = adminSourceRegistrySettingsSchema.safeParse(raw);
  return parsed.success ? parsed.data : createDefaultSourceRegistrySettings();
}

export function evaluateSourceCapabilityReview(
  review: AdminSourceCapabilityReview,
): "approved" | "rejected" | "incomplete" {
  if (review.connection === "not_tested") return "incomplete";
  return assessSourceCapability({
    capability: review.capability,
    connection: review.connection,
    proofs: review.proofs as SourceCapabilityProofs,
  }).status;
}

export function isSourceCapabilityProofStatus(value: string): value is SourceCapabilityProofStatus {
  return value === "unknown" || value === "confirmed" || value === "rejected";
}
