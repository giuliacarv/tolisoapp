/**
 * ORQUESTRADOR MODULAR DO PIPELINE DE EXTRAÇÃO E ENRIQUECIMENTO
 * ---------------------------------------------------------------------------
 * Pipeline determinístico-first com parada antecipada, respeito absoluto a
 * campos travados por humanos, detecção de duplicidades, detecção de conflitos
 * entre texto colado e página extraída, e camada opcional de IA estritamente
 * limitada a campos editoriais (nunca altera preço/estoque/validade).
 */

import { isSafeHttpsUrl } from "@/domain/catalog-links";
import { brlToCents, formatCentsBRL } from "@/domain/admin/pricing";
import type {
  AdminCategoryRecord,
  AdminStoreRecord,
  DuplicateMatch,
  FieldConflict,
  FieldConflictCandidate,
  FieldProvenanceEntry,
  FieldProvenanceSource,
  OfferDraftPayload,
} from "@/domain/admin/types";
import {
  detectDuplicates,
  type DuplicateSearchCorpus,
} from "@/domain/extraction/duplicate-detector";
import { parseCaptureInput, type ParsedOpportunitySeed } from "@/domain/extraction/text-parser";
import {
  classifyAndCanonicalizeUrl,
  type UrlClassification,
} from "@/domain/extraction/url-classifier";
import {
  getAiEnrichmentStatus,
  runOptionalAiEnrichment,
  type AiUsageRecord,
  type AiUsageTracker,
} from "./ai-enrichment.server";
import type { AiRuntimeConfigOverrides } from "./ai-secrets.server";
import {
  extractStructuredMetadataFromHtml,
  type HtmlExtractionResult,
} from "./html-extractor.server";
import { tryOfficialApiExtraction } from "./official-apis.server";
import { safeFetchDocument, type DnsLookupFn } from "./url-security.server";

export type ExtractionPipelineStatus =
  | "ready_for_review"
  | "partial"
  | "duplicate_detected"
  | "failed";

export interface ExtractionPipelineOptions {
  readonly useAi?: boolean;
  readonly forceFetch?: boolean;
  readonly fetchTimeoutMs?: number;
  readonly fetchMaxBytes?: number;
  readonly fetchMaxRedirects?: number;
}

export interface ExtractionPipelineInput {
  readonly rawInput?: string;
  readonly url?: string | null;
  readonly seed?: ParsedOpportunitySeed;
  readonly pastedHtml?: string | null;
  readonly browserClip?: Partial<OfferDraftPayload> | null;
  readonly existingPayload?: Partial<OfferDraftPayload>;
  readonly existingProvenance?: Record<string, FieldProvenanceEntry>;
  readonly excludeDuplicateId?: string;
  readonly options?: ExtractionPipelineOptions;
}

export interface ExtractionPipelineDeps {
  readonly stores: readonly AdminStoreRecord[];
  readonly categories?: readonly AdminCategoryRecord[];
  readonly duplicateCorpus?: DuplicateSearchCorpus;
  readonly aiUsageTracker?: AiUsageTracker;
  readonly aiRuntimeOverrides?: AiRuntimeConfigOverrides;
  readonly fetcher?: typeof fetch;
  readonly aiFetcher?: typeof fetch;
  readonly dnsLookup?: DnsLookupFn;
  readonly now?: () => Date;
}

export interface ExtractionPipelineResult {
  readonly status: ExtractionPipelineStatus;
  readonly urlClassification: UrlClassification | null;
  readonly extractedPayload: Partial<OfferDraftPayload>;
  readonly fieldProvenance: Record<string, FieldProvenanceEntry>;
  readonly fieldConflicts: readonly FieldConflict[];
  readonly duplicateMatches: readonly DuplicateMatch[];
  readonly extractionMethod: string;
  readonly extractionSteps: readonly string[];
  readonly errorCode: string | null;
  readonly errorMessage: string | null;
  readonly aiUsage: AiUsageRecord | null;
  readonly aiReviewFlags: readonly string[];
}

const PRICE_CONFLICT_THRESHOLD_BRL = 0.5;

const SOURCE_PRIORITY: Record<FieldProvenanceSource, number> = {
  manual: 100,
  extracted_jsonld: 80,
  extracted_adapter: 75,
  extracted_og: 60,
  extracted_html: 40,
  catalog_reused: 35,
  extracted_text: 25,
  ai_suggested: 10,
};

function formatPriceDisplay(price: number): string {
  const cents = brlToCents(price);
  return cents !== null ? formatCentsBRL(cents) : `R$ ${price.toFixed(2)}`;
}

function isEmptyFieldValue(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === "string") return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

function isPlaceholderTitle(title: string | undefined): boolean {
  if (!title) return true;
  const trimmed = title.trim();
  return !trimmed || trimmed === "Nova oportunidade sem título";
}

