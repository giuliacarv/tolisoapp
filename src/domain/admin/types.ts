/**
 * TIPOS DE DOMÍNIO — CENTRAL INTELIGENTE DE OPERAÇÕES (TOLISOAPP / ECONOMIZAI)
 * ---------------------------------------------------------------------------
 * Contratos puros e serializáveis compartilhados entre domínio, servidor e UI.
 */

import type { AdminSourceRegistrySettings } from "./source-registry";

export type OperatorRole = "owner" | "editor";

export type AdminEnvironmentMode = "supabase" | "local-sandbox";

export interface AdminOperatorContext {
  readonly authenticated: boolean;
  readonly authorized: boolean;
  readonly mode: AdminEnvironmentMode;
  readonly userId: string | null;
  readonly email: string | null;
  readonly displayName: string;
  readonly role: OperatorRole | null;
  readonly canPublish: boolean;
  readonly canManageSettings: boolean;
  readonly aiAvailable: boolean;
  readonly aiEnabled: boolean;
  readonly aiProviderLabel: string;
  readonly aiTier: "local" | "free" | "paid" | null;
  readonly aiModel: string | null;
}

export type ProductType = "physical" | "digital" | "subscription" | "free";

export type PriceMode = "paid" | "free";

export type FreeOfferKind = "free_forever" | "free_trial" | "freemium" | "free_with_subscription";

export type FieldProvenanceSource =
  | "manual"
  | "extracted_jsonld"
  | "extracted_og"
  | "extracted_html"
  | "extracted_adapter"
  | "extracted_text"
  | "catalog_reused"
  | "ai_suggested";

export interface FieldProvenanceEntry {
  readonly source: FieldProvenanceSource;
  readonly method: string;
  readonly sourceUrl?: string;
  readonly extractedAt: string;
  readonly rawValue?: string | number | boolean | null;
  readonly humanLocked?: boolean;
  readonly accepted?: boolean;
}

export interface FieldConflictCandidate {
  readonly value: string | number;
  readonly displayValue: string;
  readonly source: FieldProvenanceSource;
  readonly method: string;
  readonly evidence?: string;
}

export interface FieldConflict {
  readonly field: string;
  readonly label: string;
  readonly candidates: readonly FieldConflictCandidate[];
  readonly resolved: boolean;
}

export type CaptureInputKind =
  | "single_url"
  | "multi_url"
  | "promo_text"
  | "manual"
  | "reuse_product";

export type CaptureItemStatus =
  | "queued"
  | "processing"
  | "ready_for_review"
  | "partial"
  | "duplicate_detected"
  | "failed"
  | "promoted"
  | "discarded";

export interface DuplicateMatch {
  readonly entityKind: "product" | "offer" | "draft" | "capture";
  readonly id: string;
  readonly title: string;
  readonly storeId?: string;
  readonly storeName?: string;
  readonly canonicalUrl?: string;
  readonly externalId?: string;
  readonly currentPrice?: number | null;
  readonly status?: string;
  readonly reason: "exact_url" | "exact_external_id" | "similar_title";
  readonly reasonLabel: string;
}

export interface CaptureItemRecord {
  readonly id: string;
  readonly batchId: string | null;
  readonly inputKind: CaptureInputKind;
  readonly rawInput: string;
  readonly titleHint: string;
  readonly normalizedUrl: string | null;
  readonly canonicalUrl: string | null;
  readonly detectedStoreId: string | null;
  readonly detectedStoreName: string | null;
  readonly externalId: string | null;
  readonly status: CaptureItemStatus;
  readonly extractionMethod: string | null;
  readonly extractionSteps: readonly string[];
  readonly extractedPayload: Partial<OfferDraftPayload>;
  readonly fieldProvenance: Record<string, FieldProvenanceEntry>;
  readonly fieldConflicts: readonly FieldConflict[];
  readonly duplicateMatches: readonly DuplicateMatch[];
  readonly errorCode: string | null;
  readonly errorMessage: string | null;
  readonly attempts: number;
  readonly draftId: string | null;
  readonly createdBy: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly processedAt: string | null;
}

