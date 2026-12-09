/**
 * CONTRATO DE FRESCOR E VALIDADE DO CATÁLOGO (T14)
 * ---------------------------------------------------------------------------
 * Funções puras sem dependência de React ou mocks.
 *
 * SLAs iniciais propostos para validação com curadoria (01_SEO_AUDIT §2.1):
 * - Oferta relâmpago (janela <= 24h entre publicação e validade): 6h
 * - Oferta padrão: 24h
 * - Cupom: 48h
 *
 * Regras inegociáveis:
 * 1. Nunca fabricar timestamp de verificação quando não existe registro real.
 * 2. O SLA efetivo nunca ultrapassa a validade conhecida (`expiresAt`) nem
 *    a janela de revisão (`reviewUntil`).
 * 3. Ao vencer o SLA ou a validade, o selo de verificação é retirado e o item
 *    é sinalizado para fila de rechecagem (`needsReverification: true`).
 */

import { getCouponStatus } from "@/domain/coupons/coupon-rules";
import { getProductUnavailableReason } from "@/domain/products/product-rules";
import type { Coupon, Product } from "@/types";

export interface CatalogFreshnessSlaConfig {
  /** SLA proposto (em horas) para ofertas relâmpago (duração total <= 24h). */
  readonly flashOfferMaxAgeHours: number;
  /** SLA proposto (em horas) para ofertas regulares. */
  readonly standardOfferMaxAgeHours: number;
  /** SLA proposto (em horas) para cupons de desconto. */
  readonly couponMaxAgeHours: number;
}

export const DEFAULT_FRESHNESS_SLA: CatalogFreshnessSlaConfig = {
  flashOfferMaxAgeHours: 6,
  standardOfferMaxAgeHours: 24,
  couponMaxAgeHours: 48,
} as const;

export type FreshnessState =
  | "fresh"
  | "stale_sla"
  | "unverified"
  | "expired"
  | "unavailable"
  | "symbolic";

export interface FreshnessEvaluation {
  readonly state: FreshnessState;
  readonly isFlashOffer?: boolean;
  readonly slaHours: number;
  /** Idade em horas desde a última verificação registrada, ou `null` sem registro. */
  readonly ageHours: number | null;
  /** Timestamp ISO da última verificação real conhecida, ou `null`. */
  readonly lastVerifiedAt: string | null;
  /** Limite efetivo (menor entre `expiresAt`, `reviewUntil` e `lastVerifiedAt + SLA`). */
  readonly effectiveDeadlineAt: string | null;
  /** Só é `true` quando há verificação real dentro do SLA e item ativo. */
  readonly shouldShowVerifiedBadge: boolean;
  /** Sinaliza envio para fila de rechecagem humana. */
  readonly needsReverification: boolean;
}

const HOUR_MS = 60 * 60 * 1000;
const FLASH_OFFER_WINDOW_MS = 24 * HOUR_MS;