function hasCoreFields(
  payload: Partial<OfferDraftPayload>,
  provenance: Record<string, FieldProvenanceEntry>,
): boolean {
  const hasName = !isPlaceholderTitle(payload.name) && provenance.name?.method !== "url:slug_hint";
  const hasPrice =
    payload.priceMode === "free" ||
    (typeof payload.currentPrice === "number" &&
      Number.isFinite(payload.currentPrice) &&
      payload.currentPrice > 0);
  const hasImage = typeof payload.imageUrl === "string" && payload.imageUrl.trim().length > 0;
  return hasName && hasPrice && hasImage;
}

function mergeConflictCandidate(
  conflicts: FieldConflict[],
  field: string,
  label: string,
  newCandidates: readonly FieldConflictCandidate[],
): void {
  const existingIdx = conflicts.findIndex((c) => c.field === field);
  if (existingIdx === -1) {
    conflicts.push({
      field,
      label,
      resolved: false,
      candidates: newCandidates,
    });
    return;
  }

  const existing = conflicts[existingIdx];
  const merged = [...existing.candidates];
  for (const cand of newCandidates) {
    const duplicate = merged.some(
      (item) => item.source === cand.source && String(item.value) === String(cand.value),
    );
    if (!duplicate) merged.push(cand);
  }
  conflicts[existingIdx] = {
    ...existing,
    candidates: merged,
  };
}

