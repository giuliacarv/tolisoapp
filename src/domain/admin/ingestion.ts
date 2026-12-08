/**
 * Contratos puros para registrar evidências de acesso a fontes.
 * Não executa conexões, imports ou qualquer operação externa.
 */

export const SOURCE_CAPABILITIES = [
  "resolveProduct",
  "searchProducts",
  "readFeed",
  "listChanges",
] as const;

export type SourceCapability = (typeof SOURCE_CAPABILITIES)[number];

export const SOURCE_CAPABILITY_PROOF_FIELDS = [
  "channelEligibility",
  "accessApproval",
  "sampleAccess",
  "affiliateLink",
  "titleRights",
  "priceRights",
  "imageRights",
  "retentionPolicy",
  "rateLimits",
  "documentedCost",
] as const;

export type SourceCapabilityProofField = (typeof SOURCE_CAPABILITY_PROOF_FIELDS)[number];
export type SourceCapabilityProofStatus = "unknown" | "confirmed" | "rejected";

export type SourceCapabilityProof =
  | { readonly status: "unknown" }
  | {
      readonly status: "confirmed" | "rejected";
      readonly evidenceReference: string;
    };

export type SourceCapabilityProofs = Readonly<
  Record<SourceCapabilityProofField, SourceCapabilityProof>
>;

export const SOURCE_CONNECTION_STATUSES = [
  "ok",
  "unauthorized",
  "forbidden",
  "rate_limited",
  "not_found",
  "unavailable",
  "unsupported",
] as const;

export type SourceConnectionStatus = (typeof SOURCE_CONNECTION_STATUSES)[number];

export function assessSourceCapability(input: {
  readonly capability: SourceCapability;
  readonly connection: SourceConnectionStatus;
  readonly proofs: SourceCapabilityProofs;
}): { readonly status: "approved" | "rejected" | "incomplete" } {
  if (input.connection === "unsupported") return { status: "rejected" };
  if (input.connection !== "ok") return { status: "incomplete" };

  const proofs = Object.values(input.proofs);
  if (proofs.some((proof) => proof.status === "rejected")) return { status: "rejected" };
  if (proofs.some((proof) => proof.status !== "confirmed")) return { status: "incomplete" };

  return { status: "approved" };
}
