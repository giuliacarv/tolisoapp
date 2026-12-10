import { stableStringify } from "@/domain/serialization";
/**
 * REPOSITÓRIO PERSISTENTE DA CENTRAL DE OPERAÇÕES (SERVER-ONLY)
 * ---------------------------------------------------------------------------
 * - Em modo `local-sandbox` (quando Supabase não está configurado): persiste
 *   em `.local-admin-data/operations.json` com bloqueio otimista de versão,
 *   idempotência por `requestId` e trilha de auditoria append-only.
 * - Em modo `supabase`: lê e grava exclusivamente via sessão autenticada e
 *   RPCs transacionais endurecidas de `db/admin-operations.sql`.
 */

import { accountConfiguration } from "./account.server";
import { commitRemoteOperationsState, loadRemoteOperationsState } from "./admin-repository.server";
import { assertLocalAdminSandbox } from "./admin-environment.server";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

import {
  buildSlugFromTitle,
  createEmptyOfferDraftPayload,
  diagnosePublicVisibility,
  evaluateOfferReadiness,
  hasCommercialChanges,
  offerDraftPayloadSchema,
} from "@/domain/admin/offer-validation";
import { normalizeWorkspaceSettings } from "@/domain/admin/settings";
import type {
  AiProviderHealthRecord,
  AiProviderId,
} from "@/services/extraction/ai-enrichment.server";
import type { PersistedAiConfig } from "@/services/extraction/ai-secrets.server";
import type { AdminBlogPostRecord } from "@/domain/blog";
import type {
  AdminCategoryRecord,
  AdminCouponRecord,
  AdminOperatorContext,
  AdminStoreRecord,
  CanonicalProductRecord,
  CaptureItemRecord,
  CatalogEventRecord,
  CatalogMediaRecord,
  FieldConflict,
  FieldProvenanceEntry,
  OfferDraftPayload,
  OfferDraftRecord,
  OperationalMetrics,
  PublishedOfferRecord,
  ReviewEvidenceRecord,
} from "@/domain/admin/types";

export interface LocalOperationsState {
  affiliateRuntime?: import("./affiliate-runtime.server").AffiliateRuntime;
  schemaVersion: number;
  operatingCosts?: import("@/domain/admin/types").OperatingCostSettings;
  workspaceSettings?: import("@/domain/admin/types").AdminWorkspaceSettings;
  rateLimits?: Record<string, { count: number; expiresAt: string }>;
  stores: AdminStoreRecord[];
  categories: AdminCategoryRecord[];
  canonicalProducts: CanonicalProductRecord[];
  captures: CaptureItemRecord[];
  drafts: OfferDraftRecord[];
  publishedOffers: PublishedOfferRecord[];
  coupons: AdminCouponRecord[];
  couponDrafts?: AdminCouponRecord[];
  blogPosts?: AdminBlogPostRecord[];
  media: CatalogMediaRecord[];
  events: CatalogEventRecord[];
  idempotency: Record<
    string,
    { payloadHash: string; response: Record<string, unknown>; createdAt: string }
  >;
  aiUsageByDay: Record<string, { calls: number; estimatedCostUsd: number }>;
  aiHealthChecks?: Partial<Record<AiProviderId, AiProviderHealthRecord>>;
  aiConfig?: PersistedAiConfig;
}

