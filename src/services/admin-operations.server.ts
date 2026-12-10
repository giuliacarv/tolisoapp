import {
  affiliateValidationMessage,
  prepareAffiliateDraft,
  verifyAffiliatePublication,
} from "./affiliate-engine.server";
import { storePrivateEditorialImage, publishDraftMedia } from "./admin-storage.server";
import { isSafeHttpsUrl, matchesStoreUrl } from "@/domain/catalog-links";
import { detectDuplicates } from "@/domain/extraction/duplicate-detector";
/**
 * ORQUESTRAÇÃO SERVER-SIDE DA CENTRAL DE OPERAÇÕES (TOLISOAPP / ECONOMIZAI)
 * ---------------------------------------------------------------------------
 * Expõe as capacidades operacionais puras de servidor (captura, extração,
 * fila, rascunhos, revisão, publicação atômica, pausa/arquivamento, produtos
 * base, cupons, lojas, categorias, mídia e auditoria), reutilizáveis por
 * funções de servidor TanStack Start e, futuramente, por agentes/n8n/MCP.
 */

import { randomUUID } from "node:crypto";

import {
  buildSlugFromTitle,
  createEmptyOfferDraftPayload,
  diagnosePublicVisibility,
  evaluateOfferReadiness,
  hasRequiredReviewChecks,
} from "@/domain/admin/offer-validation";
import {
  createCouponValidationSnapshot,
  hasCurrentCouponValidation,
  hasSameCouponCommercialIdentity,
  normalizeCouponCode,
} from "@/domain/admin/coupons";
import { adminWorkspaceSettingsSchema, normalizeWorkspaceSettings } from "@/domain/admin/settings";
import type {
  AdminActionResult,
  AdminCategoryRecord,
  AdminCouponRecord,
  AdminMediaSummary,
  AdminOperatorContext,
  AdminStoreRecord,
  AdminWorkspaceSettings,
  CanonicalProductRecord,
  CaptureItemRecord,
  CatalogEventRecord,
  CatalogMediaRecord,
  OfferDraftPayload,
  OfferDraftRecord,
  OperationalMetrics,
  PublishedOfferRecord,
  ReviewEvidenceRecord,
} from "@/domain/admin/types";
import { parseCaptureInput, parseSinglePagePaste } from "@/domain/extraction/text-parser";
import { classifyAndCanonicalizeUrl } from "@/domain/extraction/url-classifier";
import {
  clearRuntimeAiHealthForProvider,
  estimateAiCallReservationUsd,
  getAiEnrichmentStatus,
  getRuntimeAiHealthSnapshot,
  sanitizeAiProviderHealthRecord,
  testAiProviderConnection,
  type AiConnectionTestResult,
  type AiDailyUsageSnapshot,
  type AiEnrichmentStatus,
  type AiProviderHealthRecord,
  type AiProviderId,
  type AiUsageRecord,
} from "@/services/extraction/ai-enrichment.server";
import {
  encryptAiSecret,
  resolveAiRuntimeOverrides,
  validateProviderApiKeyInput,
  validateProviderBaseUrlInput,
  validateProviderModelInput,
  validateAiProviderPricingInput,
  type AiProviderPricingMode,
  type AiRuntimeConfigOverrides,
  type PersistedAiProviderConfig,
} from "@/services/extraction/ai-secrets.server";
import {
  runExtractionPipeline,
  type ExtractionPipelineDeps,
} from "@/services/extraction/router.server";
import { AdminAuthError, getAdminOperatorContext, requireAdminOperator } from "./admin-auth.server";
import { validateUploadedImageBase64 } from "./admin-media.server";
import {
  appendAuditEvent,
  applyDraftUpdateInState,
  computeOperationalMetrics,
  createDraftInState,
  getLocalAiSecretsKeyPath,
  hashPayload,
  mutateOperationsState,
  readOperationsState,
  reserveOperationalWork,
  todayKey,
  type LocalOperationsState,
} from "./admin-store.server";

export interface AdminWorkspaceSnapshot {
  readonly operator: AdminOperatorContext;
  readonly metrics: OperationalMetrics;
  readonly captures: readonly CaptureItemRecord[];
  readonly drafts: readonly OfferDraftRecord[];
  readonly publishedOffers: readonly PublishedOfferRecord[];
  readonly canonicalProducts: readonly CanonicalProductRecord[];
  readonly coupons: readonly AdminCouponRecord[];
  readonly couponDrafts: readonly AdminCouponRecord[];
  readonly stores: readonly AdminStoreRecord[];
  readonly categories: readonly AdminCategoryRecord[];
  readonly events: readonly CatalogEventRecord[];
  readonly operatingCosts: import("@/domain/admin/types").OperatingCostSettings;
  readonly workspaceSettings: AdminWorkspaceSettings;
  readonly mediaSummary: AdminMediaSummary;
  readonly aiStatus: ReturnType<typeof getAiEnrichmentStatus>;
  readonly aiHealth: Partial<Record<AiProviderId, AiProviderHealthRecord>>;
  readonly aiUsageToday: AiDailyUsageSnapshot;
}

function mergeAiHealthRecords(
  persisted?: Partial<Record<AiProviderId, AiProviderHealthRecord>>,
  runtime?: Partial<Record<AiProviderId, AiProviderHealthRecord>>,
): Partial<Record<AiProviderId, AiProviderHealthRecord>> {
  const merged: Partial<Record<AiProviderId, AiProviderHealthRecord>> = {};
  for (const [id, rec] of Object.entries(persisted ?? {}) as Array<
    [AiProviderId, AiProviderHealthRecord | undefined]
  >) {
    if (rec) merged[id] = sanitizeAiProviderHealthRecord(rec);
  }
  for (const [id, rec] of Object.entries(runtime ?? {}) as Array<
    [AiProviderId, AiProviderHealthRecord | undefined]
  >) {
    if (!rec) continue;
    const prev = merged[id];
    const safeRecord = sanitizeAiProviderHealthRecord(rec);
    if (!prev || safeRecord.checkedAt >= prev.checkedAt) {
      merged[id] = safeRecord;
    }
  }
  return merged;
}

class AdminConflictError extends Error {}

function handleAdminError<T>(error: unknown): AdminActionResult<T> {
  if (error instanceof AdminConflictError) return { kind: "conflict", message: error.message };
  if (error instanceof AdminAuthError) {
    return { kind: error.kind, message: error.message };
  }
  const message =
    error instanceof Error && error.message
      ? error.message
      : "Não foi possível concluir a operação. Tente novamente.";
  return { kind: "unavailable", message };
}

function buildDuplicateCorpus(state: LocalOperationsState) {
  return {
    products: state.canonicalProducts,
    offers: state.publishedOffers,
    drafts: state.drafts,
    captures: state.captures,
    storeNames: new Map(state.stores.map((s) => [s.id, s.name])),
  };
}

function assertNoDuplicateManualOffer(
  state: LocalOperationsState,
  payload: Partial<OfferDraftPayload>,
  excludeDraftId?: string,
  excludePublicId?: string | null,
) {
  const identityUrl = payload.canonicalUrl || payload.destinationUrl || payload.sourceUrl || "";
  const duplicate = detectDuplicates(
    {
      title: payload.name,
      canonicalUrl: identityUrl,
      storeId: payload.storeId,
      externalId: payload.externalId,
    },
    {
      ...buildDuplicateCorpus(state),
      drafts: state.drafts.filter((draft) => draft.id !== excludeDraftId),
      offers: state.publishedOffers.filter((offer) => offer.id !== excludePublicId),
    },
  ).find((match) => {
    if (match.entityKind !== "draft" && match.entityKind !== "offer") return false;
    if (match.reason === "exact_external_id") {
      return Boolean(payload.storeId && match.storeId === payload.storeId);
    }
    // URL hosts are case-insensitive; product paths and query values need not be.
    return (
      match.reason === "exact_url" &&
      isSafeHttpsUrl(identityUrl) &&
      isSafeHttpsUrl(match.canonicalUrl || "") &&
      new URL(identityUrl).href === new URL(match.canonicalUrl!).href
    );
  });
  if (duplicate) {
    throw new AdminConflictError(
      `Já existe um cadastro para esta URL ou identificador: ${duplicate.title}. Abra o cadastro existente em Ofertas para continuar.`,
    );
  }
}

async function loadAiRuntimeOverrides(
  state: LocalOperationsState,
): Promise<AiRuntimeConfigOverrides | undefined> {
  return resolveAiRuntimeOverrides(state.aiConfig, getLocalAiSecretsKeyPath());
}

function applyAiStatusToOperator(
  operator: AdminOperatorContext,
  aiStatus: AiEnrichmentStatus,
): AdminOperatorContext {
  return {
    ...operator,
    aiAvailable: aiStatus.available,
    aiEnabled: aiStatus.enabled,
    aiProviderLabel: aiStatus.providerLabel,
    aiTier: aiStatus.tier,
    aiModel: aiStatus.enabled ? aiStatus.model : null,
  };
}

async function reserveAiCall(maximumCostUsd: number): Promise<boolean> {
  if (!Number.isFinite(maximumCostUsd) || maximumCostUsd < 0) return false;
  await requireAdminOperator("editor");
  const limits = getAiEnrichmentStatus();
  return mutateOperationsState((state) => {
    const day = todayKey();
    const usage = state.aiUsageByDay[day] ?? { calls: 0, estimatedCostUsd: 0 };
    if (
      usage.calls >= limits.maxCallsPerDay ||
      usage.estimatedCostUsd + maximumCostUsd > limits.dailyBudgetUsd
    )
      return false;
    state.aiUsageByDay[day] = {
      calls: usage.calls + 1,
      estimatedCostUsd: usage.estimatedCostUsd + maximumCostUsd,
    };
    return true;
  });
}

function makeAiTracker(state: LocalOperationsState) {
  const day = todayKey();
  return {
    getTodayUsage: () => {
      const current = state.aiUsageByDay[day] ?? { calls: 0, estimatedCostUsd: 0 };
      return {
        callsToday: current.calls,
        estimatedCostUsdToday: current.estimatedCostUsd,
      };
    },
    recordUsage: (usage: AiUsageRecord) => {
      const current = state.aiUsageByDay[day] ?? { calls: 0, estimatedCostUsd: 0 };
      state.aiUsageByDay[day] = {
        calls: current.calls,
        estimatedCostUsd: current.estimatedCostUsd,
      };
    },
  };
}

async function runWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      results[idx] = await worker(items[idx]);
    }
  });
  await Promise.all(workers);
  return results;
}

