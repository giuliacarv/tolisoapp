/**
 * CONFIGURAÇÕES OPERACIONAIS DO PAINEL ADMINISTRATIVO (DOMÍNIO PURO)
 * ---------------------------------------------------------------------------
 * Schema Zod, defaults canônicos, normalização defensiva e exportação segura
 * (sem segredos ou PII) das configurações da Central de Operações.
 */

import { z } from "zod";

import { isSafeHttpsUrl } from "@/domain/catalog-links";
import { SOURCE_CAPABILITY_PROOF_FIELDS } from "./ingestion";
import {
  adminSourceRegistrySettingsSchema,
  createDefaultSourceRegistrySettings,
} from "./source-registry";
import type {
  AdminCategoryRecord,
  AdminOperatorContext,
  AdminStoreRecord,
  AdminWorkspaceSettings,
  OperatingCostSettings,
} from "./types";

export const DEFAULT_WHATSAPP_FOOTER_NOTE =
  "_Preço e disponibilidade sujeitos à alteração na loja._";

export const DEFAULT_INSTAGRAM_CTA_LINE =
  "Confira todos os detalhes e condições pelo link da bio ou em {link}";

export const DEFAULT_DISTRIBUTION_HASHTAGS: readonly string[] = [
  "#ToLisoApp",
  "#EconomizAI",
  "#OfertasVerificadas",
];

export const DEFAULT_SEO_BRAND_SUFFIX = "EconomizAI";

export function createDefaultWorkspaceSettings(): AdminWorkspaceSettings {
  return {
    editorial: {
      defaultReviewWindowDays: 7,
      defaultOfferExpiryDays: 3,
      defaultProductType: "physical",
      defaultCategoryId: "",
      defaultStoreId: "",
      autoNormalizeSlugs: true,
    },
    capture: {
      preferAiOnCapture: true,
      defaultQueueFilter: "pending",
    },
    distribution: {
      publicSiteBaseUrl: "",
      seoBrandSuffix: DEFAULT_SEO_BRAND_SUFFIX,
      defaultHashtags: [...DEFAULT_DISTRIBUTION_HASHTAGS],
      whatsappFooterNote: DEFAULT_WHATSAPP_FOOTER_NOTE,
      instagramCtaLine: DEFAULT_INSTAGRAM_CTA_LINE,
    },
    vitrine: { tickerMode: "recent", tickerText: "" },
    sourceRegistry: createDefaultSourceRegistrySettings(),
  };
}

export function normalizeHashtag(raw: string): string | null {
  const cleaned = raw
    .trim()
    .replace(/^#+/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_]/g, "");
  if (!cleaned) return null;
  return `#${cleaned.slice(0, 32)}`;
}

export function parseHashtagsInput(text: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of text.split(/[\s,;]+/)) {
    const tag = normalizeHashtag(part);
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(tag);
    if (result.length >= 8) break;
  }
  return result;
}

export const adminWorkspaceSettingsSchema = z.object({
  editorial: z.object({
    defaultReviewWindowDays: z
      .number()
      .int("Informe um número inteiro de dias.")
      .min(1, "A janela de revisão mínima é de 1 dia.")
      .max(7, "O teto estrutural de revisão é de 7 dias."),
    defaultOfferExpiryDays: z
      .number()
      .int("Informe um número inteiro de dias.")
      .min(1, "A validade padrão mínima é de 1 dia.")
      .max(30, "A validade padrão máxima sugerida é de 30 dias."),
    defaultProductType: z.enum(["physical", "digital", "subscription", "free"]),
    defaultCategoryId: z.string().trim().max(80),
    defaultStoreId: z.string().trim().max(80),
    autoNormalizeSlugs: z.boolean(),
  }),
  capture: z.object({
    preferAiOnCapture: z.boolean(),
    defaultQueueFilter: z.enum(["pending", "ready", "attention", "duplicate", "promoted", "all"]),
  }),
  distribution: z.object({
    publicSiteBaseUrl: z
      .string()
      .trim()
      .max(300)
      .refine(
        (value) => value === "" || isSafeHttpsUrl(value),
        "A URL base da vitrine precisa ser um endereço HTTPS válido ou ficar vazia.",
      )
      .transform((value) => value.replace(/\/+$/, "")),
    seoBrandSuffix: z
      .string()
      .trim()
      .min(1, "Informe o sufixo de marca para títulos SEO.")
      .max(40, "Use no máximo 40 caracteres no sufixo SEO."),
    defaultHashtags: z
      .array(z.string().trim().min(1).max(40))
      .max(8, "Use no máximo 8 hashtags padrão.")
      .transform((tags) => {
        const seen = new Set<string>();
        const normalized: string[] = [];
        for (const item of tags) {
          const tag = normalizeHashtag(item);
          if (!tag) continue;
          const lower = tag.toLowerCase();
          if (seen.has(lower)) continue;
          seen.add(lower);
          normalized.push(tag);
        }
        return normalized;
      }),
    whatsappFooterNote: z.string().trim().max(240),
    instagramCtaLine: z.string().trim().max(240),
  }),
  vitrine: z
    .object({
      tickerMode: z.enum(["recent", "custom"]),
      tickerText: z.string().trim().max(160, "Use no máximo 160 caracteres na faixa."),
    })
    .refine(
      (value) => value.tickerMode === "recent" || value.tickerText.length > 0,
      "Escreva a frase da faixa ou volte para os produtos recentes.",
    ),
  sourceRegistry: adminSourceRegistrySettingsSchema,
});