export interface OfferDraftPayload {
  name: string;
  slug: string;
  description: string;
  brand: string;
  model: string;
  variant: string;
  sellerName: string;
  productType: ProductType;
  priceMode: PriceMode;
  freeOfferKind: FreeOfferKind | null;
  storeId: string;
  categoryId: string;
  subcategory: string;
  tags: string[];
  /** Preços em BRL (null quando ainda não informados em rascunho incompleto). */
  originalPrice: number | null;
  currentPrice: number | null;
  /** Campos comerciais contextuais */
  available: boolean;
  featured: boolean;
  shippingInfo: string;
  freeShipping: boolean;
  installmentsInfo: string;
  accessOrLicenseTerms: string;
  subscriptionBillingCycle: string;
  subscriptionRenewalNotice: string;
  restrictions: string;
  /** Cupom vinculado à oferta */
  couponRequired: boolean;
  couponCodeHint: string;
  couponBenefitDescription: string;
  linkedCouponId: string | null;
  /** URLs separadas por finalidade */
  sourceUrl: string;
  canonicalUrl: string;
  destinationUrl: string;
  affiliateUrl: string;
  affiliateProgram: string;
  affiliateOriginalUrl?: string | null;
  affiliateMode?: (typeof import("./affiliates").affiliateModes)[number];
  affiliateGeneration?: import("./affiliates").AffiliateGeneration | null;
  externalId: string;
  /** Imagens e conteúdo */
  imageUrl: string;
  imageAlt: string;
  imageRightsConfirmed: boolean;
  gallery: string[];
  highlights: string[];
  terms: string;
  /** Validade e permissão */
  expiresAt: string;
  permissionReference: string;
}

export type DraftWorkflowStatus =
  | "draft"
  | "ready_for_review"
  | "reviewed"
  | "published"
  | "archived";

export interface ReviewEvidenceRecord {
  readonly reviewedPayload?: OfferDraftPayload;
  readonly draftVersion: number;
  readonly sourceUrl: string;
  readonly permissionReference: string;
  readonly checkedConditions: {
    readonly priceChecked: boolean;
    readonly referencePriceChecked: boolean;
    readonly storeAndVariantChecked: boolean;
    readonly availabilityChecked: boolean;
    readonly destinationLinkChecked: boolean;
    readonly imageRightsChecked: boolean;
    readonly validityChecked: boolean;
    readonly couponTermsChecked: boolean;
  };
  readonly notes: string;
  readonly reviewerId: string;
  readonly reviewerName: string;
  readonly verifiedAt: string;
  readonly reviewExpiresAt: string;
}