const CLIENT_RAW_INPUT_PREVIEW = 300;

function slimCaptureForClient(item: CaptureItemRecord): CaptureItemRecord {
  return item.rawInput.length > CLIENT_RAW_INPUT_PREVIEW
    ? { ...item, rawInput: item.rawInput.slice(0, CLIENT_RAW_INPUT_PREVIEW) }
    : item;
}

export async function getWorkspaceSnapshotOp(): Promise<AdminActionResult<AdminWorkspaceSnapshot>> {
  try {
    const operator = await getAdminOperatorContext();
    if (!operator.authenticated) {
      return {
        kind: "unauthenticated",
        message: "Faça login para acessar a Central de Operações.",
      };
    }
    if (!operator.authorized) {
      return { kind: "forbidden", message: "Conta sem permissão operacional." };
    }
    const state = await readOperationsState();
    const aiOverrides = await loadAiRuntimeOverrides(state);
    const aiStatus = getAiEnrichmentStatus(aiOverrides);
    const metrics = computeOperationalMetrics(state);
    return {
      kind: "ok",
      data: {
        operator: applyAiStatusToOperator(operator, aiStatus),
        metrics,
        // rawInput pode ter até 25 mil caracteres por captura e a interface nunca o exibe.
        captures: state.captures.map(slimCaptureForClient),
        drafts: state.drafts,
        publishedOffers: state.publishedOffers,
        canonicalProducts: state.canonicalProducts,
        coupons: state.coupons,
        couponDrafts: state.couponDrafts ?? [],
        stores: state.stores,
        categories: state.categories,
        events: state.events.slice(0, 100),
        operatingCosts: state.operatingCosts ?? {
          hourlyRateBrl: null,
          infrastructureDailyBrl: null,
          usdToBrl: null,
        },
        workspaceSettings: normalizeWorkspaceSettings(state.workspaceSettings),
        mediaSummary: {
          totalCount: state.media.length,
          totalBytes: state.media.reduce((sum, item) => sum + (item.byteSize || 0), 0),
        },
        aiStatus,
        aiHealth: mergeAiHealthRecords(state.aiHealthChecks, getRuntimeAiHealthSnapshot()),
        aiUsageToday: {
          callsToday: state.aiUsageByDay[todayKey()]?.calls ?? 0,
          estimatedCostUsdToday: state.aiUsageByDay[todayKey()]?.estimatedCostUsd ?? 0,
        },
      },
    };
  } catch (error) {
    return handleAdminError(error);
  }
}

/**
 * Captura 1 ou várias oportunidades (URLs, textos de WhatsApp/Telegram/newsletters)
 * e executa o pipeline de extração determinístico com concorrência limitada (3).
 */
export async function captureOpportunitiesOp(
  input: {
    readonly rawInput: string;
    readonly pastedHtml?: string;
    readonly browserClip?: Partial<OfferDraftPayload>;
    readonly useAi?: boolean;
    readonly requestId?: string;
  },
  extractionOverrides?: Partial<ExtractionPipelineDeps>,
): Promise<
  AdminActionResult<{
    readonly batchId: string;
    readonly items: readonly CaptureItemRecord[];
  }>
> {
  try {
    const operator = await requireAdminOperator("editor");
    const isSingleRichCapture = Boolean(input.pastedHtml?.trim() || input.browserClip);
    const singleSeed = isSingleRichCapture ? parseSinglePagePaste(input.rawInput) : null;
    const seeds = isSingleRichCapture
      ? singleSeed
        ? [singleSeed]
        : []
      : parseCaptureInput(input.rawInput, 20);
    if (seeds.length === 0) {
      return {
        kind: "validation",
        message: "Cole pelo menos uma URL HTTPS ou texto promocional para capturar.",
      };
    }

    const batchId = `bat_${randomUUID().slice(0, 10)}`;
    const nowIso = new Date().toISOString();

    // 1. Persiste imediatamente os itens na fila (garante durabilidade mesmo se a extração falhar)
    const reservation = await mutateOperationsState((state) => {
      if (input.requestId) {
        const idemKey = `${operator.userId}:capture:${input.requestId}`;
        const existing = state.idempotency[idemKey];
        if (existing) {
          if (existing.payloadHash !== hashPayload(input.rawInput))
            throw new AdminConflictError(
              "A mesma identificação de captura foi usada com outro conteúdo.",
            );
          return {
            replay: true,
            batchId: existing.response.batchId as string,
            items: state.captures.filter((c) => c.batchId === existing.response.batchId),
          };
        }
      }

      reserveOperationalWork(state, operator.userId!, seeds.length);
      const created: CaptureItemRecord[] = seeds.map((seed) => {
        const urlInfo = seed.url ? classifyAndCanonicalizeUrl(seed.url, state.stores) : null;
        return {
          id: `cap_${randomUUID().slice(0, 12)}`,
          batchId,
          inputKind: seed.inputKind,
          rawInput: seed.rawText,
          titleHint: seed.titleHint,
          normalizedUrl: urlInfo?.normalizedUrl ?? null,
          canonicalUrl: urlInfo?.canonicalUrl ?? null,
          detectedStoreId: urlInfo?.detectedStoreId ?? null,
          detectedStoreName: urlInfo?.detectedStoreName ?? null,
          externalId: urlInfo?.externalId ?? null,
          status: "processing",
          extractionMethod: null,
          extractionSteps: [],
          extractedPayload: {},
          fieldProvenance: {},
          fieldConflicts: [],
          duplicateMatches: [],
          errorCode: null,
          errorMessage: null,
          attempts: 1,
          draftId: null,
          createdBy: operator.userId ?? "local-operator",
          createdAt: nowIso,
          updatedAt: nowIso,
          processedAt: null,
        };
      });

      state.captures.unshift(...created);
      if (input.requestId)
        state.idempotency[`${operator.userId}:capture:${input.requestId}`] = {
          payloadHash: hashPayload(input.rawInput),
          response: { batchId, items: created },
          createdAt: nowIso,
        };
      appendAuditEvent(state, operator, {
        entityType: "capture",
        entityId: batchId,
        action: "capture_enqueued",
        reason: `${created.length} oportunidade(s) enviada(s) à fila de processamento`,
      });
      return { replay: false, batchId, items: created };
    });
    if (reservation.replay)
      return { kind: "ok", data: { batchId: reservation.batchId, items: reservation.items } };
    const initialItems = reservation.items;

    // 2. Processa o lote fora do lock de escrita com concorrência limitada a 3
    const snapshotBefore = await readOperationsState();
    const aiRuntimeOverrides = await loadAiRuntimeOverrides(snapshotBefore);
    const corpus = buildDuplicateCorpus(snapshotBefore);
    const aiUsageAccumulator: AiUsageRecord[] = [];

    const processed = await runWithConcurrency(
      initialItems.map((item, idx) => ({ item, seed: seeds[idx] })),
      3,
      async ({ item, seed }) => {
        const result = await runExtractionPipeline(
          {
            rawInput: item.rawInput,
            url: seed?.url ?? item.normalizedUrl,
            seed,
            pastedHtml: initialItems.length === 1 ? input.pastedHtml : undefined,
            browserClip: initialItems.length === 1 ? input.browserClip : undefined,
            excludeDuplicateId: item.id,
            options: { useAi: Boolean(input.useAi) },
          },
          {
            stores: snapshotBefore.stores,
            categories: snapshotBefore.categories,
            duplicateCorpus: corpus,
            aiRuntimeOverrides,
            aiUsageTracker: {
              reserveUsage: reserveAiCall,
              getTodayUsage: () => {
                const today = snapshotBefore.aiUsageByDay[todayKey()] ?? {
                  calls: 0,
                  estimatedCostUsd: 0,
                };
                return {
                  callsToday: today.calls + aiUsageAccumulator.length,
                  estimatedCostUsdToday:
                    today.estimatedCostUsd +
                    aiUsageAccumulator.reduce((s, r) => s + r.estimatedCostUsd, 0),
                };
              },
              recordUsage: (rec) => {
                aiUsageAccumulator.push(rec);
              },
            },
            ...extractionOverrides,
          },
        );

        const doneAt = new Date().toISOString();
        const updated: CaptureItemRecord = {
          ...item,
          titleHint: result.extractedPayload.name?.trim() || item.titleHint,
          normalizedUrl: result.urlClassification?.normalizedUrl ?? item.normalizedUrl,
          canonicalUrl: result.urlClassification?.canonicalUrl ?? item.canonicalUrl,
          detectedStoreId:
            result.extractedPayload.storeId ||
            result.urlClassification?.detectedStoreId ||
            item.detectedStoreId,
          detectedStoreName:
            snapshotBefore.stores.find(
              (s) =>
                s.id ===
                (result.extractedPayload.storeId ||
                  result.urlClassification?.detectedStoreId ||
                  item.detectedStoreId),
            )?.name ??
            result.urlClassification?.detectedStoreName ??
            item.detectedStoreName,
          externalId:
            result.extractedPayload.externalId ||
            result.urlClassification?.externalId ||
            item.externalId,
          status: result.status,
          extractionMethod: result.extractionMethod,
          extractionSteps: result.extractionSteps,
          extractedPayload: result.extractedPayload,
          fieldProvenance: result.fieldProvenance,
          fieldConflicts: result.fieldConflicts,
          duplicateMatches: result.duplicateMatches,
          errorCode: result.errorCode,
          errorMessage: result.errorMessage,
          updatedAt: doneAt,
          processedAt: doneAt,
        };
        await mutateOperationsState((state) => {
          const idx = state.captures.findIndex((c) => c.id === updated.id);
          if (idx !== -1 && state.captures[idx].status === "processing")
            state.captures[idx] = updated;
        });
        return updated;
      },
    );

    // 3. Salva resultados processados e contabiliza uso de IA
    await mutateOperationsState((state) => {
      if (aiUsageAccumulator.length > 0) {
        const day = todayKey();
        const cur = state.aiUsageByDay[day] ?? { calls: 0, estimatedCostUsd: 0 };
        state.aiUsageByDay[day] = {
          calls: cur.calls,
          estimatedCostUsd: cur.estimatedCostUsd,
        };
      }
      if (input.requestId) {
        const idemKey = `${operator.userId}:capture:${input.requestId}`;
        state.idempotency[idemKey] = {
          payloadHash: hashPayload(input.rawInput),
          response: { batchId, items: processed },
          createdAt: new Date().toISOString(),
        };
      }
    });

    return { kind: "ok", data: { batchId, items: processed } };
  } catch (error) {
    return handleAdminError(error);
  }
}

