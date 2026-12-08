import { affiliateModes, affiliateGenerationSchema } from "./affiliates";
import { stableStringify } from "@/domain/serialization";
import { isSafeHttpsUrl, matchesStoreUrl } from "@/domain/catalog-links";
/**
 * VALIDAÇÃO EDITORIAL, PRONTIDÃO E EXCEÇÕES — CENTRAL DE OPERAÇÕES
 * ---------------------------------------------------------------------------
 * - Rascunhos aceitam salvamento incompleto sem perder dados.
 * - Prontidão para publicação é calculada deterministicamente por campo.
 * - Alterações comerciais invalidam conferências humanas anteriores.
 * - Separação explícita entre "Publicado no banco" e "Visível no site".
 */

import { z } from "zod";
import type {
  AdminCategoryRecord,
  AdminStoreRecord,
  OfferDraftPayload,
  OfferDraftRecord,
  PublicOfferStatus,
  PublicVisibilityState,
  PublishedOfferRecord,
} from "./types";

const MAX_REVIEW_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function hasRequiredReviewChecks(
  checks: NonNullable<OfferDraftRecord["lastReview"]>["checkedConditions"],
  payload: OfferDraftPayload,
) {
  return (
    checks.priceChecked &&
    checks.storeAndVariantChecked &&
    checks.availabilityChecked &&
    checks.destinationLinkChecked &&
    checks.imageRightsChecked &&
    checks.validityChecked &&
    (payload.originalPrice === null || checks.referencePriceChecked) &&
    (!payload.couponRequired || checks.couponTermsChecked)
  );
}

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 8 || (code >= 11 && code <= 12) || (code >= 14 && code <= 31)) return true;
    if (code >= 127 && code <= 159) return true;
  }
  return false;
}

export function isAllowedImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/")) return !hasControlChars(trimmed) && !/\s/u.test(trimmed);
  if (
    trimmed.startsWith("data:image/jpeg;base64,") ||
    trimmed.startsWith("data:image/png;base64,") ||
    trimmed.startsWith("data:image/webp;base64,")
  ) {
    return true;
  }
  return isSafeHttpsUrl(trimmed);
}

const cleanText = (max: number) =>
  z
    .string()
    .max(max)
    .refine((v) => !hasControlChars(v), "Remova caracteres de controle inválidos.");

export const offerDraftPayloadSchema = z.object({
  name: cleanText(240).default(""),
  slug: cleanText(140).default(""),
  description: cleanText(2000).default(""),
  brand: cleanText(120).default(""),
  model: cleanText(120).default(""),
  variant: cleanText(140).default(""),
  sellerName: cleanText(140).default(""),
  productType: z.enum(["physical", "digital", "subscription", "free"]).default("physical"),
  priceMode: z.enum(["paid", "free"]).default("paid"),
  freeOfferKind: z
    .enum(["free_forever", "free_trial", "freemium", "free_with_subscription"])
    .nullable()
    .default(null),
  storeId: cleanText(80).default(""),
  categoryId: cleanText(80).default(""),
  subcategory: cleanText(100).default(""),
  tags: z.array(cleanText(60)).max(15).default([]),
  originalPrice: z.number().finite().nonnegative().max(9_999_999.99).nullable().default(null),
  currentPrice: z.number().finite().nonnegative().max(9_999_999.99).nullable().default(null),
  available: z.boolean().default(true),
  featured: z.boolean().default(false),
  shippingInfo: cleanText(240).default(""),
  freeShipping: z.boolean().default(false),
  installmentsInfo: cleanText(200).default(""),
  accessOrLicenseTerms: cleanText(400).default(""),
  subscriptionBillingCycle: cleanText(120).default(""),
  subscriptionRenewalNotice: cleanText(400).default(""),
  restrictions: cleanText(600).default(""),
  couponRequired: z.boolean().default(false),
  couponCodeHint: cleanText(80).default(""),
  couponBenefitDescription: cleanText(240).default(""),
  linkedCouponId: cleanText(80).nullable().default(null),
  sourceUrl: cleanText(2000).default(""),
  canonicalUrl: cleanText(2000).default(""),
  destinationUrl: cleanText(2000).default(""),
  affiliateUrl: cleanText(2000).default(""),
  affiliateProgram: cleanText(120).default(""),
  affiliateOriginalUrl: cleanText(2000).nullable().optional(),
  affiliateMode: z.enum(affiliateModes).optional(),
  affiliateGeneration: affiliateGenerationSchema.nullable().optional(),
  externalId: cleanText(120).default(""),
  imageUrl: cleanText(8_000_000).default(""),
  imageAlt: cleanText(240).default(""),
  imageRightsConfirmed: z.boolean().default(false),
  gallery: z.array(cleanText(8_000_000)).max(8).default([]),
  highlights: z.array(cleanText(240)).max(10).default([]),
  terms: cleanText(4000).default(""),
  expiresAt: cleanText(64).default(""),
  permissionReference: cleanText(400).default(""),
});