export interface OfferDraftRecord {
  readonly id: string;
  readonly publicId: string | null;
  readonly catalogProductId: string | null;
  readonly captureItemId: string | null;
  readonly version: number;
  readonly basePublicVersion: number | null;
  readonly status: DraftWorkflowStatus;
  readonly payload: OfferDraftPayload;
  readonly fieldProvenance: Record<string, FieldProvenanceEntry>;
  readonly fieldConflicts: readonly FieldConflict[];
  readonly lastReview: ReviewEvidenceRecord | null;
  readonly authorId: string;
  readonly authorName: string;
  readonly updatedBy: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export type PublicOfferStatus = "published" | "paused" | "archived";

export type PublicVisibilityState =
  | "visible"
  | "paused"
  | "archived"
  | "expired"
  | "review_stale"
  | "unavailable"
  | "store_inactive"
  | "category_inactive";

export interface PublishedOfferRecord {
  readonly id: string;
  readonly slug: string;
  readonly catalogProductId: string | null;
  readonly draftId: string | null;
  readonly publicVersion: number;
  readonly status: PublicOfferStatus;
  readonly archivedAt: string | null;
  readonly publishedAt: string;
  readonly verifiedAt: string;
  readonly expiresAt: string;
  readonly updatedAt: string;
  readonly payload: OfferDraftPayload;
}

export interface CanonicalProductRecord {
  readonly id: string;
  readonly normalizedKey: string;
  readonly canonicalName: string;
  readonly brand: string;
  readonly model: string;
  readonly gtinEan: string | null;
  readonly productType: ProductType;
  readonly defaultCategoryId: string;
  readonly baseDescription: string;
  readonly baseImageUrl: string | null;
  readonly gallery: readonly string[];
  readonly tags: readonly string[];
  readonly linkedOfferCount: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface AdminCouponRecord {
  readonly permissionReference?: string;
  readonly validationSnapshot?: CouponValidationSnapshot | null;
  readonly id: string;
  readonly slug: string;
  readonly storeId: string;
  readonly title: string;
  readonly description: string;
  readonly code: string;
  readonly isAutomaticOffer: boolean;
  readonly discountType: "percentage" | "fixed" | "shipping" | "special";
  readonly discountValue: number;
  readonly minimumPurchase: number | null;
  readonly expiresAt: string;
  readonly validatedAt: string | null;
  readonly terms: string;
  readonly destinationUrl: string;
  readonly sourceUrl: string;
  readonly status: "draft" | "published" | "paused" | "archived";
  readonly publicVersion: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CouponValidationSnapshot {
  readonly storeId: string;
  readonly title: string;
  readonly description: string;
  readonly code: string;
  readonly isAutomaticOffer: boolean;
  readonly discountType: AdminCouponRecord["discountType"];
  readonly discountValue: number;
  readonly minimumPurchase: number | null;
  readonly expiresAt: string;
  readonly terms: string;
  readonly destinationUrl: string;
  readonly sourceUrl: string;
  readonly permissionReference: string;
}

export interface AdminStoreRecord {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly domains: readonly string[];
  readonly logoUrl: string;
  readonly externalUrl: string;
  readonly active: boolean;
  readonly extractionAllowed: boolean;
  readonly defaultAffiliateProgram: string;
  readonly defaultShippingPreset: string;
  readonly defaultReviewWindowDays: number;
  readonly permissionReference?: string;
  readonly affiliateDomains?: readonly string[];
}

export interface AdminCategoryRecord {
  readonly id: string;
  readonly slug: string;
  readonly label: string;
  readonly description: string;
  readonly iconName: "smartphone" | "home" | "sparkles" | "shirt" | "laptop" | "watch";
  readonly active: boolean;
}

export interface CatalogMediaRecord {
  readonly objectPath?: string;
  readonly id: string;
  readonly draftId: string | null;
  readonly fileName: string;
  readonly mimeType: "image/jpeg" | "image/png" | "image/webp";
  readonly byteSize: number;
  readonly dataUrlOrPublicUrl: string;
  readonly altText: string;
  readonly sourceOrigin: "upload" | "extracted_url" | "manual_url";
  readonly licenseConfirmed: boolean;
  readonly uploadedBy: string;
  readonly createdAt: string;
}

export type SerializableDiffValue = string | number | boolean | null | undefined;

export interface CatalogEventRecord {
  readonly id: string;
  readonly actorId: string;
  readonly actorName: string;
  readonly actorRole: OperatorRole;
  readonly entityType:
    | "capture"
    | "product"
    | "offer"
    | "coupon"
    | "store"
    | "category"
    | "media"
    | "settings"
    | "ai";
  readonly entityId: string;
  readonly action: string;
  readonly reason: string;
  readonly draftVersion?: number | null;
  readonly publicVersion?: number | null;
  readonly diff?: Record<string, SerializableDiffValue>;
  readonly createdAt: string;
}

export interface OperationalMetrics {
  readonly observedEditingMinutesToday: number;
  readonly estimatedCostPerValidOfferBrl: number | null;
  readonly pendingCaptureCount: number;
  readonly incompleteCaptureCount: number;
  readonly duplicateCaptureCount: number;
  readonly draftsInProgressCount: number;
  readonly awaitingReviewCount: number;
  readonly publishedVisibleCount: number;
  readonly publishedNeedsAttentionCount: number;
  readonly expiring24hCount: number;
  readonly publishedTodayCount: number;
  readonly extractionSuccessRate: number | null;
  readonly autoFillRatePercent: number | null;
  readonly duplicatesAvoidedCount: number;
  readonly aiCallsToday: number;
  readonly aiReservedCostUsdToday: number;
  readonly aiDailyBudgetUsd: number;
  readonly aiMaxCallsPerDay: number;
}

export interface OperatingCostSettings {
  readonly hourlyRateBrl: number | null;
  readonly infrastructureDailyBrl: number | null;
  readonly usdToBrl: number | null;
}

export type CaptureQueueDefaultFilter =
  | "pending"
  | "ready"
  | "attention"
  | "duplicate"
  | "promoted"
  | "all";

export interface AdminEditorialSettings {
  readonly defaultReviewWindowDays: number;
  readonly defaultOfferExpiryDays: number;
  readonly defaultProductType: ProductType;
  readonly defaultCategoryId: string;
  readonly defaultStoreId: string;
  readonly autoNormalizeSlugs: boolean;
}

export interface AdminCaptureSettings {
  readonly preferAiOnCapture: boolean;
  readonly defaultQueueFilter: CaptureQueueDefaultFilter;
}

export interface AdminDistributionSettings {
  readonly publicSiteBaseUrl: string;
  readonly seoBrandSuffix: string;
  readonly defaultHashtags: readonly string[];
  readonly whatsappFooterNote: string;
  readonly instagramCtaLine: string;
}

/** Faixa animada da home: produtos recentes (padrão) ou frase definida no admin. */
export interface AdminVitrineSettings {
  readonly tickerMode: "recent" | "custom";
  readonly tickerText: string;
}

export interface AdminWorkspaceSettings {
  readonly editorial: AdminEditorialSettings;
  readonly capture: AdminCaptureSettings;
  readonly distribution: AdminDistributionSettings;
  readonly vitrine: AdminVitrineSettings;
  readonly sourceRegistry: AdminSourceRegistrySettings;
}

export interface AdminMediaSummary {
  readonly totalCount: number;
  readonly totalBytes: number;
}

export type AdminActionResult<T> =
  | { readonly kind: "ok"; readonly data: T }
  | {
      readonly kind: "validation";
      readonly message: string;
      readonly fieldErrors?: Record<string, string>;
    }
  | { readonly kind: "unauthenticated"; readonly message: string }
  | { readonly kind: "forbidden"; readonly message: string }
  | { readonly kind: "conflict"; readonly message: string; readonly currentVersion?: number }
  | { readonly kind: "unavailable"; readonly message: string };