export async function reprocessCaptureItemOp(
  captureId: string,
  options: { readonly useAi?: boolean } = {},
  extractionOverrides?: Partial<ExtractionPipelineDeps>,
): Promise<AdminActionResult<CaptureItemRecord>> {
  try {
    const operator = await requireAdminOperator("editor");
    const snapshot = await readOperationsState();
    const existing = await mutateOperationsState((state) => {
      const idx = state.captures.findIndex((c) => c.id === captureId);
      if (idx < 0) throw new Error("Oportunidade não encontrada.");
      const c = state.captures[idx];
      reserveOperationalWork(state, operator.userId!, 1);
      if (["discarded", "promoted"].includes(c.status))
        throw new AdminConflictError("Este item já foi concluído. Abra o rascunho correspondente.");
      if (c.status === "processing" && Date.now() - Date.parse(c.updatedAt) < 120_000)
        throw new AdminConflictError(
          "Esta captura ainda está em processamento. Aguarde antes de reprocessar.",
        );
      state.captures[idx] = { ...c, status: "processing", updatedAt: new Date().toISOString() };
      return state.captures[idx];
    });

    const aiRuntimeOverrides = await loadAiRuntimeOverrides(snapshot);
    const aiRecords: AiUsageRecord[] = [];
    const result = await runExtractionPipeline(
      {
        rawInput: existing.rawInput,
        url: existing.normalizedUrl,
        existingPayload: existing.extractedPayload,
        existingProvenance: existing.fieldProvenance,
        excludeDuplicateId: existing.id,
        options: { useAi: Boolean(options.useAi), forceFetch: true },
      },
      {
        stores: snapshot.stores,
        categories: snapshot.categories,
        duplicateCorpus: buildDuplicateCorpus(snapshot),
        aiRuntimeOverrides,
        aiUsageTracker: {
          reserveUsage: reserveAiCall,
          getTodayUsage: () => {
            const cur = snapshot.aiUsageByDay[todayKey()] ?? { calls: 0, estimatedCostUsd: 0 };
            return { callsToday: cur.calls, estimatedCostUsdToday: cur.estimatedCostUsd };
          },
          recordUsage: (r) => {
            aiRecords.push(r);
          },
        },
        ...extractionOverrides,
      },
    );

    const updated = await mutateOperationsState((state) => {
      const idx = state.captures.findIndex((c) => c.id === captureId);
      if (idx === -1) throw new Error("Oportunidade removida durante reprocessamento.");
      const doneAt = new Date().toISOString();
      const next: CaptureItemRecord = {
        ...state.captures[idx],
        titleHint: result.extractedPayload.name?.trim() || state.captures[idx].titleHint,
        status: result.status,
        extractionMethod: result.extractionMethod,
        extractionSteps: result.extractionSteps,
        extractedPayload: result.extractedPayload,
        fieldProvenance: result.fieldProvenance,
        fieldConflicts: result.fieldConflicts,
        duplicateMatches: result.duplicateMatches,
        errorCode: result.errorCode,
        errorMessage: result.errorMessage,
        attempts: state.captures[idx].attempts + 1,
        updatedAt: doneAt,
        processedAt: doneAt,
      };
      state.captures[idx] = next;

      if (aiRecords.length > 0) {
        const tracker = makeAiTracker(state);
        for (const r of aiRecords) tracker.recordUsage(r);
      }

      appendAuditEvent(state, operator, {
        entityType: "capture",
        entityId: captureId,
        action: "capture_reprocessed",
        reason: `Tentativa #${next.attempts} · status: ${next.status}`,
      });
      return next;
    });

    return { kind: "ok", data: updated };
  } catch (error) {
    return handleAdminError(error);
  }
}

export async function discardCaptureItemOp(
  captureId: string,
  reason = "Descartado na triagem",
): Promise<AdminActionResult<{ id: string }>> {
  try {
    const operator = await requireAdminOperator("editor");
    await mutateOperationsState((state) => {
      const idx = state.captures.findIndex((c) => c.id === captureId);
      if (idx === -1) throw new Error("Oportunidade não encontrada.");
      state.captures[idx] = {
        ...state.captures[idx],
        status: "discarded",
        updatedAt: new Date().toISOString(),
      };
      appendAuditEvent(state, operator, {
        entityType: "capture",
        entityId: captureId,
        action: state.captures[idx].duplicateMatches.length
          ? "duplicate_discarded"
          : "capture_discarded",
        reason,
      });
    });
    return { kind: "ok", data: { id: captureId } };
  } catch (error) {
    return handleAdminError(error);
  }
}

/**
 * Promove uma oportunidade da Central de Captura para um rascunho editável
 * (ou retorna o rascunho já existente sem duplicar!).
 */
export async function promoteCaptureToDraftOp(
  captureId: string,
  options: { readonly linkCatalogProductId?: string | null } = {},
): Promise<AdminActionResult<OfferDraftRecord>> {
  try {
    const operator = await requireAdminOperator("editor");
    const draft = await mutateOperationsState((state) => {
      const idx = state.captures.findIndex((c) => c.id === captureId);
      if (idx === -1) throw new Error("Oportunidade não encontrada na fila.");
      const item = state.captures[idx];

      // Idempotência: se já foi promovido, abre o mesmo rascunho em vez de duplicar
      if (item.draftId) {
        const existingDraft = state.drafts.find((d) => d.id === item.draftId);
        if (existingDraft) return existingDraft;
      }

      const matchedStore = state.stores.find(
        (s) => s.id === (item.extractedPayload.storeId || item.detectedStoreId),
      );

      const initialPayload: Partial<OfferDraftPayload> = {
        ...item.extractedPayload,
        name:
          item.extractedPayload.name ||
          (item.titleHint !== "Nova oportunidade sem título" ? item.titleHint : ""),
        sourceUrl: item.extractedPayload.sourceUrl || item.normalizedUrl || "",
        canonicalUrl: item.extractedPayload.canonicalUrl || item.canonicalUrl || "",
        destinationUrl:
          item.extractedPayload.destinationUrl || item.canonicalUrl || item.normalizedUrl || "",
        storeId: item.extractedPayload.storeId || item.detectedStoreId || "",
        externalId: item.extractedPayload.externalId || item.externalId || "",
        permissionReference:
          item.extractedPayload.permissionReference?.trim() ||
          matchedStore?.permissionReference?.trim() ||
          "",
      };

      // Se vinculou a um produto canônico, reaproveita campos fixos ausentes
      if (options.linkCatalogProductId) {
        const prod = state.canonicalProducts.find((p) => p.id === options.linkCatalogProductId);
        if (prod) {
          initialPayload.name = initialPayload.name || prod.canonicalName;
          initialPayload.brand = initialPayload.brand || prod.brand;
          initialPayload.model = initialPayload.model || prod.model;
          initialPayload.categoryId = initialPayload.categoryId || prod.defaultCategoryId;
          initialPayload.description = initialPayload.description || prod.baseDescription;
          initialPayload.imageUrl = initialPayload.imageUrl || prod.baseImageUrl || "";
        }
      }

      const created = createDraftInState(state, operator, {
        initialPayload,
        fieldProvenance: item.fieldProvenance,
        fieldConflicts: item.fieldConflicts,
        catalogProductId: options.linkCatalogProductId ?? null,
        captureItemId: item.id,
      });

      state.captures[idx] = {
        ...item,
        status: "promoted",
        draftId: created.id,
        updatedAt: new Date().toISOString(),
      };
      if (options.linkCatalogProductId && item.duplicateMatches.length)
        appendAuditEvent(state, operator, {
          entityType: "capture",
          entityId: item.id,
          action: "duplicate_reused",
          reason: "Produto existente confirmado na triagem",
          draftVersion: created.version,
        });
      return created;
    });
    return { kind: "ok", data: draft };
  } catch (error) {
    const message = affiliateValidationMessage(error);
    return message ? { kind: "validation", message } : handleAdminError(error);
  }
}

export async function createManualDraftOp(
  input: {
    readonly requestId?: string;
    readonly initialPayload?: Partial<OfferDraftPayload>;
    readonly catalogProductId?: string | null;
  } = {},
): Promise<AdminActionResult<OfferDraftRecord>> {
  try {
    const operator = await requireAdminOperator("editor");
    if (!input.catalogProductId && !input.initialPayload?.name?.trim()) {
      return {
        kind: "validation",
        message: "Informe o nome, um preço válido ou vazio e um link HTTPS válido ou vazio.",
      };
    }
    const key = input.requestId ? `${operator.userId}:manual:${input.requestId}` : null;
    const payloadHash = hashPayload(input);
    const snapshot = await readOperationsState();
    if (key && snapshot.idempotency[key]) {
      if (snapshot.idempotency[key].payloadHash !== payloadHash) {
        throw new AdminConflictError("Identificação de cadastro repetida com conteúdo diferente.");
      }
      return {
        kind: "ok",
        data: snapshot.idempotency[key].response.draft as unknown as OfferDraftRecord,
      };
    }
    const initial = { ...createEmptyOfferDraftPayload(), ...input.initialPayload };
    const affiliate =
      initial.affiliateMode || initial.affiliateUrl
        ? await prepareAffiliateDraft(undefined, initial, snapshot.stores, false)
        : {};
    const draft = await mutateOperationsState((state) => {
      if (key && state.idempotency[key]) {
        if (state.idempotency[key].payloadHash !== payloadHash)
          throw new AdminConflictError(
            "Identificação de cadastro repetida com conteúdo diferente.",
          );
        return state.idempotency[key].response.draft as unknown as OfferDraftRecord;
      }
      if (
        input.catalogProductId &&
        !state.canonicalProducts.some((p) => p.id === input.catalogProductId)
      )
        throw new Error("O produto base não está mais disponível. Recarregue a lista.");
      const payload = { ...input.initialPayload, ...affiliate };
      if (input.catalogProductId) {
        const prod = state.canonicalProducts.find((p) => p.id === input.catalogProductId);
        if (prod) {
          payload.name = payload.name?.trim() ? payload.name : prod.canonicalName;
          payload.brand = payload.brand || prod.brand;
          payload.model = payload.model || prod.model;
          payload.productType = payload.productType || prod.productType;
          payload.categoryId = payload.categoryId || prod.defaultCategoryId;
          payload.description = payload.description || prod.baseDescription;
          payload.imageUrl = payload.imageUrl || prod.baseImageUrl || "";
          payload.gallery = payload.gallery?.length ? payload.gallery : [...prod.gallery];
          payload.tags = payload.tags?.length ? payload.tags : [...prod.tags];
        }
      }
      assertNoDuplicateManualOffer(state, payload);
      const created = createDraftInState(state, operator, {
        initialPayload: payload,
        catalogProductId: input.catalogProductId ?? null,
      });
      if (key)
        state.idempotency[key] = {
          payloadHash,
          response: { draft: created },
          createdAt: new Date().toISOString(),
        };
      return created;
    });
    return { kind: "ok", data: draft };
  } catch (error) {
    const message = affiliateValidationMessage(error);
    return message ? { kind: "validation", message } : handleAdminError(error);
  }
}