function parseValidTimestamp(value?: string | null): number | null {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function minTimestamp(...values: Array<number | null>): number | null {
  let result: number | null = null;
  for (const value of values) {
    if (value === null) continue;
    if (result === null || value < result) {
      result = value;
    }
  }
  return result;
}

/**
 * Classifica se uma oferta possui janela curta (relâmpago <= 24h entre
 * publicação e validade) para aplicar o SLA mais rígido de rechecagem.
 */
export function isFlashOfferWindow(
  product: Pick<Product, "publishedAt" | "expiresAt">,
): boolean {
  const publishedMs = parseValidTimestamp(product.publishedAt);
  const expiresMs = parseValidTimestamp(product.expiresAt);
  if (publishedMs === null || expiresMs === null) return false;
  const duration = expiresMs - publishedMs;
  return duration > 0 && duration <= FLASH_OFFER_WINDOW_MS;
}

/** Avalia frescor e elegibilidade do selo de verificação para uma oferta/produto. */
export function evaluateOfferFreshness(
  product: Pick<
    Product,
    | "symbolicFallback"
    | "available"
    | "expiresAt"
    | "publishedAt"
    | "reviewUntil"
    | "verified"
    | "verifiedAt"
  >,
  now: Date = new Date(),
  sla: CatalogFreshnessSlaConfig = DEFAULT_FRESHNESS_SLA,
): FreshnessEvaluation {
  const isFlash = isFlashOfferWindow(product);
  const slaHours = isFlash ? sla.flashOfferMaxAgeHours : sla.standardOfferMaxAgeHours;
  const nowMs = now.getTime();
  const expiresMs = parseValidTimestamp(product.expiresAt);
  const reviewUntilMs = parseValidTimestamp(product.reviewUntil);
  const verifiedMs = parseValidTimestamp(product.verifiedAt);

  if (product.symbolicFallback) {
    return {
      state: "symbolic",
      isFlashOffer: isFlash,
      slaHours,
      ageHours: null,
      lastVerifiedAt: null,
      effectiveDeadlineAt: null,
      shouldShowVerifiedBadge: false,
      needsReverification: false,
    };
  }

  const unavailableReason = getProductUnavailableReason(product, now);
  if (unavailableReason === "expired") {
    return {
      state: "expired",
      isFlashOffer: isFlash,
      slaHours,
      ageHours: verifiedMs !== null ? Math.max(0, (nowMs - verifiedMs) / HOUR_MS) : null,
      lastVerifiedAt: verifiedMs !== null ? new Date(verifiedMs).toISOString() : null,
      effectiveDeadlineAt: expiresMs !== null ? new Date(expiresMs).toISOString() : null,
      shouldShowVerifiedBadge: false,
      needsReverification: true,
    };
  }

  if (unavailableReason === "unavailable") {
    return {
      state: "unavailable",
      isFlashOffer: isFlash,
      slaHours,
      ageHours: verifiedMs !== null ? Math.max(0, (nowMs - verifiedMs) / HOUR_MS) : null,
      lastVerifiedAt: verifiedMs !== null ? new Date(verifiedMs).toISOString() : null,
      effectiveDeadlineAt: minTimestamp(expiresMs, reviewUntilMs)
        ? new Date(minTimestamp(expiresMs, reviewUntilMs)!).toISOString()
        : null,
      shouldShowVerifiedBadge: false,
      needsReverification: true,
    };
  }

  if (!product.verified) {
    return {
      state: "unverified",
      isFlashOffer: isFlash,
      slaHours,
      ageHours: null,
      lastVerifiedAt: null,
      effectiveDeadlineAt: expiresMs !== null ? new Date(expiresMs).toISOString() : null,
      shouldShowVerifiedBadge: false,
      needsReverification: true,
    };
  }

  // Se `verifiedAt` existe (catálogo real Supabase), validamos o SLA exato.
  if (verifiedMs !== null) {
    const slaDeadlineMs = verifiedMs + slaHours * HOUR_MS;
    const effectiveDeadlineMs = minTimestamp(expiresMs, reviewUntilMs, slaDeadlineMs);
    const ageHours = Math.max(0, (nowMs - verifiedMs) / HOUR_MS);
    const isFutureCheck = verifiedMs > nowMs;
    const isStale = isFutureCheck || ageHours > slaHours;

    return {
      state: isStale ? "stale_sla" : "fresh",
      isFlashOffer: isFlash,
      slaHours,
      ageHours: Number(ageHours.toFixed(2)),
      lastVerifiedAt: new Date(verifiedMs).toISOString(),
      effectiveDeadlineAt:
        effectiveDeadlineMs !== null ? new Date(effectiveDeadlineMs).toISOString() : null,
      shouldShowVerifiedBadge: !isStale,
      needsReverification: isStale,
    };
  }

  // Sem timestamp granular `verifiedAt` (ex.: fixture legada com `verified: true`):
  // não fabricamos data de checagem; respeitamos `reviewUntil` e `expiresAt`.
  const effectiveDeadlineMs = minTimestamp(expiresMs, reviewUntilMs);
  return {
    state: "fresh",
    isFlashOffer: isFlash,
    slaHours,
    ageHours: null,
    lastVerifiedAt: null,
    effectiveDeadlineAt:
      effectiveDeadlineMs !== null ? new Date(effectiveDeadlineMs).toISOString() : null,
    shouldShowVerifiedBadge: true,
    needsReverification: false,
  };
}

/** Avalia frescor e elegibilidade do selo de verificação para um cupom. */
export function evaluateCouponFreshness(
  coupon: Pick<Coupon, "expiresAt" | "validated" | "checkedAt">,
  now: Date = new Date(),
  sla: CatalogFreshnessSlaConfig = DEFAULT_FRESHNESS_SLA,
): FreshnessEvaluation {
  const slaHours = sla.couponMaxAgeHours;
  const nowMs = now.getTime();
  const expiresMs = parseValidTimestamp(coupon.expiresAt);
  const checkedMs = parseValidTimestamp(coupon.checkedAt);
  const status = getCouponStatus(coupon, now);

  if (status === "expired") {
    return {
      state: "expired",
      slaHours,
      ageHours: checkedMs !== null ? Math.max(0, (nowMs - checkedMs) / HOUR_MS) : null,
      lastVerifiedAt: checkedMs !== null ? new Date(checkedMs).toISOString() : null,
      effectiveDeadlineAt: expiresMs !== null ? new Date(expiresMs).toISOString() : null,
      shouldShowVerifiedBadge: false,
      needsReverification: true,
    };
  }

  if (status === "pending" || checkedMs === null) {
    return {
      state: "unverified",
      slaHours,
      ageHours: null,
      lastVerifiedAt: null,
      effectiveDeadlineAt: expiresMs !== null ? new Date(expiresMs).toISOString() : null,
      shouldShowVerifiedBadge: false,
      needsReverification: true,
    };
  }

  const ageHours = Math.max(0, (nowMs - checkedMs) / HOUR_MS);
  const slaDeadlineMs = checkedMs + slaHours * HOUR_MS;
  const effectiveDeadlineMs = minTimestamp(expiresMs, slaDeadlineMs);
  const isFutureCheck = checkedMs > nowMs;
  const isStale = isFutureCheck || ageHours > slaHours;

  return {
    state: isStale ? "stale_sla" : "fresh",
    slaHours,
    ageHours: Number(ageHours.toFixed(2)),
    lastVerifiedAt: new Date(checkedMs).toISOString(),
    effectiveDeadlineAt:
      effectiveDeadlineMs !== null ? new Date(effectiveDeadlineMs).toISOString() : null,
    shouldShowVerifiedBadge: !isStale,
    needsReverification: isStale,
  };
}