export function createEmptyOfferDraftPayload(
  overrides: Partial<OfferDraftPayload> = {},
): OfferDraftPayload {
  return {
    name: "",
    slug: "",
    description: "",
    brand: "",
    model: "",
    variant: "",
    sellerName: "",
    productType: "physical",
    priceMode: "paid",
    freeOfferKind: null,
    storeId: "",
    categoryId: "",
    subcategory: "",
    tags: [],
    originalPrice: null,
    currentPrice: null,
    available: true,
    featured: false,
    shippingInfo: "",
    freeShipping: false,
    installmentsInfo: "",
    accessOrLicenseTerms: "",
    subscriptionBillingCycle: "",
    subscriptionRenewalNotice: "",
    restrictions: "",
    couponRequired: false,
    couponCodeHint: "",
    couponBenefitDescription: "",
    linkedCouponId: null,
    sourceUrl: "",
    canonicalUrl: "",
    destinationUrl: "",
    affiliateUrl: "",
    affiliateProgram: "",
    externalId: "",
    imageUrl: "",
    imageAlt: "",
    imageRightsConfirmed: false,
    gallery: [],
    highlights: [],
    terms: "",
    expiresAt: "",
    permissionReference: "",
    ...overrides,
  };
}

export function buildSlugFromTitle(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

export interface ReadinessItem {
  readonly field: string;
  readonly severity: "blocker" | "attention" | "warning";
  readonly message: string;
}

export interface OfferReadinessReport {
  readonly completenessPercent: number;
  readonly completedChecks: number;
  readonly totalChecks: number;
  readonly readyToReview: boolean;
  readonly readyToPublish: boolean;
  readonly hasValidReviewForCurrentVersion: boolean;
  readonly requiresReverification: boolean;
  readonly blockers: readonly ReadinessItem[];
  readonly attentionItems: readonly ReadinessItem[];
  readonly warnings: readonly ReadinessItem[];
}

export function evaluateOfferReadiness(
  draft: OfferDraftRecord,
  options: {
    readonly stores?: readonly AdminStoreRecord[];
    readonly categories?: readonly AdminCategoryRecord[];
    readonly now?: Date;
  } = {},
): OfferReadinessReport {
  const now = options.now ?? new Date();
  const p = draft.payload;
  const blockers: ReadinessItem[] = [];
  const attentionItems: ReadinessItem[] = [];
  const warnings: ReadinessItem[] = [];

  const checks: { ok: boolean; field: string; message: string; blocker?: boolean }[] = [];

  const check = (ok: boolean, field: string, message: string, blocker = true) => {
    checks.push({ ok, field, message, blocker });
    if (!ok) {
      if (blocker) blockers.push({ field, severity: "blocker", message });
      else attentionItems.push({ field, severity: "attention", message });
    }
  };

  check(p.name.trim().length >= 3, "name", "Informe o nome completo do produto.");
  check(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug.trim()),
    "slug",
    "Defina um slug válido (letras minúsculas, números e hífens).",
  );
  check(p.storeId.trim().length > 0, "storeId", "Selecione a loja responsável pela oferta.");
  check(p.categoryId.trim().length > 0, "categoryId", "Selecione a categoria do catálogo.");
  check(
    p.description.trim().length >= 10,
    "description",
    "Escreva uma descrição objetiva da oferta (mínimo 10 caracteres).",
  );

  // Loja e categoria ativas quando listas são fornecidas
  if (p.storeId && options.stores) {
    const store = options.stores.find((s) => s.id === p.storeId);
    if (!store) {
      blockers.push({
        field: "storeId",
        severity: "blocker",
        message: "A loja selecionada não existe no cadastro.",
      });
    } else if (!store.active) {
      blockers.push({
        field: "storeId",
        severity: "blocker",
        message: `A loja "${store.name}" está inativa.`,
      });
    }
    if (store) {
      for (const field of ["sourceUrl", "destinationUrl"] as const) {
        check(
          matchesStoreUrl(p[field], store.domains),
          field,
          "O endereço precisa corresponder ao domínio aprovado da loja.",
        );
      }
      if (p.affiliateUrl)
        check(
          matchesStoreUrl(p.affiliateUrl, [...store.domains, ...(store.affiliateDomains ?? [])]),
          "affiliateUrl",
          "Rastreador não aprovado para esta loja.",
        );
    }
  }
  if (p.categoryId && options.categories) {
    const cat = options.categories.find((c) => c.id === p.categoryId);
    if (!cat) {
      blockers.push({
        field: "categoryId",
        severity: "blocker",
        message: "A categoria selecionada não existe.",
      });
    } else if (!cat.active) {
      blockers.push({
        field: "categoryId",
        severity: "blocker",
        message: `A categoria "${cat.label}" está inativa.`,
      });
    }
  }

  // Preços e modalidade gratuita
  if (p.priceMode === "free" || p.productType === "free") {
    check(
      p.freeOfferKind !== null,
      "freeOfferKind",
      "Classifique a modalidade gratuita (gratuito definitivo, teste grátis, freemium ou incluso em assinatura).",
    );
    if (p.currentPrice !== null && p.currentPrice > 0) {
      blockers.push({
        field: "currentPrice",
        severity: "blocker",
        message: "Ofertas marcadas como gratuitas devem ter preço atual igual a R$ 0,00.",
      });
    }
  } else {
    check(
      p.currentPrice !== null && p.currentPrice > 0,
      "currentPrice",
      "Informe o preço atual comprovado da oferta.",
    );
    if (p.currentPrice !== null && p.originalPrice !== null && p.originalPrice < p.currentPrice) {
      blockers.push({
        field: "originalPrice",
        severity: "blocker",
        message: "O preço anterior não pode ser menor que o preço atual.",
      });
    }
    if (p.originalPrice === null) {
      attentionItems.push({
        field: "originalPrice",
        severity: "attention",
        message: "Preço anterior ausente — a oferta será exibida sem percentual de desconto.",
      });
    }
  }

  // Regras contextuais por tipo de produto
  if (p.productType === "subscription") {
    check(
      p.subscriptionBillingCycle.trim().length > 0,
      "subscriptionBillingCycle",
      "Informe o ciclo de cobrança da assinatura (ex.: mensal, anual).",
    );
    if (!p.subscriptionRenewalNotice.trim()) {
      attentionItems.push({
        field: "subscriptionRenewalNotice",
        severity: "attention",
        message: "Descreva as condições de renovação ou cancelamento da assinatura.",
      });
    }
  }

  if (p.productType === "digital" && !p.accessOrLicenseTerms.trim()) {
    attentionItems.push({
      field: "accessOrLicenseTerms",
      severity: "attention",
      message: "Informe o formato de acesso ou licenciamento do produto digital.",
    });
  }

  // Links obrigatórios e opcionais
  check(isSafeHttpsUrl(p.sourceUrl), "sourceUrl", "Informe a URL HTTPS de origem consultada.");
  check(
    isSafeHttpsUrl(p.destinationUrl),
    "destinationUrl",
    "Informe a URL HTTPS de destino da oferta na loja.",
  );
  if (p.affiliateMode === "manual" && !p.affiliateUrl) {
    check(false, "affiliateUrl", "Informe o link oficial ou escolha cadastrar sem monetização.");
  }
  if (p.affiliateMode === "automatic" && (!p.affiliateUrl || !p.affiliateGeneration)) {
    check(
      false,
      "affiliateUrl",
      "Gere o link de afiliado antes de revisar a oferta ou altere a modalidade.",
    );
  }
  if (p.affiliateUrl.trim() && !isSafeHttpsUrl(p.affiliateUrl)) {
    blockers.push({
      field: "affiliateUrl",
      severity: "blocker",
      message: "O link de afiliado precisa ser uma URL HTTPS válida.",
    });
  }

  // Imagem e direitos
  check(
    isAllowedImageUrl(p.imageUrl),
    "imageUrl",
    "Selecione ou informe uma imagem principal autorizada (HTTPS ou upload válido).",
  );
  check(
    p.imageRightsConfirmed,
    "imageRightsConfirmed",
    "Confirme a permissão de uso editorial da imagem principal.",
  );

  // Disponibilidade e validade
  check(p.available, "available", "Ofertas indisponíveis não podem ser publicadas na vitrine.");
  check(
    p.permissionReference.trim().length > 0,
    "permissionReference",
    "Registre a evidência de permissão de uso da fonte.",
  );
  const expiryMs = Date.parse(p.expiresAt);
  const validFutureExpiry = Number.isFinite(expiryMs) && expiryMs > now.getTime();
  check(
    validFutureExpiry,
    "expiresAt",
    "Informe uma data de validade futura comprovada (não inventar prazos).",
  );

  // Cupom condicional
  if (p.couponRequired && !p.couponCodeHint.trim()) {
    attentionItems.push({
      field: "couponCodeHint",
      severity: "attention",
      message: "O preço depende de cupom — informe o código ou condição promocional.",
    });
  }

  // Divergências não resolvidas
  const unresolvedConflicts = draft.fieldConflicts.filter((c) => !c.resolved);
  for (const conflict of unresolvedConflicts) {
    blockers.push({
      field: conflict.field,
      severity: "blocker",
      message: `Resolva a divergência em "${conflict.label}" antes de publicar.`,
    });
  }

  // Sugestões de IA ainda não revisadas
  const unacceptedAiFields = Object.entries(draft.fieldProvenance).filter(
    ([, prov]) => prov.source === "ai_suggested" && !prov.accepted && !prov.humanLocked,
  );
  if (unacceptedAiFields.length > 0) {
    attentionItems.push({
      field: "ai_suggestions",
      severity: "attention",
      message: `${unacceptedAiFields.length} sugestão(ões) de IA aguardando revisão ou confirmação humana.`,
    });
  }

  // Conferência humana vinculada à versão exata do rascunho
  const review = draft.lastReview;
  const reviewMatchesVersion = Boolean(review && review.draftVersion === draft.version);
  const reviewExpiryMs = review ? Date.parse(review.reviewExpiresAt) : NaN;
  const reviewStillFresh =
    reviewMatchesVersion &&
    Number.isFinite(reviewExpiryMs) &&
    reviewExpiryMs > now.getTime() &&
    Date.parse(review!.verifiedAt) <= now.getTime() &&
    Boolean(review!.permissionReference.trim()) &&
    review!.sourceUrl === p.sourceUrl &&
    hasRequiredReviewChecks(review!.checkedConditions, p) &&
    stableStringify(review!.reviewedPayload) === stableStringify(p) &&
    now.getTime() - Date.parse(review!.verifiedAt) <= MAX_REVIEW_AGE_MS;

  const requiresReverification = Boolean(review && !reviewStillFresh);

  const completedChecks = checks.filter((c) => c.ok).length;
  const totalChecks = checks.length;
  const completenessPercent =
    totalChecks === 0 ? 100 : Math.round((completedChecks / totalChecks) * 100);

  const readyToReview = blockers.length === 0;
  const readyToPublish = readyToReview && reviewStillFresh;

  if (readyToReview && !reviewStillFresh) {
    attentionItems.push({
      field: "review",
      severity: "attention",
      message: review
        ? "O rascunho foi alterado ou a conferência expirou — registre nova conferência comercial antes de publicar."
        : "Registre a conferência comercial humana antes de publicar.",
    });
  }

  if (validFutureExpiry && expiryMs - now.getTime() < 24 * 60 * 60 * 1000) {
    warnings.push({
      field: "expiresAt",
      severity: "warning",
      message: "Esta oferta vence em menos de 24 horas.",
    });
  }

  return {
    completenessPercent,
    completedChecks,
    totalChecks,
    readyToReview,
    readyToPublish,
    hasValidReviewForCurrentVersion: reviewStillFresh,
    requiresReverification,
    blockers,
    attentionItems,
    warnings,
  };
}