/**
 * Abre ou reutiliza o rascunho de edição de uma oferta já publicada,
 * preservando a versão pública intacta até nova publicação explícita.
 */
export async function openEditDraftForPublishedOfferOp(
  publicOfferId: string,
): Promise<AdminActionResult<OfferDraftRecord>> {
  try {
    const operator = await requireAdminOperator("editor");
    const draft = await mutateOperationsState((state) => {
      const pub = state.publishedOffers.find((o) => o.id === publicOfferId);
      if (!pub) throw new Error("Oferta publicada não encontrada.");

      const existingDraft = state.drafts.find(
        (d) => d.publicId === publicOfferId && d.status !== "archived",
      );
      if (existingDraft) return existingDraft;

      return createDraftInState(state, operator, {
        initialPayload: { ...pub.payload },
        catalogProductId: pub.catalogProductId,
        publicId: pub.id,
        basePublicVersion: pub.publicVersion,
      });
    });
    return { kind: "ok", data: draft };
  } catch (error) {
    return handleAdminError(error);
  }
}

export async function saveOfferDraftOp(input: {
  readonly id: string;
  readonly expectedVersion: number;
  readonly payload: Partial<OfferDraftPayload>;
  readonly observedEditingMs?: number;
  readonly saveWithoutAffiliateGeneration?: boolean;
  readonly resolvedConflictFields?: readonly string[];
  readonly acceptedAiFields?: readonly string[];
  readonly rejectedAiFields?: readonly string[];
  readonly catalogProductId?: string | null;
}): Promise<AdminActionResult<OfferDraftRecord>> {
  try {
    const operator = await requireAdminOperator("editor");
    const snapshot = await readOperationsState();
    const current = snapshot.drafts.find((draft) => draft.id === input.id);
    const prepared =
      current?.version === input.expectedVersion
        ? await prepareAffiliateDraft(
            current.payload,
            { ...current.payload, ...input.payload },
            snapshot.stores,
            Boolean(input.saveWithoutAffiliateGeneration),
          )
        : {};
    const outcome = await mutateOperationsState((state) => {
      const result = applyDraftUpdateInState(state, operator, {
        ...input,
        payload: { ...input.payload, ...prepared },
      });
      if (result.kind === "ok") {
        assertNoDuplicateManualOffer(
          state,
          result.draft.payload,
          result.draft.id,
          result.draft.publicId,
        );
      }
      return result;
    });
    if (outcome.kind === "conflict") {
      return {
        kind: "conflict",
        message: outcome.message,
        currentVersion: outcome.currentVersion,
      };
    }
    if (outcome.kind === "validation") {
      return { kind: "validation", message: outcome.message };
    }
    return { kind: "ok", data: outcome.draft };
  } catch (error) {
    const message = affiliateValidationMessage(error);
    return message ? { kind: "validation", message } : handleAdminError(error);
  }
}

/**
 * Complementa SOMENTE campos ausentes de um rascunho (nunca sobrescreve edições humanas!).
 */
export async function enrichDraftMissingFieldsOp(
  input: { readonly draftId: string; readonly useAi: boolean },
  extractionOverrides?: Partial<ExtractionPipelineDeps>,
): Promise<AdminActionResult<{ readonly draft: OfferDraftRecord; readonly message: string }>> {
  try {
    const operator = await requireAdminOperator("editor");
    const snapshot = await readOperationsState();
    const existing = snapshot.drafts.find((d) => d.id === input.draftId);
    if (!existing) {
      return { kind: "validation", message: "Rascunho não encontrado." };
    }

    const aiRuntimeOverrides = await loadAiRuntimeOverrides(snapshot);
    if (input.useAi) {
      const status = getAiEnrichmentStatus(aiRuntimeOverrides);
      if (!status.available || !status.enabled) {
        return {
          kind: "validation",
          message:
            "O enriquecimento opcional por IA está desativado. Configure uma chave em Integrações LLM (/admin/ia) ou no ambiente do servidor e habilite a IA.",
        };
      }
    }

    await mutateOperationsState((state) => reserveOperationalWork(state, operator.userId!, 1));
    const aiRecords: AiUsageRecord[] = [];
    const result = await runExtractionPipeline(
      {
        url: existing.payload.sourceUrl || existing.payload.destinationUrl || null,
        existingPayload: existing.payload,
        existingProvenance: existing.fieldProvenance,
        excludeDuplicateId: existing.id,
        options: { useAi: input.useAi, forceFetch: !input.useAi },
      },
      {
        stores: snapshot.stores,
        categories: snapshot.categories,
        duplicateCorpus: buildDuplicateCorpus(snapshot),
        aiRuntimeOverrides,
        aiUsageTracker: {
          reserveUsage: reserveAiCall,
          getTodayUsage: () => {
            const cur = snapshot.aiUsageByDay[todayKey()] ?? { calls: 0, estimatedCostUsd: 0 };
            return { callsToday: cur.calls, estimatedCostUsdToday: cur.estimatedCostUsd };
          },
          recordUsage: (r) => {
            aiRecords.push(r);
          },
        },
        ...extractionOverrides,
      },
    );

    const updated = await mutateOperationsState((state) => {
      const idx = state.drafts.findIndex((d) => d.id === input.draftId);
      if (idx === -1) throw new Error("Rascunho não encontrado.");
      const cur = state.drafts[idx];

      // Só preenche campos que estão vazios e NÃO foram travados manualmente pelo humano!
      const mergedPayload: OfferDraftPayload = { ...cur.payload };
      const mergedProvenance = { ...cur.fieldProvenance };
      let filledCount = 0;

      for (const [key, value] of Object.entries(result.extractedPayload)) {
        if (value === undefined || value === null || value === "") continue;
        if (Array.isArray(value) && value.length === 0) continue;
        if (cur.fieldProvenance[key]?.humanLocked) continue;

        const currentValue = cur.payload[key as keyof OfferDraftPayload];
        const isCurrentlyEmpty =
          currentValue === undefined ||
          currentValue === null ||
          currentValue === "" ||
          (Array.isArray(currentValue) && currentValue.length === 0);

        if (isCurrentlyEmpty) {
          (mergedPayload as unknown as Record<string, unknown>)[key] = value;
          if (result.fieldProvenance[key]) {
            mergedProvenance[key] = result.fieldProvenance[key];
          }
          filledCount += 1;
        }
      }

      const nextDraft: OfferDraftRecord = {
        ...cur,
        version: cur.version + 1,
        payload: mergedPayload,
        fieldProvenance: mergedProvenance,
        fieldConflicts: result.fieldConflicts.length ? result.fieldConflicts : cur.fieldConflicts,
        updatedBy: operator.userId ?? cur.updatedBy,
        updatedAt: new Date().toISOString(),
      };
      state.drafts[idx] = nextDraft;

      if (aiRecords.length > 0) {
        const tracker = makeAiTracker(state);
        for (const r of aiRecords) tracker.recordUsage(r);
      }

      appendAuditEvent(state, operator, {
        entityType: input.useAi ? "ai" : "offer",
        entityId: cur.publicId ?? cur.id,
        action: input.useAi ? "ai_enrichment_applied" : "selective_reextraction",
        reason: `${filledCount} campo(s) vazio(s) complementado(s) preservando edições manuais`,
        draftVersion: nextDraft.version,
      });

      return { draft: nextDraft, filledCount };
    });

    const msg =
      updated.filledCount > 0
        ? `${updated.filledCount} campo(s) ausente(s) preenchido(s) sem alterar suas edições manuais.`
        : result.errorMessage || "Nenhum campo novo encontrado para complementar.";

    return { kind: "ok", data: { draft: updated.draft, message: msg } };
  } catch (error) {
    return handleAdminError(error);
  }
}

export async function duplicateOfferDraftOp(
  sourceDraftId: string,
): Promise<AdminActionResult<OfferDraftRecord>> {
  try {
    const operator = await requireAdminOperator("editor");
    const cloned = await mutateOperationsState((state) => {
      const source = state.drafts.find((d) => d.id === sourceDraftId);
      if (!source) throw new Error("Rascunho de origem não encontrado.");
      const baseSlug = `${source.payload.slug || "oferta"}-copia-${randomUUID().slice(0, 4)}`;
      // Duplicação NUNCA herda conferência, validade vencida ou permissão de imagem automaticamente!
      return createDraftInState(state, operator, {
        initialPayload: {
          ...source.payload,
          name: `${source.payload.name} (cópia)`,
          slug: baseSlug,
          expiresAt: "",
          imageRightsConfirmed: false,
        },
        catalogProductId: source.catalogProductId,
      });
    });
    return { kind: "ok", data: cloned };
  } catch (error) {
    return handleAdminError(error);
  }
}

/**
 * Registra conferência comercial humana vinculada à versão exata do rascunho.
 */