const DEFAULT_STORES: AdminStoreRecord[] = [
  {
    id: "str_amazon",
    slug: "amazon-brasil",
    name: "Amazon Brasil",
    domains: ["amazon.com.br", "amzn.to"],
    logoUrl: "/favicon.png",
    externalUrl: "https://www.amazon.com.br",
    active: true,
    extractionAllowed: false,
    defaultAffiliateProgram: "Amazon Associados",
    defaultShippingPreset: "Frete grátis com Prime (confirmar na página)",
    defaultReviewWindowDays: 7,
  },
  {
    id: "str_mercado_livre",
    slug: "mercado-livre",
    name: "Mercado Livre",
    domains: ["mercadolivre.com.br", "produto.mercadolivre.com.br", "mercadolivre.com"],
    logoUrl: "/favicon.png",
    externalUrl: "https://www.mercadolivre.com.br",
    active: true,
    extractionAllowed: false,
    defaultAffiliateProgram: "Mercado Livre Afiliados",
    defaultShippingPreset: "Envio Full / verificar CEP",
    defaultReviewWindowDays: 7,
  },
  {
    id: "str_kabum",
    slug: "kabum",
    name: "KaBuM!",
    domains: ["kabum.com.br"],
    logoUrl: "/favicon.png",
    externalUrl: "https://www.kabum.com.br",
    active: true,
    extractionAllowed: false,
    defaultAffiliateProgram: "Awin (programa 17729)",
    defaultShippingPreset: "Calcular no carrinho",
    defaultReviewWindowDays: 5,
  },
  {
    id: "str_magalu",
    slug: "magazine-luiza",
    name: "Magazine Luiza",
    domains: ["magazineluiza.com.br", "magalu.com.br"],
    logoUrl: "/favicon.png",
    externalUrl: "https://www.magazineluiza.com.br",
    active: true,
    extractionAllowed: false,
    defaultAffiliateProgram: "Parceiro Magalu",
    defaultShippingPreset: "Retira loja ou entrega padrão",
    defaultReviewWindowDays: 7,
  },
  {
    id: "str_steam",
    slug: "steam",
    name: "Steam",
    domains: ["store.steampowered.com"],
    logoUrl: "/favicon.png",
    externalUrl: "https://store.steampowered.com",
    active: true,
    extractionAllowed: false,
    defaultAffiliateProgram: "Sem afiliação",
    defaultShippingPreset: "Entrega digital imediata",
    defaultReviewWindowDays: 7,
  },
  {
    id: "str_udemy",
    slug: "udemy",
    name: "Udemy",
    domains: ["udemy.com"],
    logoUrl: "/favicon.png",
    externalUrl: "https://www.udemy.com",
    active: true,
    extractionAllowed: false,
    defaultAffiliateProgram: "Afiliação cursos",
    defaultShippingPreset: "Acesso online imediato",
    defaultReviewWindowDays: 5,
  },
  {
    id: "str_hotmart",
    slug: "hotmart",
    name: "Hotmart",
    domains: ["hotmart.com", "pay.hotmart.com"],
    logoUrl: "/favicon.png",
    externalUrl: "https://hotmart.com",
    active: true,
    extractionAllowed: false,
    defaultAffiliateProgram: "Hotmart Afiliados",
    defaultShippingPreset: "Produto digital",
    defaultReviewWindowDays: 7,
  },
];

const DEFAULT_CATEGORIES: AdminCategoryRecord[] = [
  {
    id: "eletronicos",
    slug: "eletronicos",
    label: "Eletrônicos",
    description: "Áudio, smartphones, TVs e gadgets.",
    iconName: "smartphone",
    active: true,
  },
  {
    id: "informatica",
    slug: "informatica",
    label: "Informática & Digital",
    description: "Notebooks, periféricos, softwares, cursos e ferramentas de IA.",
    iconName: "laptop",
    active: true,
  },
  {
    id: "casa",
    slug: "casa",
    label: "Casa e Cozinha",
    description: "Eletroportáteis, cafeteiras, iluminação e utilidades.",
    iconName: "home",
    active: true,
  },
  {
    id: "beleza",
    slug: "beleza",
    label: "Beleza e Cuidados",
    description: "Skincare, perfumaria e cuidados pessoais.",
    iconName: "sparkles",
    active: true,
  },
  {
    id: "moda",
    slug: "moda",
    label: "Moda",
    description: "Vestuário, calçados e mochilas.",
    iconName: "shirt",
    active: true,
  },
  {
    id: "acessorios",
    slug: "acessorios",
    label: "Acessórios",
    description: "Relógios, carteiras e acessórios do dia a dia.",
    iconName: "watch",
    active: true,
  },
];