/**
 * Detecta se houve alteração comercial relevante que exige nova conferência humana.
 */
export function hasCommercialChanges(
  previous: OfferDraftPayload,
  next: OfferDraftPayload,
): boolean {
  const commercialKeys: (keyof OfferDraftPayload)[] = [
    "name",
    "storeId",
    "categoryId",
    "variant",
    "sellerName",
    "productType",
    "priceMode",
    "freeOfferKind",
    "originalPrice",
    "currentPrice",
    "available",
    "couponRequired",
    "couponCodeHint",
    "destinationUrl",
    "affiliateUrl",
    "affiliateMode",
    "affiliateOriginalUrl",
    "sourceUrl",
    "imageUrl",
    "imageRightsConfirmed",
    "expiresAt",
    "terms",
    "restrictions",
  ];

  return commercialKeys.some((key) => previous[key] !== next[key]);
}

export interface VisibilityDiagnosis {
  readonly state: PublicVisibilityState;
  readonly label: string;
  readonly visibleOnSite: boolean;
  readonly reason: string;
}

/**
 * Separa claramente "status no banco" de "visibilidade real na vitrine pública",
 * espelhando exatamente o predicado RLS de `db/schema.sql`.
 */
export function diagnosePublicVisibility(
  offer: Pick<
    PublishedOfferRecord,
    "status" | "archivedAt" | "verifiedAt" | "expiresAt" | "payload"
  >,
  options: {
    readonly storeActive?: boolean;
    readonly categoryActive?: boolean;
    readonly now?: Date;
  } = {},
): VisibilityDiagnosis {
  const now = options.now ?? new Date();
  if (offer.status === "archived" || offer.archivedAt) {
    return {
      state: "archived",
      label: "Arquivada",
      visibleOnSite: false,
      reason: "Retirada da vitrine preservando histórico e favoritos.",
    };
  }
  if (offer.status === "paused") {
    return {
      state: "paused",
      label: "Pausada",
      visibleOnSite: false,
      reason: "Pausada manualmente pelo operador.",
    };
  }
  if (!offer.payload.available) {
    return {
      state: "unavailable",
      label: "Indisponível",
      visibleOnSite: false,
      reason: "Marcada como sem estoque ou indisponível na loja.",
    };
  }
  const expiresMs = Date.parse(offer.expiresAt);
  if (!Number.isFinite(expiresMs) || expiresMs <= now.getTime()) {
    return {
      state: "expired",
      label: "Expirada",
      visibleOnSite: false,
      reason: "Prazo de validade comercial encerrado.",
    };
  }
  const verifiedMs = Date.parse(offer.verifiedAt);
  if (!Number.isFinite(verifiedMs) || now.getTime() - verifiedMs > MAX_REVIEW_AGE_MS) {
    return {
      state: "review_stale",
      label: "Revisão vencida (+7 dias)",
      visibleOnSite: false,
      reason: "Exige nova conferência comercial para voltar à vitrine.",
    };
  }
  if (options.storeActive === false) {
    return {
      state: "store_inactive",
      label: "Loja inativa",
      visibleOnSite: false,
      reason: "A loja vinculada está temporariamente desativada.",
    };
  }
  if (options.categoryActive === false) {
    return {
      state: "category_inactive",
      label: "Categoria inativa",
      visibleOnSite: false,
      reason: "A categoria vinculada está temporariamente desativada.",
    };
  }

  return {
    state: "visible",
    label: "Visível na vitrine",
    visibleOnSite: true,
    reason: "Publicada, verificada recentemente e dentro da validade.",
  };
}

export function formatPublicStatusLabel(status: PublicOfferStatus): string {
  if (status === "published") return "Publicado";
  if (status === "paused") return "Pausado";
  return "Arquivado";
}