export async function reviewOfferDraftOp(input: {
  readonly draftId: string;
  readonly expectedVersion: number;
  readonly sourceUrl: string;
  readonly permissionReference: string;
  readonly checks: ReviewEvidenceRecord["checkedConditions"];
  readonly notes: string;
  readonly observedReviewMs?: number;
}): Promise<AdminActionResult<OfferDraftRecord>> {
  try {
    const operator = await requireAdminOperator("editor");
    const outcome = await mutateOperationsState((state) => {
      const idx = state.drafts.findIndex((d) => d.id === input.draftId);
      if (idx === -1) return { kind: "validation" as const, message: "Rascunho não encontrado." };
      const draft = state.drafts[idx];
      if (draft.version !== input.expectedVersion) {
        return {
          kind: "conflict" as const,
          message:
            "O rascunho mudou antes da conferência. Recarregue e revise a versão mais recente.",
          currentVersion: draft.version,
        };
      }

      const readiness = evaluateOfferReadiness(draft, {
        stores: state.stores,
        categories: state.categories,
      });
      if (readiness.blockers.length > 0) {
        return {
          kind: "validation" as const,
          message: `Resolva as pendências antes de confirmar a conferência: ${readiness.blockers[0].message}`,
        };
      }

      if (
        !hasRequiredReviewChecks(input.checks, draft.payload) ||
        !input.permissionReference.trim() ||
        input.permissionReference.trim() !== draft.payload.permissionReference.trim() ||
        input.sourceUrl !== draft.payload.sourceUrl
      ) {
        return {
          kind: "validation" as const,
          message:
            "Confirme os itens obrigatórios, a fonte exata e a permissão de uso antes de registrar a revisão.",
        };
      }
      const now = new Date();
      const store = state.stores.find((s) => s.id === draft.payload.storeId);
      const workspaceReviewDays = normalizeWorkspaceSettings(state.workspaceSettings).editorial
        .defaultReviewWindowDays;
      const reviewWindowDays = Math.min(
        7,
        Math.max(1, store?.defaultReviewWindowDays ?? workspaceReviewDays),
      );
      const reviewExpiresAt = new Date(
        now.getTime() + reviewWindowDays * 24 * 60 * 60 * 1000,
      ).toISOString();

      const evidence: ReviewEvidenceRecord = {
        reviewedPayload: structuredClone(draft.payload),
        draftVersion: draft.version,
        sourceUrl: input.sourceUrl || draft.payload.sourceUrl,
        permissionReference: input.permissionReference || draft.payload.permissionReference,
        checkedConditions: input.checks,
        notes: input.notes,
        reviewerId: operator.userId ?? "local-operator",
        reviewerName: operator.displayName || operator.email || "Operador",
        verifiedAt: now.toISOString(),
        reviewExpiresAt,
      };

      const next: OfferDraftRecord = {
        ...draft,
        status: "reviewed",
        lastReview: evidence,
        updatedBy: operator.userId ?? draft.updatedBy,
        updatedAt: now.toISOString(),
      };
      state.drafts[idx] = next;

      appendAuditEvent(state, operator, {
        entityType: "offer",
        entityId: next.publicId ?? next.id,
        action: "review_confirmed",
        diff: { observedReviewMs: input.observedReviewMs ?? 0 },
        reason: input.notes || "Conferência comercial humana confirmada",
        draftVersion: next.version,
      });

      return { kind: "ok" as const, data: next };
    });

    return outcome;
  } catch (error) {
    return handleAdminError(error);
  }
}

/**
 * Publicação atômica e idempotente (exclusiva de `owner`).
 * Exige conferência humana válida para a versão exata do rascunho.
 */
export async function publishOfferDraftOp(input: {
  readonly draftId: string;
  readonly expectedDraftVersion: number;
  readonly expectedPublicVersion: number | null;
  readonly requestId: string;
}): Promise<
  AdminActionResult<{ readonly offer: PublishedOfferRecord; readonly draft: OfferDraftRecord }>
> {
  try {
    const operator = await requireAdminOperator("owner");
    const mediaSnapshot = await readOperationsState();
    const mediaDraft = mediaSnapshot.drafts.find((d) => d.id === input.draftId);
    let preparedPayload: OfferDraftPayload | null = null;
    if (
      mediaDraft &&
      mediaDraft.version === input.expectedDraftVersion &&
      evaluateOfferReadiness(mediaDraft, {
        stores: mediaSnapshot.stores,
        categories: mediaSnapshot.categories,
      }).readyToPublish
    ) {
      preparedPayload = await publishDraftMedia(mediaDraft.payload, mediaSnapshot.media, operator);
    }
    const outcome = await mutateOperationsState(async (state) => {
      const idemKey = `${operator.userId}:publish:${input.requestId}`;
      const payloadHash = hashPayload({
        draftId: input.draftId,
        expectedDraftVersion: input.expectedDraftVersion,
        expectedPublicVersion: input.expectedPublicVersion,
      });
      const prevIdem = state.idempotency[idemKey];
      if (prevIdem) {
        if (prevIdem.payloadHash === payloadHash) {
          return {
            kind: "ok" as const,
            data: prevIdem.response as { offer: PublishedOfferRecord; draft: OfferDraftRecord },
          };
        }
        return {
          kind: "conflict" as const,
          message: "Conflito de idempotência: requestId reutilizado com dados diferentes.",
        };
      }

      const draftIdx = state.drafts.findIndex((d) => d.id === input.draftId);
      if (draftIdx === -1) {
        return { kind: "validation" as const, message: "Rascunho não encontrado." };
      }
      const draft = state.drafts[draftIdx];
      if (draft.version !== input.expectedDraftVersion) {
        return {
          kind: "conflict" as const,
          message: "O rascunho foi alterado após abrir a revisão. Recarregue antes de publicar.",
          currentVersion: draft.version,
        };
      }

      try {
        await verifyAffiliatePublication(draft.payload);
      } catch (error) {
        return {
          kind: "validation" as const,
          message:
            affiliateValidationMessage(error) ??
            "Não foi possível verificar a configuração de afiliados.",
        };
      }
      assertNoDuplicateManualOffer(state, draft.payload, draft.id, draft.publicId);

      const now = new Date();
      const readiness = evaluateOfferReadiness(draft, {
        stores: state.stores,
        categories: state.categories,
        now,
      });
      if (!readiness.readyToPublish || !draft.lastReview) {
        return {
          kind: "validation" as const,
          message:
            readiness.blockers[0]?.message ||
            "A publicação exige conferência comercial válida para a versão atual do rascunho.",
        };
      }

      const publicId = draft.publicId ?? `prd_${randomUUID().slice(0, 12)}`;
      const existingPubIdx = state.publishedOffers.findIndex((o) => o.id === publicId);
      const existingPub = existingPubIdx !== -1 ? state.publishedOffers[existingPubIdx] : null;

      if (existingPub && existingPub.publicVersion !== input.expectedPublicVersion) {
        return {
          kind: "conflict" as const,
          message:
            "A oferta pública foi modificada ou pausada por outra sessão. Recarregue antes de publicar.",
          currentVersion: existingPub.publicVersion,
        };
      }

      // Garante criação/vínculo com Produto Canônico reutilizável
      let catalogProductId = draft.catalogProductId;
      if (!catalogProductId) {
        const normalizedKey = `${buildSlugFromTitle(draft.payload.name)}-${randomUUID().slice(0, 8)}`;
        {
          const newProd: CanonicalProductRecord = {
            id: `cpr_${randomUUID().slice(0, 10)}`,
            normalizedKey: normalizedKey || `prod-${randomUUID().slice(0, 6)}`,
            canonicalName: draft.payload.name,
            brand: draft.payload.brand,
            model: draft.payload.model,
            gtinEan: null,
            productType: draft.payload.productType,
            defaultCategoryId: draft.payload.categoryId,
            baseDescription: draft.payload.description,
            baseImageUrl: draft.payload.imageUrl || null,
            gallery: [...draft.payload.gallery],
            tags: [...draft.payload.tags],
            linkedOfferCount: 1,
            createdAt: now.toISOString(),
            updatedAt: now.toISOString(),
          };
          state.canonicalProducts.unshift(newProd);
          catalogProductId = newProd.id;
        }
      }

      // Preserva slug publicado imutável!
      const slug = existingPub ? existingPub.slug : draft.payload.slug;
      const nextPublicVersion = existingPub ? existingPub.publicVersion + 1 : 1;
      const nowIso = now.toISOString();

      const publishedOffer: PublishedOfferRecord = {
        id: publicId,
        slug,
        catalogProductId,
        draftId: draft.id,
        publicVersion: nextPublicVersion,
        status: "published",
        archivedAt: null,
        publishedAt: existingPub?.publishedAt ?? nowIso,
        verifiedAt: draft.lastReview.verifiedAt,
        expiresAt: draft.payload.expiresAt,
        updatedAt: nowIso,
        payload: { ...(preparedPayload ?? draft.payload), slug },
      };

      if (existingPubIdx !== -1) {
        state.publishedOffers[existingPubIdx] = publishedOffer;
      } else {
        state.publishedOffers.unshift(publishedOffer);
      }

      // Atualiza contagem de ofertas vinculadas no produto canônico
      const prodIdx = state.canonicalProducts.findIndex((p) => p.id === catalogProductId);
      if (prodIdx !== -1) {
        const linkedCount = state.publishedOffers.filter(
          (o) => o.catalogProductId === catalogProductId && o.status !== "archived",
        ).length;
        state.canonicalProducts[prodIdx] = {
          ...state.canonicalProducts[prodIdx],
          linkedOfferCount: linkedCount,
          updatedAt: nowIso,
        };
      }

      const updatedDraft: OfferDraftRecord = {
        ...draft,
        publicId,
        catalogProductId,
        basePublicVersion: nextPublicVersion,
        status: "published",
        payload: { ...draft.payload, slug },
        updatedBy: operator.userId ?? draft.updatedBy,
        updatedAt: nowIso,
      };
      state.drafts[draftIdx] = updatedDraft;

      appendAuditEvent(state, operator, {
        entityType: "offer",
        entityId: publicId,
        action: existingPub ? "republished" : "published",
        reason: existingPub ? "Nova versão publicada" : "Oferta publicada na vitrine",
        draftVersion: updatedDraft.version,
        publicVersion: nextPublicVersion,
        diff: {
          slug,
          currentPrice: publishedOffer.payload.currentPrice,
          storeId: publishedOffer.payload.storeId,
        },
      });

      const response = { offer: publishedOffer, draft: updatedDraft };
      state.idempotency[idemKey] = {
        payloadHash,
        response,
        createdAt: nowIso,
      };
      return { kind: "ok" as const, data: response };
    });

    return outcome;
  } catch (error) {
    return handleAdminError(error);
  }
}

export async function pauseOrArchiveOffersOp(input: {
  readonly offerIds: readonly string[];
  readonly archive: boolean;
  readonly reason: string;
}): Promise<AdminActionResult<{ readonly updatedIds: readonly string[] }>> {
  try {
    const operator = await requireAdminOperator("owner");
    if (input.offerIds.length === 0) {
      return { kind: "validation", message: "Selecione pelo menos uma oferta." };
    }
    const updatedIds = await mutateOperationsState((state) => {
      const changed: string[] = [];
      const nowIso = new Date().toISOString();
      for (const id of input.offerIds) {
        const idx = state.publishedOffers.findIndex((o) => o.id === id);
        if (idx === -1) continue;
        const existing = state.publishedOffers[idx];
        const nextVersion = existing.publicVersion + 1;
        state.publishedOffers[idx] = {
          ...existing,
          status: input.archive ? "archived" : "paused",
          archivedAt: input.archive ? nowIso : existing.archivedAt,
          publicVersion: nextVersion,
          updatedAt: nowIso,
        };
        changed.push(id);
        appendAuditEvent(state, operator, {
          entityType: "offer",
          entityId: id,
          action: input.archive ? "archived" : "paused",
          reason:
            input.reason || (input.archive ? "Arquivada pelo operador" : "Pausada pelo operador"),
          publicVersion: nextVersion,
        });
      }
      return changed;
    });
    return { kind: "ok", data: { updatedIds } };
  } catch (error) {
    return handleAdminError(error);
  }
}