export function createInitialLocalState(): LocalOperationsState {
  return {
    schemaVersion: 1,
    stores: DEFAULT_STORES.map((s) => ({ ...s, domains: [...s.domains] })),
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    canonicalProducts: [],
    captures: [],
    drafts: [],
    publishedOffers: [],
    coupons: [],
    blogPosts: [],
    media: [],
    events: [],
    idempotency: {},
    aiUsageByDay: {},
  };
}

let customStatePathOverride: string | null = null;

export function setLocalStatePathForTests(filePath: string | null) {
  if (process.env.NODE_ENV !== "test")
    throw new Error("Override de persistência permitido somente em testes.");
  customStatePathOverride = filePath;
}

function getLocalStatePath(): string {
  if (customStatePathOverride) return customStatePathOverride;
  const adminStatePath = (
    process.env.PESCAOFERTA_ADMIN_STATE_PATH ?? process.env.TOLISO_ADMIN_STATE_PATH
  )?.trim();
  if (adminStatePath) {
    return resolve(adminStatePath);
  }
  return resolve(process.cwd(), ".local-admin-data", "operations.json");
}

export function getLocalAdminRuntimePath(): string | null {
  return !customStatePathOverride && accountConfiguration().kind !== "missing"
    ? null
    : getLocalStatePath();
}

export function getLocalAiSecretsKeyPath(): string | null {
  if (!customStatePathOverride && accountConfiguration().kind !== "missing") {
    return null;
  }
  return join(dirname(getLocalStatePath()), ".ai-secrets.key");
}

/**
 * Leitura pública somente-leitura dos posts do sandbox local quando
 * `ADMIN_LOCAL_SANDBOX=true` em desenvolvimento/teste sem Supabase configurado.
 */