function mergeDuplicateMatches(
  primary: readonly DuplicateMatch[],
  secondary: readonly DuplicateMatch[],
): readonly DuplicateMatch[] {
  const seen = new Set<string>();
  const combined: DuplicateMatch[] = [];
  for (const match of [...primary, ...secondary]) {
    const key = `${match.entityKind}:${match.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push(match);
  }
  const priority = { exact_url: 0, exact_external_id: 1, similar_title: 2 } as const;
  return combined.sort((a, b) => priority[a.reason] - priority[b.reason]).slice(0, 6);
}

/**
 * Executa o pipeline completo de captura/extração assistida:
 * 1) Semente determinística de texto + classificação/canonicalização de URL
 * 2) Detecção de duplicidades no corpus
 * 3) Fetch HTTP seguro + extração estruturada HTML (somente se faltar campo essencial)
 * 4) Mesclagem respeitando prioridade de proveniência e travas humanas
 * 5) Detecção de conflitos entre texto colado e página extraída
 * 6) Enriquecimento opcional por IA (somente se habilitado, solicitado e dentro do orçamento)
 */
export async function runExtractionPipeline(
  input: ExtractionPipelineInput,
  deps: ExtractionPipelineDeps,
): Promise<ExtractionPipelineResult> {
  const nowIso = (deps.now ? deps.now() : new Date()).toISOString();
  const steps: string[] = [];
  const methods: string[] = [];

  const payload: Partial<OfferDraftPayload> = {
    ...(input.existingPayload ?? {}),
  };
  const fieldProvenance: Record<string, FieldProvenanceEntry> = {
    ...(input.existingProvenance ?? {}),
  };
  const fieldConflicts: FieldConflict[] = [];

  let errorCode: string | null = null;
  let errorMessage: string | null = null;
  let aiUsage: AiUsageRecord | null = null;
  let aiReviewFlags: string[] = [];

  const isHumanProtected = (field: string): boolean => {
    const prov = fieldProvenance[field];
    return Boolean(prov && (prov.humanLocked === true || prov.source === "manual"));
  };

  const applyField = <K extends keyof OfferDraftPayload>(
    key: K,
    value: OfferDraftPayload[K] | undefined | null,
    entry: Omit<FieldProvenanceEntry, "extractedAt" | "rawValue">,
    forceOverrideIfWeak = false,
  ): boolean => {
    if (value === undefined || value === null || isEmptyFieldValue(value)) return false;

    const fieldName = key as string;
    if (isHumanProtected(fieldName)) return false;

    const existingProv = fieldProvenance[fieldName];
    const currentValue = payload[key];
    const currentEmpty =
      isEmptyFieldValue(currentValue) ||
      (key === "name" && isPlaceholderTitle(currentValue as string | undefined));

    if (!currentEmpty && existingProv) {
      const existingPrio = SOURCE_PRIORITY[existingProv.source];
      const incomingPrio = SOURCE_PRIORITY[entry.source];
      const existingIsSlugHint = existingProv.method === "url:slug_hint";
      if (!existingIsSlugHint && !forceOverrideIfWeak && incomingPrio < existingPrio) {
        return false;
      }
    }

    payload[key] = value;
    const rawValue =
      typeof value === "string" || typeof value === "number" || typeof value === "boolean"
        ? value
        : Array.isArray(value)
          ? value.join(", ").slice(0, 240)
          : null;

    fieldProvenance[fieldName] = {
      ...entry,
      extractedAt: nowIso,
      rawValue,
    };
    return true;
  };

  // =========================================================================
  // PASSO 1: SEMENTE DETERMINÍSTICA DE TEXTO + CLASSIFICAÇÃO DE URL
  // =========================================================================
  const seed: ParsedOpportunitySeed | null =
    input.seed ??
    (input.rawInput?.trim()
      ? (parseCaptureInput(input.rawInput, 1)[0] ?? null)
      : input.url?.trim()
        ? (parseCaptureInput(input.url, 1)[0] ?? null)
        : null);

  const candidateUrl = input.url?.trim() || seed?.url || null;
  let urlClassification: UrlClassification | null = null;

  if (seed) {
    methods.push(`seed:${seed.inputKind}`);
    steps.push("Entrada interpretada deterministicamente sem uso de IA.");

    const isUrlOnlySeed = seed.inputKind === "single_url" || seed.inputKind === "multi_url";
    if (seed.titleHint && !isPlaceholderTitle(seed.titleHint)) {
      applyField("name", seed.titleHint, {
        source: "extracted_text",
        method: isUrlOnlySeed ? "url:slug_hint" : "text:promo_parser",
        humanLocked: false,
        accepted: true,
      });
    }

    if (seed.currentPrice !== null) {
      applyField("currentPrice", seed.currentPrice, {
        source: "extracted_text",
        method: "text:promo_parser",
        humanLocked: false,
        accepted: true,
      });
    }

    if (seed.originalPrice !== null) {
      applyField("originalPrice", seed.originalPrice, {
        source: "extracted_text",
        method: "text:promo_parser",
        humanLocked: false,
        accepted: true,
      });
    }

    if (seed.couponCodeHint) {
      applyField("couponCodeHint", seed.couponCodeHint, {
        source: "extracted_text",
        method: "text:coupon_parser",
        humanLocked: false,
        accepted: true,
      });
    }

    if (seed.couponRequired) {
      applyField("couponRequired", true, {
        source: "extracted_text",
        method: "text:coupon_parser",
        humanLocked: false,
        accepted: true,
      });
    }

    if (seed.freeShippingHint) {
      applyField("freeShipping", true, {
        source: "extracted_text",
        method: "text:shipping_parser",
        humanLocked: false,
        accepted: true,
      });
      applyField("shippingInfo", "Frete grátis mencionado no texto da oferta", {
        source: "extracted_text",
        method: "text:shipping_parser",
        humanLocked: false,
        accepted: true,
      });
    }

    if (seed.installmentsHint) {
      applyField("installmentsInfo", seed.installmentsHint, {
        source: "extracted_text",
        method: "text:installments_parser",
        humanLocked: false,
        accepted: true,
      });
    }

    if (seed.productTypeHint) {
      applyField("productType", seed.productTypeHint, {
        source: "extracted_text",
        method: "text:type_hint",
        humanLocked: false,
        accepted: true,
      });
      if (seed.productTypeHint === "free") {
        applyField("priceMode", "free", {
          source: "extracted_text",
          method: "text:type_hint",
          humanLocked: false,
          accepted: true,
        });
      }
    }

    if (seed.freeOfferKindHint) {
      applyField("freeOfferKind", seed.freeOfferKindHint, {
        source: "extracted_text",
        method: "text:type_hint",
        humanLocked: false,
        accepted: true,
      });
    }
  }

  if (candidateUrl) {
    urlClassification = classifyAndCanonicalizeUrl(candidateUrl, deps.stores);
    if (urlClassification.valid && urlClassification.normalizedUrl) {
      methods.push("url_classifier");
      steps.push(
        urlClassification.detectedStoreName
          ? `URL classificada e limpa (${urlClassification.detectedStoreName}).`
          : "URL HTTPS válida classificada e canonicalizada.",
      );

      applyField("sourceUrl", urlClassification.normalizedUrl, {
        source: "extracted_adapter",
        method: "url:classifier",
        sourceUrl: urlClassification.normalizedUrl,
        humanLocked: false,
        accepted: true,
      });

      if (urlClassification.canonicalUrl) {
        applyField("canonicalUrl", urlClassification.canonicalUrl, {
          source: "extracted_adapter",
          method: "url:canonicalizer",
          sourceUrl: urlClassification.normalizedUrl,
          humanLocked: false,
          accepted: true,
        });
        applyField("destinationUrl", urlClassification.canonicalUrl, {
          source: "extracted_adapter",
          method: "url:canonicalizer",
          sourceUrl: urlClassification.normalizedUrl,
          humanLocked: false,
          accepted: true,
        });
      }

      if (urlClassification.hasAffiliateParams) {
        applyField("affiliateUrl", urlClassification.normalizedUrl, {
          source: "extracted_adapter",
          method: "url:affiliate_detected",
          sourceUrl: urlClassification.normalizedUrl,
          humanLocked: false,
          accepted: true,
        });
      }

      if (urlClassification.detectedStoreId) {
        applyField("storeId", urlClassification.detectedStoreId, {
          source: "extracted_adapter",
          method: "url:store_domain",
          sourceUrl: urlClassification.normalizedUrl,
          humanLocked: false,
          accepted: true,
        });
      }

      if (urlClassification.externalId) {
        applyField("externalId", urlClassification.externalId, {
          source: "extracted_adapter",
          method: "url:external_id",
          sourceUrl: urlClassification.normalizedUrl,
          humanLocked: false,
          accepted: true,
        });
      }

      if (!payload.productType) {
        applyField("productType", urlClassification.inferredProductType, {
          source: "extracted_text",
          method: "url:type_heuristic",
          sourceUrl: urlClassification.normalizedUrl,
          humanLocked: false,
          accepted: true,
        });
      }

      if (urlClassification.suggestedCategoryId && !payload.categoryId) {
        applyField("categoryId", urlClassification.suggestedCategoryId, {
          source: "extracted_text",
          method: "url:category_heuristic",
          sourceUrl: urlClassification.normalizedUrl,
          humanLocked: false,
          accepted: true,
        });
      }
    } else {
      errorCode = "invalid_url";
      errorMessage = urlClassification.reason ?? "URL inválida para extração.";
      steps.push(`URL rejeitada na validação inicial: ${errorMessage}`);
    }
  }

  // =========================================================================
  // PASSO 2: DETECÇÃO DETERMINÍSTICA DE DUPLICIDADES
  // =========================================================================
  let duplicateMatches: readonly DuplicateMatch[] = [];
  if (deps.duplicateCorpus) {
    duplicateMatches = detectDuplicates(
      {
        excludeId: input.excludeDuplicateId,
        title: isPlaceholderTitle(payload.name) ? undefined : payload.name,
        canonicalUrl: payload.canonicalUrl ?? urlClassification?.canonicalUrl ?? null,
        storeId: payload.storeId ?? urlClassification?.detectedStoreId ?? null,
        externalId: payload.externalId ?? urlClassification?.externalId ?? null,
      },
      deps.duplicateCorpus,
    );
    if (duplicateMatches.length > 0) {
      steps.push(
        `${duplicateMatches.length} possível(is) duplicidade(s) ou produto(s) reutilizável(is) encontrado(s).`,
      );
    }
  }

  // =========================================================================
  // PASSO 2B: CLIP DIRETO DO NAVEGADOR (BOOKMARKLET 1 CLIQUE — DOM VIVO)
  // =========================================================================
  let capturedViaLiveSource = false;
  if (input.browserClip) {
    const clip = input.browserClip;
    methods.push("browser:bookmarklet");
    steps.push("Dados e imagens capturados diretamente da aba aberta do navegador.");

    const clipKeys = Object.keys(clip) as (keyof OfferDraftPayload)[];
    for (const key of clipKeys) {
      if (key === "gallery" || key === "highlights" || key === "imageUrl") continue;
      const val = clip[key];
      if (val === undefined || val === null || val === "") continue;
      applyField(key, val, {
        source: "extracted_adapter",
        method: "browser:bookmarklet",
        sourceUrl: urlClassification?.normalizedUrl ?? candidateUrl ?? undefined,
        humanLocked: false,
        accepted: true,
      });
    }

    if (typeof clip.imageUrl === "string" && isSafeHttpsUrl(clip.imageUrl)) {
      applyField("imageUrl", clip.imageUrl, {
        source: "extracted_adapter",
        method: "browser:bookmarklet",
        sourceUrl: urlClassification?.normalizedUrl ?? candidateUrl ?? undefined,
        humanLocked: false,
        accepted: true,
      });
    }
    if (Array.isArray(clip.gallery)) {
      const primary = payload.imageUrl?.trim() ?? "";
      const safeGallery = clip.gallery
        .filter((u): u is string => typeof u === "string" && isSafeHttpsUrl(u) && u !== primary)
        .filter((u, idx, arr) => arr.indexOf(u) === idx)
        .slice(0, 8);
      if (safeGallery.length > 0) {
        applyField("gallery", safeGallery, {
          source: "extracted_adapter",
          method: "browser:bookmarklet",
          humanLocked: false,
          accepted: true,
        });
      }
    }
    if (Array.isArray(clip.highlights) && clip.highlights.length > 0) {
      const cleanHighlights = clip.highlights
        .filter((h): h is string => typeof h === "string" && h.trim().length > 0)
        .map((h) => h.trim())
        .slice(0, 10);
      if (cleanHighlights.length > 0) {
        applyField("highlights", cleanHighlights, {
          source: "extracted_adapter",
          method: "browser:bookmarklet",
          humanLocked: false,
          accepted: true,
        });
      }
    }
    capturedViaLiveSource = true;
  }

  // =========================================================================
  // PASSO 2C: HTML RICO COLADO DA ÁREA DE TRANSFERÊNCIA (Ctrl+C / Ctrl+V)
  // =========================================================================
  let htmlResult: HtmlExtractionResult | null = null;
  if (!capturedViaLiveSource && input.pastedHtml && input.pastedHtml.trim().length > 30) {
    try {
      const baseRef =
        urlClassification?.canonicalUrl ?? urlClassification?.normalizedUrl ?? "https://localhost/";
      htmlResult = extractStructuredMetadataFromHtml(
        input.pastedHtml,
        baseRef,
        urlClassification?.detectedStoreId ?? null,
      );
      methods.push(`clipboard_html:${htmlResult.extractionMethod}`);
      steps.push("HTML colado da página interpretado localmente (imagens e preços extraídos).");

      const clipHtmlKeys = Object.keys(htmlResult.payload) as (keyof OfferDraftPayload)[];
      for (const key of clipHtmlKeys) {
        if (key === "gallery" || key === "highlights") continue;
        const val = htmlResult.payload[key];
        const prov = htmlResult.fieldProvenance[key as string];
        if (val === undefined) continue;
        applyField(key, val, {
          source: prov?.source ?? "extracted_html",
          method: `clipboard:${prov?.method ?? "html"}`,
          sourceUrl: prov?.sourceUrl ?? baseRef,
          humanLocked: false,
          accepted: true,
        });
      }
      if (htmlResult.payload.gallery?.length && !isHumanProtected("gallery")) {
        const primaryImg = payload.imageUrl?.trim() ?? "";
        const cleanGallery = htmlResult.payload.gallery
          .filter((u) => typeof u === "string" && u.trim() && u !== primaryImg)
          .slice(0, 8);
        if (cleanGallery.length > 0) {
          applyField("gallery", cleanGallery, {
            source: "extracted_html",
            method: "clipboard:gallery",
            humanLocked: false,
            accepted: true,
          });
        }
      }
      if (htmlResult.payload.highlights?.length && !isHumanProtected("highlights")) {
        applyField("highlights", htmlResult.payload.highlights.slice(0, 10), {
          source: "extracted_adapter",
          method: "clipboard:highlights",
          humanLocked: false,
          accepted: true,
        });
      }
      if (hasCoreFields(payload, fieldProvenance)) {
        capturedViaLiveSource = true;
      }
    } catch {
      steps.push("Não foi possível extrair metadados do HTML colado; seguindo pipeline normal.");
    }
  }

  // =========================================================================
  // PASSO 2D: APIS OFICIAIS GRATUITAS / AUTORIZADAS (Steam, ML Token)
  // =========================================================================
  if (
    !capturedViaLiveSource &&
    urlClassification?.valid &&
    urlClassification.extractionAllowedByStore
  ) {
    const officialResult = await tryOfficialApiExtraction(
      {
        storeId: urlClassification.detectedStoreId,
        externalId: urlClassification.externalId,
        originalUrl: urlClassification.normalizedUrl,
      },
      deps.fetcher,
      deps.dnsLookup,
    );
    if (officialResult?.matched) {
      methods.push(officialResult.method);
      steps.push(officialResult.step);
      for (const [k, v] of Object.entries(officialResult.payload)) {
        if (v === undefined) continue;
        applyField(k as keyof OfferDraftPayload, v as never, {
          source: "extracted_adapter",
          method: officialResult.method,
          sourceUrl: urlClassification.normalizedUrl ?? undefined,
          humanLocked: false,
          accepted: true,
        });
      }
      if (hasCoreFields(payload, fieldProvenance)) {
        capturedViaLiveSource = true;
      }
    }
  }

  // =========================================================================
  // PASSO 3 & 4: FETCH SEGURO + EXTRAÇÃO ESTRUTURADA HTML (COM PARADA ANTECIPADA)
  // =========================================================================
  const alreadyHasCore = capturedViaLiveSource || hasCoreFields(payload, fieldProvenance);
  const shouldFetchHtml =
    !capturedViaLiveSource &&
    Boolean(urlClassification?.valid) &&
    Boolean(urlClassification?.extractionAllowedByStore) &&
    (!alreadyHasCore || input.options?.forceFetch === true);

  if (
    !capturedViaLiveSource &&
    urlClassification?.valid &&
    !urlClassification.extractionAllowedByStore
  ) {
    errorCode = "store_extraction_disabled";
    errorMessage = urlClassification.detectedStoreName
      ? `Extração automática pelo servidor está desabilitada para ${urlClassification.detectedStoreName}. Ative a permissão e informe a referência em Configurações → Lojas, ou capture agora em 1 clique com o Bookmarklet 'Capturar no pescaoferta.com' / Ctrl+A, Ctrl+C, Ctrl+V.`
      : "Domínio não autorizado para leitura automática pelo servidor. Cadastre a loja com referência de permissão em Configurações → Lojas, ou use o Bookmarklet 'Capturar no pescaoferta.com' / Ctrl+A, Ctrl+C, Ctrl+V.";
    steps.push(errorMessage);
  } else if (urlClassification?.valid && alreadyHasCore && !input.options?.forceFetch) {
    steps.push(
      "Campos essenciais (título, preço e imagem) já preenchidos — leitura externa ignorada por parada antecipada.",
    );
  } else if (shouldFetchHtml && urlClassification?.normalizedUrl) {
    const fetchTargetUrl = urlClassification.canonicalUrl ?? urlClassification.normalizedUrl;
    const fetchResult = await safeFetchDocument(fetchTargetUrl, {
      timeoutMs: input.options?.fetchTimeoutMs,
      maxBytes: input.options?.fetchMaxBytes,
      maxRedirects: input.options?.fetchMaxRedirects,
      fetcher: deps.fetcher,
      dnsLookup: deps.dnsLookup,
    });

    if (!fetchResult.ok) {
      errorCode = fetchResult.code;
      errorMessage = fetchResult.message;
      steps.push(`Leitura externa interrompida (${fetchResult.code}): ${fetchResult.message}`);
    } else {
      steps.push(
        `HTML público obtido com segurança (${Math.round(fetchResult.bytesRead / 1024)} KB).`,
      );

      // Reclassifica URL final quando houve redirecionamento (ex.: amzn.to -> amazon.com.br/dp/...)
      if (fetchResult.finalUrl !== fetchTargetUrl) {
        const redirectedClassification = classifyAndCanonicalizeUrl(
          fetchResult.finalUrl,
          deps.stores,
        );
        if (redirectedClassification.valid) {
          urlClassification = redirectedClassification;
          steps.push(
            redirectedClassification.detectedStoreName
              ? `Redirecionamento resolvido e reclassificado (${redirectedClassification.detectedStoreName}).`
              : "URL redirecionada reclassificada após fetch seguro.",
          );

          if (redirectedClassification.canonicalUrl) {
            applyField(
              "canonicalUrl",
              redirectedClassification.canonicalUrl,
              {
                source: "extracted_adapter",
                method: "url:redirect_canonicalizer",
                sourceUrl: fetchResult.finalUrl,
                humanLocked: false,
                accepted: true,
              },
              true,
            );
            applyField(
              "destinationUrl",
              redirectedClassification.canonicalUrl,
              {
                source: "extracted_adapter",
                method: "url:redirect_canonicalizer",
                sourceUrl: fetchResult.finalUrl,
                humanLocked: false,
                accepted: true,
              },
              true,
            );
          }

          if (redirectedClassification.detectedStoreId) {
            applyField(
              "storeId",
              redirectedClassification.detectedStoreId,
              {
                source: "extracted_adapter",
                method: "url:redirect_store_domain",
                sourceUrl: fetchResult.finalUrl,
                humanLocked: false,
                accepted: true,
              },
              true,
            );
          }

          if (redirectedClassification.externalId) {
            applyField(
              "externalId",
              redirectedClassification.externalId,
              {
                source: "extracted_adapter",
                method: "url:redirect_external_id",
                sourceUrl: fetchResult.finalUrl,
                humanLocked: false,
                accepted: true,
              },
              true,
            );
          }

          if (
            redirectedClassification.hasAffiliateParams &&
            redirectedClassification.normalizedUrl &&
            isEmptyFieldValue(payload.affiliateUrl)
          ) {
            applyField("affiliateUrl", redirectedClassification.normalizedUrl, {
              source: "extracted_adapter",
              method: "url:redirect_affiliate_detected",
              sourceUrl: fetchResult.finalUrl,
              humanLocked: false,
              accepted: true,
            });
          }

          if (redirectedClassification.suggestedCategoryId && !payload.categoryId) {
            applyField("categoryId", redirectedClassification.suggestedCategoryId, {
              source: "extracted_text",
              method: "url:category_heuristic",
              sourceUrl: fetchResult.finalUrl,
              humanLocked: false,
              accepted: true,
            });
          }
        }
      }

      try {
        htmlResult = extractStructuredMetadataFromHtml(
          fetchResult.text,
          fetchResult.finalUrl,
          urlClassification.detectedStoreId,
        );
        methods.push(htmlResult.extractionMethod);
        steps.push(...htmlResult.steps);

        // PASSO 4: Mesclagem respeitando prioridade de proveniência e travas humanas
        const htmlKeys = Object.keys(htmlResult.payload) as (keyof OfferDraftPayload)[];
        for (const key of htmlKeys) {
          if (key === "gallery" || key === "highlights") continue;
          const val = htmlResult.payload[key];
          const prov = htmlResult.fieldProvenance[key as string];
          if (val === undefined) continue;
          applyField(key, val, {
            source: prov?.source ?? "extracted_html",
            method: prov?.method ?? "html:extractor",
            sourceUrl: prov?.sourceUrl ?? fetchResult.finalUrl,
            humanLocked: false,
            accepted: true,
          });
        }

        // Mescla galeria adicional (sem duplicar imageUrl e respeitando travas humanas)
        if (htmlResult.payload.gallery !== undefined && !isHumanProtected("gallery")) {
          const primaryImg = payload.imageUrl?.trim() ?? "";
          const cleanGallery = htmlResult.payload.gallery
            .map((u) => (typeof u === "string" ? u.trim() : ""))
            .filter((u) => u.length > 0 && u !== primaryImg)
            .filter((u, idx, arr) => arr.indexOf(u) === idx)
            .slice(0, 8);
          if (cleanGallery.length > 0) {
            const galleryProv = htmlResult.fieldProvenance.gallery;
            applyField("gallery", cleanGallery, {
              source: galleryProv?.source ?? "extracted_html",
              method: galleryProv?.method ?? "html:gallery",
              sourceUrl: galleryProv?.sourceUrl ?? fetchResult.finalUrl,
              humanLocked: false,
              accepted: true,
            });
          } else if (payload.gallery === undefined) {
            payload.gallery = [];
          }
        }

        // Mescla destaques extraídos (respeitando travas humanas)
        if (
          htmlResult.payload.highlights &&
          htmlResult.payload.highlights.length > 0 &&
          !isHumanProtected("highlights")
        ) {
          const cleanHighlights = htmlResult.payload.highlights
            .map((item) => item.trim())
            .filter(Boolean)
            .filter(
              (item, idx, arr) =>
                arr.findIndex((other) => other.toLowerCase() === item.toLowerCase()) === idx,
            )
            .slice(0, 10);
          if (cleanHighlights.length > 0) {
            const highlightsProv = htmlResult.fieldProvenance.highlights;
            applyField("highlights", cleanHighlights, {
              source: highlightsProv?.source ?? "extracted_adapter",
              method: highlightsProv?.method ?? "html:highlights",
              sourceUrl: highlightsProv?.sourceUrl ?? fetchResult.finalUrl,
              humanLocked: false,
              accepted: true,
            });
          }
        }

        // Copia conflitos internos detectados entre camadas do HTML
        for (const conflict of htmlResult.fieldConflicts) {
          mergeConflictCandidate(
            fieldConflicts,
            conflict.field,
            conflict.label,
            conflict.candidates,
          );
        }

        // Re-executa detecção de duplicidades se a página revelou título/URL/ID melhores
        if (deps.duplicateCorpus) {
          const updatedDuplicates = detectDuplicates(
            {
              excludeId: input.excludeDuplicateId,
              title: isPlaceholderTitle(payload.name) ? undefined : payload.name,
              canonicalUrl: payload.canonicalUrl ?? null,
              storeId: payload.storeId ?? null,
              externalId: payload.externalId ?? null,
            },
            deps.duplicateCorpus,
          );
          duplicateMatches = mergeDuplicateMatches(duplicateMatches, updatedDuplicates);
        }
      } catch {
        errorCode = "parse_error";
        errorMessage =
          "Não foi possível interpretar o HTML retornado pela loja. Os dados parciais foram mantidos.";
        steps.push(errorMessage);
      }
    }
  }

  // =========================================================================
  // PASSO 5: DETECÇÃO DE CONFLITOS ENTRE TEXTO COLADO E PÁGINA EXTRAÍDA
  // =========================================================================
  if (seed && htmlResult) {
    const pageCurrentPrice = htmlResult.payload.currentPrice;
    if (
      seed.currentPrice !== null &&
      seed.currentPrice > 0 &&
      typeof pageCurrentPrice === "number" &&
      pageCurrentPrice > 0 &&
      Math.abs(seed.currentPrice - pageCurrentPrice) > PRICE_CONFLICT_THRESHOLD_BRL
    ) {
      const pagePriceProv = htmlResult.fieldProvenance.currentPrice;
      mergeConflictCandidate(fieldConflicts, "currentPrice", "Preço atual", [
        {
          value: pageCurrentPrice,
          displayValue: formatPriceDisplay(pageCurrentPrice),
          source: pagePriceProv?.source ?? "extracted_html",
          method: pagePriceProv?.method ?? "html:price",
          evidence: "Extraído da página oficial",
        },
        {
          value: seed.currentPrice,
          displayValue: formatPriceDisplay(seed.currentPrice),
          source: "extracted_text",
          method: "text:promo_parser",
          evidence: "Informado no texto promocional colado",
        },
      ]);
      steps.push(
        "Divergência entre o preço do texto colado e o preço da página — operador deve escolher qual manter.",
      );
    }

    const pageOriginalPrice = htmlResult.payload.originalPrice;
    if (
      seed.originalPrice !== null &&
      seed.originalPrice > 0 &&
      typeof pageOriginalPrice === "number" &&
      pageOriginalPrice > 0 &&
      Math.abs(seed.originalPrice - pageOriginalPrice) > PRICE_CONFLICT_THRESHOLD_BRL
    ) {
      const pageOrigProv = htmlResult.fieldProvenance.originalPrice;
      mergeConflictCandidate(fieldConflicts, "originalPrice", "Preço de referência", [
        {
          value: pageOriginalPrice,
          displayValue: formatPriceDisplay(pageOriginalPrice),
          source: pageOrigProv?.source ?? "extracted_html",
          method: pageOrigProv?.method ?? "html:originalPrice",
          evidence: "Extraído da página oficial",
        },
        {
          value: seed.originalPrice,
          displayValue: formatPriceDisplay(seed.originalPrice),
          source: "extracted_text",
          method: "text:promo_parser",
          evidence: "Informado no texto promocional colado",
        },
      ]);
      steps.push("Divergência entre o preço de referência do texto e o da página.");
    }
  }

  // =========================================================================
  // PASSO 6: ENRIQUECIMENTO OPCIONAL POR IA (SOMENTE SE SOLICITADO E HABILITADO)
  // =========================================================================
  if (input.options?.useAi === true) {
    const aiStatus = getAiEnrichmentStatus(deps.aiRuntimeOverrides);
    if (!aiStatus.available) {
      steps.push(
        aiStatus.enabled
          ? "IA solicitada, mas nenhum provedor configurado — mantendo resultado determinístico."
          : "IA opcional desativada no servidor — mantendo resultado determinístico.",
      );
    } else if (!deps.aiUsageTracker) {
      steps.push("Rastreador de orçamento de IA não configurado — camada de IA ignorada.");
    } else {
      const aiResult = await runOptionalAiEnrichment(
        {
          title: payload.name ?? seed?.titleHint ?? null,
          description: payload.description ?? null,
          rawPromoText: seed?.inputKind === "promo_text" ? seed.rawText : null,
          brand: payload.brand ?? null,
          storeName: urlClassification?.detectedStoreName ?? htmlResult?.meta.siteName ?? null,
          canonicalUrl: payload.canonicalUrl ?? null,
          existingProductType: payload.productType ?? null,
          existingTags: payload.tags ?? [],
          availableCategories: deps.categories
            ?.filter((c) => c.active)
            .map((c) => ({ id: c.id, label: c.label })),
        },
        deps.aiUsageTracker,
        deps.aiFetcher ?? deps.fetcher,
        deps.aiRuntimeOverrides,
      );

      if (!aiResult.ok) {
        steps.push(`IA opcional não aplicada (${aiResult.code}): ${aiResult.message}`);
      } else {
        aiUsage = aiResult.usage;
        methods.push(`ai:${aiResult.model}`);
        steps.push(
          `Sugestões editoriais geradas por IA (${aiResult.model}, pendentes de aceitação humana).`,
        );

        const aiMeta = {
          source: "ai_suggested" as const,
          method: `openai:${aiResult.model}`,
          humanLocked: false,
          accepted: false,
        };

        const s = aiResult.suggestions;
        // Só aplica título da IA se ainda estiver ausente ou for apenas palpite de slug
        if (
          s.normalizedTitle &&
          !isHumanProtected("name") &&
          (isPlaceholderTitle(payload.name) || fieldProvenance.name?.method === "url:slug_hint")
        ) {
          applyField("name", s.normalizedTitle, aiMeta, true);
        }

        if (s.cleanDescription && isEmptyFieldValue(payload.description)) {
          applyField("description", s.cleanDescription, aiMeta);
        }

        if (s.highlights && s.highlights.length > 0 && isEmptyFieldValue(payload.highlights)) {
          applyField("highlights", [...s.highlights], aiMeta);
        }

        if (s.suggestedCategoryId && isEmptyFieldValue(payload.categoryId)) {
          applyField("categoryId", s.suggestedCategoryId, aiMeta);
        }

        if (
          s.suggestedProductType &&
          (isEmptyFieldValue(payload.productType) ||
            fieldProvenance.productType?.method === "url:type_heuristic")
        ) {
          applyField("productType", s.suggestedProductType, aiMeta, true);
        }

        if (s.suggestedTags && s.suggestedTags.length > 0 && isEmptyFieldValue(payload.tags)) {
          applyField("tags", [...s.suggestedTags], aiMeta);
        }

        if (s.reviewFlags && s.reviewFlags.length > 0) {
          aiReviewFlags = [...s.reviewFlags];
        }
      }
    }
  }

  // =========================================================================
  // CLASSIFICAÇÃO FINAL DE STATUS (SEMPRE PERMITE CONTINUAÇÃO MANUAL)
  // =========================================================================
  const hasExactDuplicate = duplicateMatches.some(
    (m) => m.reason === "exact_url" || m.reason === "exact_external_id",
  );
  const ready = hasCoreFields(payload, fieldProvenance);
  const hasAnyUsefulData =
    !isPlaceholderTitle(payload.name) ||
    typeof payload.currentPrice === "number" ||
    Boolean(payload.storeId) ||
    Boolean(payload.canonicalUrl) ||
    Boolean(payload.sourceUrl) ||
    Boolean(payload.couponCodeHint) ||
    Boolean(payload.imageUrl) ||
    Boolean(payload.description);

  let status: ExtractionPipelineStatus;
  if (hasExactDuplicate) {
    status = "duplicate_detected";
  } else if (ready && !errorCode) {
    status = "ready_for_review";
  } else if (hasAnyUsefulData) {
    status = "partial";
  } else {
    status = "failed";
  }

  return {
    status,
    urlClassification,
    extractedPayload: payload,
    fieldProvenance,
    fieldConflicts,
    duplicateMatches,
    extractionMethod: methods.length > 0 ? methods.join(" -> ") : "manual_fallback",
    extractionSteps: steps,
    errorCode,
    errorMessage,
    aiUsage,
    aiReviewFlags,
  };
}