/**
 * Atualização rápida de preço/disponibilidade direto na listagem:
 * cria ou atualiza rascunho e mantém a versão pública segura até conferência!
 */
export async function quickUpdateOfferPriceOp(input: {
  readonly publicOfferId: string;
  readonly newPrice: number;
  readonly newOriginalPrice?: number | null;
  readonly available?: boolean;
}): Promise<AdminActionResult<OfferDraftRecord>> {
  try {
    const operator = await requireAdminOperator("editor");
    if (!Number.isFinite(input.newPrice) || input.newPrice < 0) {
      return { kind: "validation", message: "Informe um preço válido." };
    }
    const draftResult = await openEditDraftForPublishedOfferOp(input.publicOfferId);
    if (draftResult.kind !== "ok") return draftResult;

    return saveOfferDraftOp({
      id: draftResult.data.id,
      expectedVersion: draftResult.data.version,
      payload: {
        currentPrice: input.newPrice,
        ...(input.newOriginalPrice !== undefined ? { originalPrice: input.newOriginalPrice } : {}),
        ...(input.available !== undefined ? { available: input.available } : {}),
      },
    });
  } catch (error) {
    return handleAdminError(error);
  }
}

export async function saveAdminCouponOp(input: {
  readonly requestId?: string;
  readonly id?: string;
  readonly expectedVersion?: number;
  readonly expectedPublicVersion?: number;
  readonly permissionReference?: string;
  readonly storeId: string;
  readonly title: string;
  readonly description: string;
  readonly code: string;
  readonly isAutomaticOffer: boolean;
  readonly discountType: "percentage" | "fixed" | "shipping" | "special";
  readonly discountValue: number;
  readonly minimumPurchase: number | null;
  readonly expiresAt: string;
  readonly terms: string;
  readonly destinationUrl: string;
  readonly sourceUrl: string;
  readonly status?: "draft" | "published" | "paused" | "archived";
  readonly markValidatedNow?: boolean;
}): Promise<AdminActionResult<AdminCouponRecord>> {
  try {
    const requiredRole = input.status === "published" ? "owner" : "editor";
    const operator = await requireAdminOperator(requiredRole);
    const isCreate = !input.id?.trim();
    const requestId = input.requestId?.trim();
    if (isCreate && (!requestId || requestId.length < 8 || requestId.length > 120)) {
      return {
        kind: "validation",
        message: "Atualize o formulário antes de criar o cupom e tente novamente.",
      };
    }
    const idempotencyKey = isCreate ? `${operator.userId}:coupon:create:${requestId}` : null;
    const idempotencyPayloadHash = hashPayload({ ...input, requestId });

    if (!input.title.trim() || !input.storeId.trim()) {
      return { kind: "validation", message: "Informe título e loja do cupom." };
    }
    if (!input.isAutomaticOffer && !input.code.trim()) {
      return {
        kind: "validation",
        message: "Informe o código promocional ou marque como benefício automático sem código.",
      };
    }
    if (
      (input.discountType === "percentage" || input.discountType === "fixed") &&
      input.discountValue <= 0
    ) {
      return { kind: "validation", message: "Informe um valor de desconto maior que zero." };
    }
    if (input.discountType === "percentage" && input.discountValue > 100) {
      return { kind: "validation", message: "O desconto percentual não pode ultrapassar 100%." };
    }
    if (input.status === "published") {
      const exp = Date.parse(input.expiresAt);
      if (!Number.isFinite(exp) || exp <= Date.now()) {
        return { kind: "validation", message: "Para publicar um cupom, informe validade futura." };
      }
      if (!isSafeHttpsUrl(input.destinationUrl) || !isSafeHttpsUrl(input.sourceUrl)) {
        return { kind: "validation", message: "URLs de origem e destino precisam usar HTTPS." };
      }
    }

    const outcome = await mutateOperationsState((state) => {
      state.idempotency ??= {};
      if (idempotencyKey) {
        const previous = state.idempotency[idempotencyKey];
        if (previous) {
          if (previous.payloadHash !== idempotencyPayloadHash) {
            appendAuditEvent(state, operator, {
              entityType: "coupon",
              entityId: "creation-request",
              action: "coupon_create_conflict",
              reason: "requestId reutilizado com conteúdo divergente; nenhum cupom novo criado.",
            });
            return {
              kind: "conflict" as const,
              message:
                "Esta solicitação já foi usada com outro conteúdo. Recarregue os cupons e confira se o cadastro anterior foi salvo.",
            };
          }
          appendAuditEvent(state, operator, {
            entityType: "coupon",
            entityId: "creation-request",
            action: "coupon_create_replayed",
            reason: "Retentativa idempotente; resposta original devolvida.",
          });
          return {
            kind: "saved" as const,
            coupon: previous.response.coupon as unknown as AdminCouponRecord,
          };
        }
      }

      const nowIso = new Date().toISOString();
      const existingIdx = input.id ? state.coupons.findIndex((c) => c.id === input.id) : -1;
      const live = existingIdx !== -1 ? state.coupons[existingIdx] : null;
      const pendingIndex = state.couponDrafts?.findIndex((c) => c.id === input.id) ?? -1;
      const existing = pendingIndex >= 0 ? state.couponDrafts![pendingIndex] : live;
      if (existing && input.expectedVersion !== existing.publicVersion) {
        appendAuditEvent(state, operator, {
          entityType: "coupon",
          entityId: "draft-version",
          action: "coupon_edit_conflict",
          reason: "Conflito de versão do rascunho; edição existente preservada.",
        });
        return {
          kind: "conflict" as const,
          message: "O cupom mudou em outra sessão. Reabra o cadastro antes de salvar.",
        };
      }
      if (live?.status === "published" && input.expectedPublicVersion !== live.publicVersion) {
        appendAuditEvent(state, operator, {
          entityType: "coupon",
          entityId: "public-version",
          action: "coupon_public_version_conflict",
          reason: "Conflito de versão pública; publicação existente preservada.",
        });
        return {
          kind: "conflict" as const,
          message: "A versão pública do cupom mudou. Recarregue para comparar.",
        };
      }
      if (
        input.status === "published" &&
        (!input.markValidatedNow || !input.permissionReference?.trim())
      )
        throw new Error(
          "Confirme as condições desta versão e registre a permissão de uso antes de publicar o cupom.",
        );

      const commercialChanged =
        !existing ||
        [
          "storeId",
          "title",
          "description",
          "code",
          "isAutomaticOffer",
          "discountType",
          "discountValue",
          "minimumPurchase",
          "expiresAt",
          "terms",
          "destinationUrl",
          "sourceUrl",
          "permissionReference",
        ].some(
          (key) =>
            JSON.stringify(existing[key as keyof AdminCouponRecord]) !==
            JSON.stringify(input[key as keyof typeof input]),
        );
      const store = state.stores.find((s) => s.id === input.storeId);
      if (
        !store ||
        (Boolean(input.sourceUrl) && !matchesStoreUrl(input.sourceUrl, store.domains)) ||
        (Boolean(input.destinationUrl) && !matchesStoreUrl(input.destinationUrl, store.domains))
      )
        throw new Error("Os links do cupom precisam corresponder à loja selecionada.");
      const nextValidation = input.markValidatedNow
        ? nowIso
        : commercialChanged
          ? null
          : (existing?.validatedAt ?? null);
      if (
        input.status === "published" &&
        (!store.active || !nextValidation || (!input.isAutomaticOffer && !input.code.trim()))
      )
        throw new Error("Confirme novamente as condições e o código antes de publicar este cupom.");
      const baseRecord: AdminCouponRecord = {
        permissionReference:
          input.permissionReference?.trim() ?? existing?.permissionReference ?? "",
        id: existing?.id ?? `cpn_${randomUUID().slice(0, 10)}`,
        slug: existing?.slug ?? `${buildSlugFromTitle(input.title)}-${randomUUID().slice(0, 4)}`,
        storeId: input.storeId,
        title: input.title.trim(),
        description: input.description.trim(),
        code: input.isAutomaticOffer ? "" : normalizeCouponCode(input.code),
        isAutomaticOffer: input.isAutomaticOffer,
        discountType: input.discountType,
        discountValue:
          input.discountType === "shipping" || input.discountType === "special"
            ? 0
            : input.discountValue,
        minimumPurchase: input.minimumPurchase,
        expiresAt: input.expiresAt,
        // Nunca marca um cupom como testado automaticamente só por ter código!
        validatedAt: nextValidation,
        terms: input.terms.trim(),
        destinationUrl: input.destinationUrl.trim(),
        sourceUrl: input.sourceUrl.trim(),
        status: input.status ?? existing?.status ?? "draft",
        publicVersion: (existing?.publicVersion ?? 0) + 1,
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };
      const record: AdminCouponRecord = {
        ...baseRecord,
        validationSnapshot: input.markValidatedNow
          ? createCouponValidationSnapshot(baseRecord)
          : commercialChanged
            ? null
            : (existing?.validationSnapshot ?? null),
      };
      if (record.status === "published" && !hasCurrentCouponValidation(record))
        throw new Error("Confira novamente as condições desta versão antes de publicar o cupom.");

      const hasDuplicateIdentity = [...state.coupons, ...(state.couponDrafts ?? [])].some(
        (coupon) => coupon.id !== record.id && hasSameCouponCommercialIdentity(coupon, record),
      );
      if (hasDuplicateIdentity) {
        return {
          kind: "conflict" as const,
          message:
            "Já existe um cupom com a mesma loja, código, validade e condições. Reabra o cadastro existente para editar em vez de criar outro.",
        };
      }

      if (live?.status === "published" && record.status === "draft") {
        state.couponDrafts ??= [];
        if (pendingIndex >= 0) state.couponDrafts[pendingIndex] = record;
        else state.couponDrafts.unshift(record);
      } else {
        if (existingIdx !== -1) state.coupons[existingIdx] = record;
        else state.coupons.unshift(record);
        if (pendingIndex >= 0) state.couponDrafts!.splice(pendingIndex, 1);
      }

      appendAuditEvent(state, operator, {
        entityType: "coupon",
        entityId: record.id,
        action: existing ? "coupon_updated" : "coupon_created",
        reason: `Status: ${record.status}${input.markValidatedNow ? " · conferido manualmente" : ""}`,
        publicVersion: record.publicVersion,
      });
      if (idempotencyKey) {
        state.idempotency[idempotencyKey] = {
          payloadHash: idempotencyPayloadHash,
          response: { coupon: record },
          createdAt: nowIso,
        };
      }
      return { kind: "saved" as const, coupon: record };
    });

    if (outcome.kind === "conflict") throw new AdminConflictError(outcome.message);
    return { kind: "ok", data: outcome.coupon };
  } catch (error) {
    return handleAdminError(error);
  }
}