/**
 * Garante compatibilidade retroativa com estados antigos sem `workspaceSettings`
 * ou com campos parciais.
 */
export function normalizeWorkspaceSettings(
  raw?: Partial<AdminWorkspaceSettings> | null,
): AdminWorkspaceSettings {
  const defaults = createDefaultWorkspaceSettings();
  if (!raw || typeof raw !== "object") return defaults;
  let sourceRegistry = defaults.sourceRegistry;
  if (raw.sourceRegistry !== undefined) {
    const sourceRegistryResult = adminSourceRegistrySettingsSchema.safeParse(raw.sourceRegistry);
    if (!sourceRegistryResult.success) {
      throw new Error(
        "O registro de fontes está inválido. Os dados foram preservados e nenhuma configuração foi substituída.",
      );
    }
    sourceRegistry = sourceRegistryResult.data;
  }

  const merged = {
    editorial: {
      ...defaults.editorial,
      ...(raw.editorial ?? {}),
    },
    capture: {
      ...defaults.capture,
      ...(raw.capture ?? {}),
    },
    distribution: {
      ...defaults.distribution,
      ...(raw.distribution ?? {}),
      defaultHashtags: Array.isArray(raw.distribution?.defaultHashtags)
        ? raw.distribution.defaultHashtags
        : defaults.distribution.defaultHashtags,
    },
    vitrine: {
      ...defaults.vitrine,
      ...(raw.vitrine ?? {}),
    },
    sourceRegistry,
  };

  const parsed = adminWorkspaceSettingsSchema.safeParse(merged);
  return parsed.success ? parsed.data : defaults;
}

/**
 * Monta um snapshot exportável de configuração do painel — 100% sanitizado,
 * sem tokens, chaves de API, e-mails ou dados de consumidores.
 */
export function buildSanitizedConfigExport(input: {
  readonly exportedAt?: string;
  readonly mode: AdminOperatorContext["mode"];
  readonly workspaceSettings: AdminWorkspaceSettings;
  readonly operatingCosts: OperatingCostSettings;
  readonly stores: readonly AdminStoreRecord[];
  readonly categories: readonly AdminCategoryRecord[];
  readonly aiProviderLabel: string;
  readonly aiEnabled: boolean;
  readonly aiTier: AdminOperatorContext["aiTier"];
}) {
  return {
    schemaVersion: 1,
    exportedAt: input.exportedAt ?? new Date().toISOString(),
    environmentMode: input.mode,
    note: "Exportação administrativa sanitizada (sem segredos, chaves de API ou dados de consumidores).",
    workspaceSettings: {
      ...input.workspaceSettings,
      sourceRegistry: {
        sources: input.workspaceSettings.sourceRegistry.sources.map((source) => ({
          sourceId: source.sourceId,
          capabilities: source.capabilities.map((capability) => ({
            capability: capability.capability,
            connection: capability.connection,
            proofs: Object.fromEntries(
              SOURCE_CAPABILITY_PROOF_FIELDS.map((field) => [
                field,
                {
                  status: capability.proofs[field].status,
                  evidenceReferenceRecorded: "evidenceReference" in capability.proofs[field],
                },
              ]),
            ),
          })),
        })),
      },
    },
    operatingCosts: input.operatingCosts,
    aiRuntime: {
      enabled: input.aiEnabled,
      providerLabel: input.aiProviderLabel,
      tier: input.aiTier,
    },
    stores: input.stores.map((store) => ({
      id: store.id,
      slug: store.slug,
      name: store.name,
      domains: [...store.domains],
      affiliateDomains: [...(store.affiliateDomains ?? [])],
      externalUrl: store.externalUrl,
      active: store.active,
      extractionAllowed: store.extractionAllowed,
      defaultAffiliateProgram: store.defaultAffiliateProgram,
      defaultShippingPreset: store.defaultShippingPreset,
      defaultReviewWindowDays: store.defaultReviewWindowDays,
      hasPermissionReference: Boolean(store.permissionReference?.trim()),
    })),
    categories: input.categories.map((category) => ({
      id: category.id,
      slug: category.slug,
      label: category.label,
      description: category.description,
      iconName: category.iconName,
      active: category.active,
    })),
  };
}