export async function readLocalSandboxBlogPosts(): Promise<readonly AdminBlogPostRecord[]> {
  if (!customStatePathOverride && accountConfiguration().kind !== "missing") {
    return [];
  }
  if (!customStatePathOverride) {
    try {
      assertLocalAdminSandbox();
    } catch {
      return [];
    }
  }
  try {
    const content = await readFile(getLocalStatePath(), "utf8");
    const parsed = JSON.parse(content) as Partial<LocalOperationsState>;
    return Array.isArray(parsed.blogPosts) ? parsed.blogPosts : [];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

let writeQueue: Promise<unknown> = Promise.resolve();

export async function readOperationsState(): Promise<LocalOperationsState> {
  if (!customStatePathOverride && accountConfiguration().kind !== "missing") {
    return (await loadRemoteOperationsState(createInitialLocalState())).state;
  }
  if (!customStatePathOverride) assertLocalAdminSandbox();
  const filePath = getLocalStatePath();
  try {
    const content = await readFile(filePath, "utf8");
    const parsed = JSON.parse(content) as Partial<LocalOperationsState>;
    for (const key of [
      "stores",
      "categories",
      "canonicalProducts",
      "captures",
      "drafts",
      "publishedOffers",
      "coupons",
      "couponDrafts",
      "blogPosts",
      "media",
      "events",
    ] as const) {
      const rows = parsed[key];
      if (
        rows !== undefined &&
        (!Array.isArray(rows) ||
          rows.some((row) => !row || typeof row !== "object" || typeof row.id !== "string"))
      )
        throw new Error("Estrutura editorial inválida.");
    }
    for (const draft of parsed.drafts ?? []) {
      offerDraftPayloadSchema.parse(draft.payload);
      if (!Number.isInteger(draft.version) || draft.version < 1)
        throw new Error("Versão de rascunho inválida.");
    }
    const initial = createInitialLocalState();
    return {
      ...initial,
      ...parsed,
      stores: parsed.stores ?? initial.stores,
      categories: parsed.categories ?? initial.categories,
      canonicalProducts: parsed.canonicalProducts ?? [],
      captures: parsed.captures ?? [],
      drafts: parsed.drafts ?? [],
      publishedOffers: parsed.publishedOffers ?? [],
      coupons: parsed.coupons ?? [],
      blogPosts: parsed.blogPosts ?? [],
      media: parsed.media ?? [],
      events: parsed.events ?? [],
      idempotency: parsed.idempotency ?? {},
      aiUsageByDay: parsed.aiUsageByDay ?? {},
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return createInitialLocalState();
    throw new Error(
      "Não foi possível ler os dados administrativos. O arquivo foi preservado; restaure uma cópia válida antes de continuar.",
      { cause: error },
    );
  }
}

export async function mutateOperationsState<T>(
  mutator: (state: LocalOperationsState) => Promise<T> | T,
): Promise<T> {
  const run = async () => {
    if (!customStatePathOverride && accountConfiguration().kind !== "missing") {
      for (let attempt = 0; attempt < 4; attempt++) {
        const snapshot = await loadRemoteOperationsState(createInitialLocalState());
        const result = await mutator(snapshot.state);
        if (await commitRemoteOperationsState(snapshot.revision, snapshot.state)) return result;
      }
      throw new Error(
        "O catálogo mudou em outra sessão. Seus campos foram preservados; tente salvar novamente.",
      );
    }
    const state = await readOperationsState();
    const result = await mutator(state);
    const filePath = getLocalStatePath();
    await mkdir(dirname(filePath), { recursive: true });
    const tempPath = `${filePath}.${randomUUID()}.tmp`;
    await writeFile(tempPath, JSON.stringify(state, null, 2), "utf8");
    await rename(tempPath, filePath);
    return result;
  };
  const next = writeQueue.then(run, run);
  writeQueue = next.catch(() => {});
  return next;
}

export function hashPayload(value: unknown): string {
  return createHash("sha256").update(stableStringify(value)).digest("hex").slice(0, 32);
}

export function reserveOperationalWork(state: LocalOperationsState, actor: string, count: number) {
  const now = Date.now();
  const key = `${actor}:${Math.floor(now / 60_000)}`;
  state.rateLimits ??= {};
  for (const [id, limit] of Object.entries(state.rateLimits))
    if (Date.parse(limit.expiresAt) <= now) delete state.rateLimits[id];
  const current = state.rateLimits[key]?.count ?? 0;
  if (current + count > 30)
    throw new Error(
      "Limite de 30 oportunidades por minuto atingido. Aguarde um minuto; seus rascunhos foram preservados.",
    );
  state.rateLimits[key] = {
    count: current + count,
    expiresAt: new Date(now + 60_000).toISOString(),
  };
}

export function todayKey(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function happenedToday(value: string, dayKey: string): boolean {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && todayKey(date) === dayKey;
}

export function appendAuditEvent(
  state: LocalOperationsState,
  operator: AdminOperatorContext,
  event: Omit<CatalogEventRecord, "id" | "actorId" | "actorName" | "actorRole" | "createdAt">,
) {
  const record: CatalogEventRecord = {
    id: `evt_${randomUUID().slice(0, 12)}`,
    actorId: operator.userId ?? "unknown",
    actorName: operator.displayName || operator.email || "Operador",
    actorRole: operator.role ?? "editor",
    createdAt: new Date().toISOString(),
    ...event,
  };
  state.events.unshift(record);
  return record;
}

export function computeOperationalMetrics(
  state: LocalOperationsState,
  now = new Date(),
): OperationalMetrics {
  const nowMs = now.getTime();
  const in24hMs = nowMs + 24 * 60 * 60 * 1000;
  const todayPrefix = todayKey(now);

  const storesById = new Map(state.stores.map((s) => [s.id, s]));
  const catsById = new Map(state.categories.map((c) => [c.id, c]));

  const pendingCaptures = state.captures.filter((c) =>
    [
      "queued",
      "processing",
      "ready_for_review",
      "partial",
      "duplicate_detected",
      "failed",
    ].includes(c.status),
  );
  const incompleteCaptures = state.captures.filter(
    (c) => c.status === "partial" || c.status === "failed",
  );
  const duplicateCaptures = state.captures.filter((c) => c.status === "duplicate_detected");

  const activeDrafts = state.drafts.filter(
    (d) => d.status !== "archived" && d.status !== "published",
  );
  let awaitingReviewCount = 0;
  for (const draft of activeDrafts) {
    const readiness = evaluateOfferReadiness(draft, {
      stores: state.stores,
      categories: state.categories,
      now,
    });
    if (readiness.readyToReview && !readiness.hasValidReviewForCurrentVersion) {
      awaitingReviewCount += 1;
    } else if (draft.status === "ready_for_review" || draft.status === "reviewed") {
      awaitingReviewCount += 1;
    }
  }

  let publishedVisibleCount = 0;
  let publishedNeedsAttentionCount = 0;
  let expiring24hCount = 0;
  let publishedTodayCount = 0;

  for (const offer of state.publishedOffers) {
    if (happenedToday(offer.publishedAt, todayPrefix)) {
      publishedTodayCount += 1;
    }
    const diag = diagnosePublicVisibility(offer, {
      storeActive: storesById.get(offer.payload.storeId)?.active,
      categoryActive: catsById.get(offer.payload.categoryId)?.active,
      now,
    });
    if (diag.visibleOnSite) {
      publishedVisibleCount += 1;
      const expMs = Date.parse(offer.expiresAt);
      if (Number.isFinite(expMs) && expMs > nowMs && expMs <= in24hMs) {
        expiring24hCount += 1;
      }
    } else if (offer.status === "published") {
      publishedNeedsAttentionCount += 1;
    }
  }

  const processedCaptures = state.captures.filter(
    (c) => c.inputKind !== "manual" && c.status !== "queued" && c.status !== "processing",
  );
  const successfulCaptures = processedCaptures.filter(
    (c) =>
      c.status === "ready_for_review" ||
      c.status === "promoted" ||
      c.status === "duplicate_detected",
  );
  const extractionSuccessRate =
    processedCaptures.length > 0
      ? Math.round((successfulCaptures.length / processedCaptures.length) * 100)
      : null;

  // Percentual médio de campos preenchidos automaticamente nos rascunhos
  const autoFillSamples = state.drafts
    .map((d) => {
      const entries = Object.values(d.fieldProvenance);
      if (entries.length === 0) return null;
      const autoCount = entries.filter((e) => e.source !== "manual").length;
      return Math.round((autoCount / Math.max(entries.length, 6)) * 100);
    })
    .filter((v): v is number => v !== null);
  const autoFillRatePercent =
    autoFillSamples.length > 0
      ? Math.min(
          100,
          Math.round(autoFillSamples.reduce((a, b) => a + b, 0) / autoFillSamples.length),
        )
      : null;

  const duplicatesAvoidedCount = state.events.filter(
    (e) => e.action === "duplicate_reused" || e.action === "duplicate_discarded",
  ).length;

  const todayAi = state.aiUsageByDay[todayPrefix] ?? { calls: 0, estimatedCostUsd: 0 };
  const dailyBudget = Number(process.env.ADMIN_AI_DAILY_BUDGET_USD) || 1.0;
  const maxCalls = Number(process.env.ADMIN_AI_MAX_CALLS_PER_DAY) || 100;

  const observedMs = state.events
    .filter((event) => happenedToday(event.createdAt, todayPrefix))
    .reduce(
      (total, event) =>
        total +
        Number(event.diff?.observedEditingMs ?? 0) +
        Number(event.diff?.observedReviewMs ?? 0),
      0,
    );
  const validOffersToday = state.publishedOffers.filter(
    (offer) =>
      happenedToday(offer.publishedAt, todayPrefix) &&
      diagnosePublicVisibility(offer, {
        storeActive: storesById.get(offer.payload.storeId)?.active,
        categoryActive: catsById.get(offer.payload.categoryId)?.active,
        now,
      }).visibleOnSite,
  ).length;
  const costs = state.operatingCosts;
  const costReady =
    costs &&
    costs.hourlyRateBrl !== null &&
    costs.infrastructureDailyBrl !== null &&
    costs.usdToBrl !== null &&
    validOffersToday > 0 &&
    observedMs > 0;
  return {
    observedEditingMinutesToday: Math.round(observedMs / 60_000),
    estimatedCostPerValidOfferBrl: costReady
      ? Math.round(
          ((costs.infrastructureDailyBrl! +
            (observedMs / 3_600_000) * costs.hourlyRateBrl! +
            todayAi.estimatedCostUsd * costs.usdToBrl!) /
            validOffersToday) *
            100,
        ) / 100
      : null,
    pendingCaptureCount: pendingCaptures.length,
    incompleteCaptureCount: incompleteCaptures.length,
    duplicateCaptureCount: duplicateCaptures.length,
    draftsInProgressCount: activeDrafts.length,
    awaitingReviewCount,
    publishedVisibleCount,
    publishedNeedsAttentionCount,
    expiring24hCount,
    publishedTodayCount,
    extractionSuccessRate,
    autoFillRatePercent,
    duplicatesAvoidedCount,
    aiCallsToday: todayAi.calls,
    aiReservedCostUsdToday: Math.round(todayAi.estimatedCostUsd * 10000) / 10000,
    aiDailyBudgetUsd: dailyBudget,
    aiMaxCallsPerDay: maxCalls,
  };
}

/**
 * Mescla alterações do formulário no rascunho preservando bloqueios manuais,
 * detectando alterações comerciais (que invalidam revisão anterior) e aplicando
 * controle de concorrência por versão.
 */
export function applyDraftUpdateInState(
  state: LocalOperationsState,
  operator: AdminOperatorContext,
  input: {
    readonly id: string;
    readonly expectedVersion: number;
    readonly observedEditingMs?: number;
    readonly payload: Partial<OfferDraftPayload>;
    readonly resolvedConflictFields?: readonly string[];
    readonly acceptedAiFields?: readonly string[];
    readonly rejectedAiFields?: readonly string[];
    readonly catalogProductId?: string | null;
  },
):
  | { kind: "ok"; draft: OfferDraftRecord }
  | { kind: "conflict"; message: string; currentVersion: number }
  | { kind: "validation"; message: string } {
  const idx = state.drafts.findIndex((d) => d.id === input.id);
  if (idx === -1) {
    return { kind: "validation", message: "Rascunho não encontrado." };
  }
  const existing = state.drafts[idx];
  if (existing.version !== input.expectedVersion) {
    return {
      kind: "conflict",
      message: `Este rascunho foi alterado por outra aba ou operador (versão atual: v${existing.version}). Recarregue para comparar antes de sobrescrever.`,
      currentVersion: existing.version,
    };
  }

  if (
    input.catalogProductId &&
    !state.canonicalProducts.some((p) => p.id === input.catalogProductId)
  )
    return { kind: "validation", message: "Produto base não encontrado." };
  const mergedRaw = { ...existing.payload, ...input.payload };
  if (
    existing.publicId &&
    mergedRaw.slug !== state.publishedOffers.find((p) => p.id === existing.publicId)?.slug
  )
    return {
      kind: "validation",
      message: "O slug publicado é permanente. Crie outra oferta para usar um endereço diferente.",
    };
  const editorialSettings = normalizeWorkspaceSettings(state.workspaceSettings).editorial;
  // Se o slug ainda estiver vazio mas houver nome, sugere slug determinístico quando habilitado
  if (editorialSettings.autoNormalizeSlugs && !mergedRaw.slug?.trim() && mergedRaw.name?.trim()) {
    mergedRaw.slug = buildSlugFromTitle(mergedRaw.name);
  }
  // Para ofertas gratuitas, garante coerência de preço atual = 0
  if (mergedRaw.productType === "free" || mergedRaw.priceMode === "free") {
    mergedRaw.priceMode = "free";
    mergedRaw.currentPrice = 0;
  }

  const parsed = offerDraftPayloadSchema.safeParse(mergedRaw);
  if (!parsed.success) {
    return {
      kind: "validation",
      message: parsed.error.issues[0]?.message ?? "Dados inválidos no rascunho.",
    };
  }

  const nextPayload = parsed.data;
  const nowIso = new Date().toISOString();
  const nextProvenance: Record<string, FieldProvenanceEntry> = { ...existing.fieldProvenance };

  // Marca campos editados manualmente como humanLocked para que extrações futuras não sobrescrevam!
  for (const [key, value] of Object.entries(input.payload)) {
    const prevVal = existing.payload[key as keyof OfferDraftPayload];
    if (JSON.stringify(prevVal) !== JSON.stringify(value)) {
      nextProvenance[key] = {
        source: "manual",
        method: "manual_edit",
        extractedAt: nowIso,
        humanLocked: true,
        accepted: true,
      };
    }
  }

  for (const field of input.acceptedAiFields ?? []) {
    if (nextProvenance[field]) {
      nextProvenance[field] = { ...nextProvenance[field], accepted: true, humanLocked: true };
    }
  }

  for (const field of input.rejectedAiFields ?? []) {
    if (existing.fieldProvenance[field]?.source !== "ai_suggested") continue;
    const defaults = createEmptyOfferDraftPayload();
    if (field in defaults) {
      (nextPayload as unknown as Record<string, unknown>)[field] =
        defaults[field as keyof OfferDraftPayload];
    }
    delete nextProvenance[field];
  }

  const resolvedSet = new Set(input.resolvedConflictFields ?? []);
  const nextConflicts: FieldConflict[] = existing.fieldConflicts.map((conflict) =>
    resolvedSet.has(conflict.field) ? { ...conflict, resolved: true } : conflict,
  );

  const commercialChanged = hasCommercialChanges(existing.payload, nextPayload);
  const nextVersion = existing.version + 1;
  const nextReview: ReviewEvidenceRecord | null = commercialChanged ? null : existing.lastReview;

  const updated: OfferDraftRecord = {
    ...existing,
    catalogProductId:
      input.catalogProductId !== undefined ? input.catalogProductId : existing.catalogProductId,
    version: nextVersion,
    payload: nextPayload,
    fieldProvenance: nextProvenance,
    fieldConflicts: nextConflicts,
    lastReview: nextReview,
    status: nextReview ? "reviewed" : "draft",
    updatedBy: operator.userId ?? existing.updatedBy,
    updatedAt: nowIso,
  };

  // Recalcula prontidão para atualizar status visual do rascunho
  const readiness = evaluateOfferReadiness(updated, {
    stores: state.stores,
    categories: state.categories,
  });
  const finalDraft: OfferDraftRecord = {
    ...updated,
    status: nextReview ? "reviewed" : readiness.readyToReview ? "ready_for_review" : "draft",
  };

  state.drafts[idx] = finalDraft;
  appendAuditEvent(state, operator, {
    entityType: "offer",
    entityId: finalDraft.publicId ?? finalDraft.id,
    action: "draft_saved",
    reason: commercialChanged
      ? "Rascunho salvo com alteração comercial (requer nova conferência)"
      : "Rascunho salvo",
    draftVersion: finalDraft.version,
    diff: {
      observedEditingMs: Math.min(14_400_000, Math.max(0, input.observedEditingMs ?? 0)),
      name: finalDraft.payload.name,
      currentPrice: finalDraft.payload.currentPrice,
      storeId: finalDraft.payload.storeId,
    },
  });

  return { kind: "ok", draft: finalDraft };
}

export function createDraftInState(
  state: LocalOperationsState,
  operator: AdminOperatorContext,
  options: {
    readonly initialPayload?: Partial<OfferDraftPayload>;
    readonly fieldProvenance?: Record<string, FieldProvenanceEntry>;
    readonly fieldConflicts?: readonly FieldConflict[];
    readonly catalogProductId?: string | null;
    readonly captureItemId?: string | null;
    readonly publicId?: string | null;
    readonly basePublicVersion?: number | null;
  } = {},
): OfferDraftRecord {
  const nowIso = new Date().toISOString();
  const editorialSettings = normalizeWorkspaceSettings(state.workspaceSettings).editorial;
  const fallbackStoreId =
    !options.initialPayload?.storeId &&
    editorialSettings.defaultStoreId &&
    state.stores.some((s) => s.id === editorialSettings.defaultStoreId && s.active)
      ? editorialSettings.defaultStoreId
      : undefined;
  const fallbackCategoryId =
    !options.initialPayload?.categoryId &&
    editorialSettings.defaultCategoryId &&
    state.categories.some((c) => c.id === editorialSettings.defaultCategoryId && c.active)
      ? editorialSettings.defaultCategoryId
      : undefined;
  const fallbackProductType =
    !options.initialPayload?.productType && editorialSettings.defaultProductType
      ? editorialSettings.defaultProductType
      : undefined;

  const payload = createEmptyOfferDraftPayload({
    ...(fallbackProductType ? { productType: fallbackProductType } : {}),
    ...(fallbackProductType === "free" ? { priceMode: "free", currentPrice: 0 } : {}),
    ...(fallbackStoreId ? { storeId: fallbackStoreId } : {}),
    ...(fallbackCategoryId ? { categoryId: fallbackCategoryId } : {}),
    ...(options.initialPayload ?? {}),
  });
  if (editorialSettings.autoNormalizeSlugs && !payload.slug && payload.name) {
    payload.slug = buildSlugFromTitle(payload.name);
  }

  // Aplica predefinição da loja selecionada se campos estiverem vazios
  if (payload.storeId) {
    const store = state.stores.find((s) => s.id === payload.storeId);
    if (store) {
      if (!payload.affiliateProgram && store.defaultAffiliateProgram) {
        payload.affiliateProgram = store.defaultAffiliateProgram;
      }
      if (
        !payload.shippingInfo &&
        payload.productType === "physical" &&
        store.defaultShippingPreset
      ) {
        payload.shippingInfo = store.defaultShippingPreset;
      }
    }
  }

  const draft: OfferDraftRecord = {
    id: `drf_${randomUUID().slice(0, 12)}`,
    publicId: options.publicId ?? null,
    catalogProductId: options.catalogProductId ?? null,
    captureItemId: options.captureItemId ?? null,
    version: 1,
    basePublicVersion: options.basePublicVersion ?? null,
    status: "draft",
    payload,
    fieldProvenance: { ...(options.fieldProvenance ?? {}) },
    fieldConflicts: [...(options.fieldConflicts ?? [])],
    lastReview: null,
    authorId: operator.userId ?? "local-operator",
    authorName: operator.displayName || operator.email || "Operador",
    updatedBy: operator.userId ?? "local-operator",
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const readiness = evaluateOfferReadiness(draft, {
    stores: state.stores,
    categories: state.categories,
  });
  const normalizedDraft: OfferDraftRecord = {
    ...draft,
    status: readiness.readyToReview ? "ready_for_review" : "draft",
  };

  state.drafts.unshift(normalizedDraft);
  appendAuditEvent(state, operator, {
    entityType: "offer",
    entityId: normalizedDraft.publicId ?? normalizedDraft.id,
    action: options.publicId ? "edit_draft_opened" : "draft_created",
    reason: options.captureItemId
      ? `Rascunho gerado da captura ${options.captureItemId}`
      : options.catalogProductId
        ? `Rascunho criado reaproveitando produto base ${options.catalogProductId}`
        : "Novo rascunho criado",
    draftVersion: 1,
  });

  return normalizedDraft;
}