export async function saveStoreOrCategoryOp(
  input:
    | { readonly kind: "store"; readonly store: AdminStoreRecord }
    | { readonly kind: "category"; readonly category: AdminCategoryRecord },
): Promise<AdminActionResult<{ readonly id: string }>> {
  try {
    const operator = await requireAdminOperator("owner");
    if (input.kind === "store") {
      const s = input.store;
      if (
        !s.domains.length ||
        [...s.domains, ...(s.affiliateDomains ?? [])].some(
          (d) => !/^[a-z0-9]+(?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(d),
        ) ||
        !matchesStoreUrl(s.externalUrl, s.domains)
      )
        return {
          kind: "validation",
          message: "Informe domínios válidos e uma página oficial correspondente à loja.",
        };
      if (s.extractionAllowed && !s.permissionReference?.trim())
        return {
          kind: "validation",
          message: "Registre a autorização da fonte antes de habilitar extração automática.",
        };
    }
    const id = await mutateOperationsState((state) => {
      if (input.kind === "store") {
        const s = input.store;
        const idx = state.stores.findIndex((item) => item.id === s.id);
        if (idx !== -1) state.stores[idx] = s;
        else state.stores.push(s);
        appendAuditEvent(state, operator, {
          entityType: "store",
          entityId: s.id,
          action: idx !== -1 ? "store_updated" : "store_created",
          reason: `${s.name} · ativa=${s.active} · extração=${s.extractionAllowed}`,
        });
        return s.id;
      }
      const c = input.category;
      const idx = state.categories.findIndex((item) => item.id === c.id);
      if (idx !== -1) state.categories[idx] = c;
      else state.categories.push(c);
      appendAuditEvent(state, operator, {
        entityType: "category",
        entityId: c.id,
        action: idx !== -1 ? "category_updated" : "category_created",
        reason: `${c.label} · ativa=${c.active}`,
      });
      return c.id;
    });
    return { kind: "ok", data: { id } };
  } catch (error) {
    return handleAdminError(error);
  }
}

export async function uploadAdminMediaOp(input: {
  readonly draftId?: string | null;
  readonly base64Data: string;
  readonly declaredMimeType?: string;
  readonly altText?: string;
}): Promise<AdminActionResult<CatalogMediaRecord>> {
  try {
    const operator = await requireAdminOperator("editor");
    const validated = validateUploadedImageBase64({
      base64Data: input.base64Data,
      declaredMimeType: input.declaredMimeType,
    });
    if (!validated.ok) {
      return { kind: "validation", message: validated.message };
    }

    const mediaId = `med_${randomUUID().slice(0, 12)}`;
    const stored = await storePrivateEditorialImage(mediaId, validated, operator);
    const record = await mutateOperationsState((state) => {
      const media: CatalogMediaRecord = {
        id: mediaId,
        ...stored,
        draftId: input.draftId ?? null,
        fileName: validated.generatedFileName,
        mimeType: validated.mimeType,
        byteSize: validated.byteSize,
        dataUrlOrPublicUrl: stored.dataUrlOrPublicUrl,
        altText: (input.altText ?? "").trim(),
        sourceOrigin: "upload",
        licenseConfirmed: false,
        uploadedBy: operator.userId ?? "local-operator",
        createdAt: new Date().toISOString(),
      };
      state.media.unshift(media);
      appendAuditEvent(state, operator, {
        entityType: "media",
        entityId: media.id,
        action: "media_uploaded",
        reason: `${media.mimeType} · ${Math.round(media.byteSize / 1024)} KB`,
      });
      return media;
    });

    return { kind: "ok", data: record };
  } catch (error) {
    return handleAdminError(error);
  }
}

export async function testAiConnectionOp(
  providerId?: AiProviderId,
  fetcher: typeof fetch = fetch,
): Promise<AdminActionResult<AiConnectionTestResult>> {
  try {
    await requireAdminOperator("owner");
    const state = await readOperationsState();
    const aiOverrides = await loadAiRuntimeOverrides(state);
    const status = getAiEnrichmentStatus(aiOverrides);
    const targetEntry = providerId
      ? status.catalog.find((entry) => entry.id === providerId)
      : status.catalog.find((entry) => entry.id === status.provider);
    if (!targetEntry?.configured) {
      return {
        kind: "validation",
        message: "Provedor não configurado no servidor.",
      };
    }
    const targetTier = targetEntry?.tier ?? status.tier;
    const maximumCostUsd = estimateAiCallReservationUsd(
      targetTier,
      targetEntry.defaultModel,
      128,
      32,
      targetEntry,
    );
    if (maximumCostUsd === null) {
      return {
        kind: "validation",
        message: "Configure as tarifas do modelo na página de integrações antes de testar.",
      };
    }
    if (!(await reserveAiCall(maximumCostUsd)))
      return {
        kind: "validation",
        message: "IA desativada ou orçamento insuficiente para o teste de conexão.",
      };
    const result = await testAiProviderConnection(fetcher, providerId, aiOverrides);
    const runtimeRecord = result.provider
      ? getRuntimeAiHealthSnapshot()[result.provider]
      : undefined;
    if (runtimeRecord) {
      try {
        await mutateOperationsState((curState) => {
          curState.aiHealthChecks = {
            ...(curState.aiHealthChecks ?? {}),
            [runtimeRecord.provider]: runtimeRecord,
          };
        });
      } catch {
        // Persistência local é melhor-esforço; o estado em memória já foi atualizado.
      }
    }
    return { kind: "ok", data: result };
  } catch (error) {
    return handleAdminError(error);
  }
}

export async function saveAiProviderConfigOp(input: {
  readonly providerId: AiProviderId;
  readonly apiKey?: string;
  readonly baseUrl?: string;
  readonly model?: string;
  readonly pricingMode?: AiProviderPricingMode;
  readonly inputPricePerMillionUsd?: string;
  readonly outputPricePerMillionUsd?: string;
  readonly setAsActive?: boolean;
}): Promise<
  AdminActionResult<{
    readonly aiStatus: AiEnrichmentStatus;
    readonly message: string;
  }>
> {
  try {
    const operator = await requireAdminOperator("owner");
    const isUrlProvider = input.providerId === "ollama" || input.providerId === "custom";
    const keyFilePath = getLocalAiSecretsKeyPath();

    const modelCheck = validateProviderModelInput(input.model ?? "");
    if (!modelCheck.ok) {
      return { kind: "validation", message: modelCheck.message };
    }

    const rawApiKey = (input.apiKey ?? "").trim();
    const rawBaseUrl = (input.baseUrl ?? "").trim();

    let validatedApiKey: string | null = null;
    if (rawApiKey.length > 0) {
      const apiKeyCheck = validateProviderApiKeyInput(rawApiKey);
      if (!apiKeyCheck.ok) {
        return { kind: "validation", message: apiKeyCheck.message };
      }
      validatedApiKey = apiKeyCheck.value;
    }

    let validatedBaseUrl: string | null = null;
    if (isUrlProvider && rawBaseUrl.length > 0) {
      const urlCheck = validateProviderBaseUrlInput(input.providerId, rawBaseUrl);
      if (!urlCheck.ok) {
        return { kind: "validation", message: urlCheck.message };
      }
      validatedBaseUrl = urlCheck.value;
    }

    const currentSnapshot = await readOperationsState();
    const existingPanel = currentSnapshot.aiConfig?.providers?.[input.providerId];
    const currentOverrides = await loadAiRuntimeOverrides(currentSnapshot);
    const currentStatus = getAiEnrichmentStatus(currentOverrides);
    const existingCatalogEntry = currentStatus.catalog.find((p) => p.id === input.providerId);
    const effectiveModel = modelCheck.value || existingCatalogEntry?.defaultModel || "";
    const pricingMode =
      input.pricingMode ??
      existingPanel?.pricingMode ??
      (existingCatalogEntry?.tier === "paid" ? "paid" : "free");
    const canReuseExistingPrices = existingPanel?.model === effectiveModel;
    const pricingCheck = validateAiProviderPricingInput({
      providerId: input.providerId,
      model: effectiveModel,
      pricingMode,
      inputPricePerMillionUsd:
        input.inputPricePerMillionUsd ??
        (canReuseExistingPrices && existingPanel?.inputPricePerMillionUsd !== undefined
          ? String(existingPanel.inputPricePerMillionUsd)
          : ""),
      outputPricePerMillionUsd:
        input.outputPricePerMillionUsd ??
        (canReuseExistingPrices && existingPanel?.outputPricePerMillionUsd !== undefined
          ? String(existingPanel.outputPricePerMillionUsd)
          : ""),
    });
    if (!pricingCheck.ok) {
      return { kind: "validation", message: pricingCheck.message };
    }

    if (
      !isUrlProvider &&
      !validatedApiKey &&
      !existingPanel?.encryptedApiKey &&
      !existingCatalogEntry?.configured
    ) {
      return {
        kind: "validation",
        message: "Informe uma chave de API válida para salvar este provedor.",
      };
    }

    if (
      isUrlProvider &&
      !validatedBaseUrl &&
      !existingPanel?.encryptedBaseUrl &&
      !existingCatalogEntry?.configured
    ) {
      return {
        kind: "validation",
        message:
          input.providerId === "ollama"
            ? "Informe a URL local do Ollama / LM Studio (ex.: http://127.0.0.1:11434/v1)."
            : "Informe a URL base HTTPS do endpoint compatível com OpenAI.",
      };
    }

    const encryptedApiKey = validatedApiKey
      ? await encryptAiSecret(validatedApiKey, keyFilePath)
      : (existingPanel?.encryptedApiKey ?? null);
    const encryptedBaseUrl = validatedBaseUrl
      ? await encryptAiSecret(validatedBaseUrl, keyFilePath)
      : (existingPanel?.encryptedBaseUrl ?? null);

    const nowIso = new Date().toISOString();
    const nextEntry: PersistedAiProviderConfig = {
      encryptedApiKey,
      encryptedBaseUrl,
      model: effectiveModel || null,
      pricingMode: pricingCheck.pricingMode,
      inputPricePerMillionUsd: pricingCheck.inputPricePerMillionUsd,
      outputPricePerMillionUsd: pricingCheck.outputPricePerMillionUsd,
      updatedAt: nowIso,
    };

    const updatedState = await mutateOperationsState((state) => {
      const nextProviders = {
        ...(state.aiConfig?.providers ?? {}),
        [input.providerId]: nextEntry,
      };
      state.aiConfig = {
        ...(state.aiConfig ?? {}),
        activeProvider: input.setAsActive
          ? input.providerId
          : (state.aiConfig?.activeProvider ?? null),
        providers: nextProviders,
        updatedAt: nowIso,
      };
      if (state.aiHealthChecks && input.providerId in state.aiHealthChecks) {
        const nextHealth = { ...state.aiHealthChecks };
        delete nextHealth[input.providerId];
        state.aiHealthChecks = nextHealth;
      }
      const changedParts = [
        validatedApiKey ? "chave atualizada" : null,
        validatedBaseUrl ? "endpoint atualizado" : null,
        modelCheck.value ? `modelo=${modelCheck.value}` : "modelo padrão",
        `custo=${pricingCheck.pricingMode ?? "local"}`,
        input.setAsActive ? "selecionado como provedor ativo" : null,
      ].filter(Boolean);
      appendAuditEvent(state, operator, {
        entityType: "ai",
        entityId: input.providerId,
        action: "ai_provider_config_saved",
        reason: `Configuração do provedor atualizada no painel (${changedParts.join(", ")})`,
      });
      return state;
    });

    clearRuntimeAiHealthForProvider(input.providerId);
    const nextOverrides = await loadAiRuntimeOverrides(updatedState);
    const aiStatus = getAiEnrichmentStatus(nextOverrides);
    return {
      kind: "ok",
      data: {
        aiStatus,
        message: validatedApiKey
          ? "Chave salva com criptografia no servidor. O valor não é reenviado ao navegador."
          : "Configuração do provedor atualizada no servidor.",
      },
    };
  } catch (error) {
    return handleAdminError(error);
  }
}

export async function clearAiProviderConfigOp(providerId: AiProviderId): Promise<
  AdminActionResult<{
    readonly aiStatus: AiEnrichmentStatus;
    readonly message: string;
  }>
> {
  try {
    const operator = await requireAdminOperator("owner");
    const nowIso = new Date().toISOString();

    const updatedState = await mutateOperationsState((state) => {
      const nextProviders = { ...(state.aiConfig?.providers ?? {}) };
      delete nextProviders[providerId];
      const nextActive =
        state.aiConfig?.activeProvider === providerId
          ? "auto"
          : (state.aiConfig?.activeProvider ?? null);
      state.aiConfig = {
        ...(state.aiConfig ?? {}),
        activeProvider: nextActive,
        providers: nextProviders,
        updatedAt: nowIso,
      };
      if (state.aiHealthChecks && providerId in state.aiHealthChecks) {
        const nextHealth = { ...state.aiHealthChecks };
        delete nextHealth[providerId];
        state.aiHealthChecks = nextHealth;
      }
      appendAuditEvent(state, operator, {
        entityType: "ai",
        entityId: providerId,
        action: "ai_provider_config_cleared",
        reason: "Credencial salva no painel removida pelo gestor",
      });
      return state;
    });

    clearRuntimeAiHealthForProvider(providerId);
    const nextOverrides = await loadAiRuntimeOverrides(updatedState);
    const aiStatus = getAiEnrichmentStatus(nextOverrides);
    return {
      kind: "ok",
      data: {
        aiStatus,
        message: "Configuração do provedor removida do painel.",
      },
    };
  } catch (error) {
    return handleAdminError(error);
  }
}

export async function saveAiGlobalSettingsOp(input: {
  readonly activeProvider?: AiProviderId | "auto";
  readonly enabled?: boolean;
}): Promise<
  AdminActionResult<{
    readonly aiStatus: AiEnrichmentStatus;
    readonly message: string;
  }>
> {
  try {
    const operator = await requireAdminOperator("owner");
    const nowIso = new Date().toISOString();

    const currentSnapshot = await readOperationsState();
    const previewConfig = {
      ...(currentSnapshot.aiConfig ?? {}),
      ...(input.activeProvider !== undefined ? { activeProvider: input.activeProvider } : {}),
      ...(input.enabled !== undefined ? { enabled: input.enabled } : {}),
    };
    const previewOverrides = await resolveAiRuntimeOverrides(
      previewConfig,
      getLocalAiSecretsKeyPath(),
    );
    const previewStatus = getAiEnrichmentStatus(previewOverrides);

    if (input.enabled === true && !previewStatus.available) {
      return {
        kind: "validation",
        message:
          "Configure ao menos um provedor correspondente antes de ativar o enriquecimento por IA.",
      };
    }

    const activePricing = previewStatus.catalog.find(
      (provider) => provider.id === previewStatus.provider,
    );
    if (
      input.enabled === true &&
      previewStatus.tier === "paid" &&
      !activePricing?.pricingConfigured
    ) {
      return {
        kind: "validation",
        message: "Informe as tarifas oficiais do modelo pago antes de ativar o enriquecimento.",
      };
    }

    const updatedState = await mutateOperationsState((state) => {
      state.aiConfig = {
        ...(state.aiConfig ?? {}),
        ...(input.activeProvider !== undefined ? { activeProvider: input.activeProvider } : {}),
        ...(input.enabled !== undefined ? { enabled: input.enabled } : {}),
        updatedAt: nowIso,
      };
      const changes = [
        input.activeProvider !== undefined ? `provedor=${input.activeProvider}` : null,
        input.enabled !== undefined ? `ativo=${input.enabled}` : null,
      ].filter(Boolean);
      appendAuditEvent(state, operator, {
        entityType: "ai",
        entityId: "ai-settings",
        action: "ai_settings_updated",
        reason: `Preferências de IA atualizadas no painel (${changes.join(", ")})`,
      });
      return state;
    });

    const nextOverrides = await loadAiRuntimeOverrides(updatedState);
    const aiStatus = getAiEnrichmentStatus(nextOverrides);
    return {
      kind: "ok",
      data: {
        aiStatus,
        message:
          input.enabled === true
            ? "Enriquecimento por IA ativado no painel."
            : input.enabled === false
              ? "Enriquecimento por IA pausado no painel."
              : "Provedor selecionado atualizado no painel.",
      },
    };
  } catch (error) {
    return handleAdminError(error);
  }
}

export function getPublicVisibilityMap(state: LocalOperationsState) {
  const storesMap = new Map(state.stores.map((s) => [s.id, s]));
  const catsMap = new Map(state.categories.map((c) => [c.id, c]));
  return new Map(
    state.publishedOffers.map((offer) => [
      offer.id,
      diagnosePublicVisibility(offer, {
        storeActive: storesMap.get(offer.payload.storeId)?.active,
        categoryActive: catsMap.get(offer.payload.categoryId)?.active,
      }),
    ]),
  );
}

export async function saveOperatingCostsOp(
  costs: import("@/domain/admin/types").OperatingCostSettings,
): Promise<AdminActionResult<import("@/domain/admin/types").OperatingCostSettings>> {
  try {
    const operator = await requireAdminOperator("owner");
    await mutateOperationsState((state) => {
      state.operatingCosts = costs;
      appendAuditEvent(state, operator, {
        entityType: "settings",
        entityId: "operating-costs",
        action: "cost_settings_updated",
        reason: "Parâmetros informados para estimativas operacionais",
      });
    });
    return { kind: "ok", data: costs };
  } catch (error) {
    return handleAdminError(error);
  }
}

export async function saveWorkspaceSettingsOp(
  rawSettings: AdminWorkspaceSettings,
): Promise<AdminActionResult<AdminWorkspaceSettings>> {
  try {
    const operator = await requireAdminOperator("owner");
    const parsed = adminWorkspaceSettingsSchema.safeParse(rawSettings);
    if (!parsed.success) {
      return {
        kind: "validation",
        message: parsed.error.issues[0]?.message ?? "Configurações inválidas.",
      };
    }

    const validated = parsed.data;
    const outcome = await mutateOperationsState((state) => {
      const currentSourceRegistry = normalizeWorkspaceSettings(
        state.workspaceSettings,
      ).sourceRegistry;
      const knownConnections = new Map(
        currentSourceRegistry.sources.flatMap((source) =>
          source.capabilities.map((entry) => [
            source.sourceId + "|" + entry.capability,
            entry.connection,
          ]),
        ),
      );
      const connectionChangedByClient = validated.sourceRegistry.sources.some((source) =>
        source.capabilities.some((entry) => {
          const key = source.sourceId + "|" + entry.capability;
          const previousConnection = knownConnections.get(key);
          return previousConnection === undefined
            ? entry.connection !== "not_tested"
            : entry.connection !== previousConnection;
        }),
      );
      if (connectionChangedByClient) {
        return {
          kind: "validation" as const,
          message:
            "O resultado de conexão só pode ser alterado por um teste executado no servidor.",
        };
      }

      if (
        validated.editorial.defaultStoreId &&
        !state.stores.some((store) => store.id === validated.editorial.defaultStoreId)
      ) {
        return {
          kind: "validation" as const,
          message: "A loja padrão selecionada não foi encontrada no catálogo.",
        };
      }
      if (
        validated.editorial.defaultCategoryId &&
        !state.categories.some((cat) => cat.id === validated.editorial.defaultCategoryId)
      ) {
        return {
          kind: "validation" as const,
          message: "A categoria padrão selecionada não foi encontrada no catálogo.",
        };
      }

      state.workspaceSettings = validated;
      appendAuditEvent(state, operator, {
        entityType: "settings",
        entityId: "workspace-settings",
        action: "workspace_settings_updated",
        reason: `Revisão=${validated.editorial.defaultReviewWindowDays}d · Validade=${validated.editorial.defaultOfferExpiryDays}d · Tipo=${validated.editorial.defaultProductType} · Marca SEO=${validated.distribution.seoBrandSuffix}`,
      });
      return { kind: "ok" as const, data: validated };
    });

    return outcome;
  } catch (error) {
    return handleAdminError(error);
  }
}
