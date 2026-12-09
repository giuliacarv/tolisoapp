/**
 * CONTRATO UNIFICADO DE ELEGIBILIDADE DE INDEXAÇÃO, SCHEMA E SITEMAP (T03)
 * ---------------------------------------------------------------------------
 * Única fonte de verdade compartilhada entre loaders SSR, `head()`, JSON-LD,
 * `sitemap.xml` e hubs comerciais (`/categorias/$slug`, `/lojas/$slug`).
 *
 * Princípios (01_SEO_AUDIT v2.0 §2.1 & 02_SEO_OPS v2.0 §4.3):
 * - A mesma decisão de negócio governa todas as superfícies.
 * - Nenhuma URL simbólica, privada, expirada sem utilidade comprovada,
 *   redirecionamento, 4xx/5xx ou hub sem estoque real entra no sitemap.
 * - Cupons genéricos nunca emitem schema `Product`.
 * - Códigos restritos de cupom nunca entram em payloads SSR anônimos.
 */

import type { PublicBlogPost } from "@/domain/blog";
import { getProductRetailerLink } from "@/lib/catalog-links";
import type { Category, Coupon, Product, Store } from "@/types";

import {
  DEFAULT_FRESHNESS_SLA,
  evaluateCouponFreshness,
  evaluateOfferFreshness,
  type CatalogFreshnessSlaConfig,
  type FreshnessEvaluation,
  type FreshnessState,
} from "./freshness";

/**
 * Mapeamento auditável entre os campos conceituais do contrato v2.0 e as
 * colunas reais do schema PostgreSQL/Supabase (`db/schema.sql`,
 * `db/admin-operations.sql`, `db/blog-posts.sql`) + tipos em `src/types/catalog.ts`.
 */
export const CATALOG_SCHEMA_FIELD_MAPPING = {
  publication_status: {
    products: "public.products.status ('draft' | 'published' | 'paused') + RLS",
    coupons: "public.coupons.status ('draft' | 'published' | 'paused') + RLS",
    blog_posts: "public.blog_posts.status ('draft' | 'published' | 'archived') + RLS",
  },
  verification_status: {
    products: "public.products.verified_at IS NOT NULL -> Product.verified + Product.verifiedAt",
    coupons: "public.coupons.validated_at IS NOT NULL -> Coupon.validated + Coupon.checkedAt",
  },
  valid_from: {
    products: "public.products.published_at -> Product.publishedAt",
    coupons: "public.coupons.published_at (enforced by RLS published_at <= now())",
    blog_posts: "public.blog_posts.published_at -> PublicBlogPost.publishedAt",
  },
  valid_until: {
    products: "public.products.expires_at / review_until -> Product.expiresAt / Product.reviewUntil",
    coupons: "public.coupons.expires_at / review_until -> Coupon.expiresAt",
  },
  expired_at: {
    products: "Derivado de Product.expiresAt <= now",
    coupons: "Derivado de Coupon.expiresAt < now",
  },
  availability_status: {
    products: "public.products.available -> Product.available",
    stores: "public.stores.active -> Store.active",
    categories: "public.categories.active",
  },
  last_verified_at: {
    products: "public.products.verified_at -> Product.verifiedAt",
    coupons: "public.coupons.validated_at -> Coupon.checkedAt",
  },
  requires_credits: {
    products: "Derivado de Product.creditsRequired > 0",
    coupons: "Derivado de Coupon.creditsRequired > 0 (código oculto até resgate)",
  },
  deleted_at: {
    products: "public.products.archived_at (soft-archive; sem hard-delete)",
    coupons: "public.coupons.archived_at (soft-archive; sem hard-delete)",
    blog_posts: "public.blog_posts.archived_at (excluído por RLS)",
  },
} as const;

/**
 * Heurística inicial proposta para prontidão de piloto comercial (02_SEO_OPS §4.3).
 * Não é exigência do Google; sinaliza quando um hub atinge densidade de piloto.
 */
export const PILOT_HUB_THRESHOLDS = {
  minEligibleOffers: 5,
  minEligibleCoupons: 3,
} as const;

export type SeoRobotsDirective = "index, follow" | "noindex, follow" | "noindex, nofollow";

export type SeoEligibilityReason =
  | "eligible_live_offer"
  | "eligible_live_coupon"
  | "eligible_published_article"
  | "eligible_hub_with_live_inventory"
  | "eligible_hub_editorial_utility"
  | "eligible_catalog_listing"
  | "eligible_catalog_pagination"
  | "retained_expired_historical_archive"
  | "excluded_symbolic_fallback"
  | "excluded_expired"
  | "excluded_unavailable"
  | "excluded_unverified"
  | "excluded_stale_verification_sla"
  | "excluded_invalid_price"
  | "excluded_invalid_destination"
  | "excluded_empty_live_inventory"
  | "excluded_inactive_store"
  | "excluded_internal_search_query"
  | "excluded_non_strategic_facet"
  | "excluded_incomplete_article"
  | "excluded_future_publication"
  | "excluded_backend_error"
  | "excluded_not_found"
  | "excluded_private_route";

export interface SeoEligibilityDecision {
  readonly indexable: boolean;
  readonly robots: SeoRobotsDirective;
  readonly includeInSitemap: boolean;
  /** Verdadeiro somente quando schema comercial (`Product` + `Offer`) é permitido. */
  readonly emitCommercialSchema: boolean;
  readonly canonicalPath: string | null;
  readonly reasons: readonly SeoEligibilityReason[];
  readonly freshness?: FreshnessEvaluation;
  readonly freshnessState?: FreshnessState;
}

export interface HubSeoEligibilityDecision extends SeoEligibilityDecision {
  readonly eligibleOfferCount: number;
  readonly eligibleCouponCount: number;
  readonly pilotReady: boolean;
}

function isSafeHttpsUrl(value?: string | null): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:" && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

export interface OfferSeoPolicyOptions {
  readonly now?: Date;
  readonly sla?: CatalogFreshnessSlaConfig;
  /** Só pode ser `true` após aprovação editorial explícita de utilidade histórica. */
  readonly historicalArchiveApproved?: boolean;
  readonly hasActiveAlternatives?: boolean;
}

/**
 * Decisão canônica de indexação, schema comercial e sitemap para `/ofertas/$slug`.
 */
export function evaluateOfferSeoPolicy(
  product: Product,
  options: OfferSeoPolicyOptions = {},
): SeoEligibilityDecision {
  const now = options.now ?? new Date();
  const sla = options.sla ?? DEFAULT_FRESHNESS_SLA;
  const path = `/ofertas/${product.slug}`;
  const freshness = evaluateOfferFreshness(product, now, sla);
  const reasons: SeoEligibilityReason[] = [];

  if (product.symbolicFallback) {
    return {
      indexable: false,
      robots: "noindex, follow",
      includeInSitemap: false,
      emitCommercialSchema: false,
      canonicalPath: null,
      reasons: ["excluded_symbolic_fallback"],
      freshness,
      freshnessState: freshness.state,
    };
  }

  if (freshness.state === "expired") {
    if (options.historicalArchiveApproved && options.hasActiveAlternatives) {
      return {
        indexable: true,
        robots: "index, follow",
        includeInSitemap: true,
        emitCommercialSchema: false,
        canonicalPath: path,
        reasons: ["retained_expired_historical_archive"],
        freshness,
        freshnessState: freshness.state,
      };
    }
    return {
      indexable: false,
      robots: "noindex, follow",
      includeInSitemap: false,
      emitCommercialSchema: false,
      canonicalPath: null,
      reasons: ["excluded_expired"],
      freshness,
      freshnessState: freshness.state,
    };
  }

  if (freshness.state === "unavailable") {
    reasons.push("excluded_unavailable");
  }
  if (freshness.state === "unverified") {
    reasons.push("excluded_unverified");
  }
  if (freshness.state === "stale_sla") {
    reasons.push("excluded_stale_verification_sla");
  }

  const publishedMs = Date.parse(product.publishedAt);
  if (Number.isFinite(publishedMs) && publishedMs > now.getTime()) {
    reasons.push("excluded_future_publication");
  }

  const priceInvalid =
    !Number.isFinite(product.currentPrice) ||
    !Number.isFinite(product.originalPrice) ||
    product.currentPrice < 0 ||
    product.originalPrice < product.currentPrice ||
    (product.priceMode !== "free" && product.currentPrice <= 0);
  if (priceInvalid) {
    reasons.push("excluded_invalid_price");
  }

  const retailerLink = getProductRetailerLink(product);
  if (!retailerLink || !isSafeHttpsUrl(retailerLink.href)) {
    reasons.push("excluded_invalid_destination");
  }

  if (reasons.length > 0) {
    return {
      indexable: false,
      robots: "noindex, follow",
      includeInSitemap: false,
      emitCommercialSchema: false,
      canonicalPath: null,
      reasons,
      freshness,
      freshnessState: freshness.state,
    };
  }

  return {
    indexable: true,
    robots: "index, follow",
    includeInSitemap: true,
    emitCommercialSchema: true,
    canonicalPath: path,
    reasons: ["eligible_live_offer"],
    freshness,
    freshnessState: freshness.state,
  };
}

export interface CouponSeoPolicyOptions {
  readonly now?: Date;
  readonly sla?: CatalogFreshnessSlaConfig;
  readonly historicalArchiveApproved?: boolean;
  readonly hasActiveAlternatives?: boolean;
}

/**
 * Decisão canônica de indexação e sitemap para `/cupons/$slug`.
 * Regra v2.0 (§3.1): cupom genérico nunca emite schema comercial `Product`.
 */
export function evaluateCouponSeoPolicy(
  coupon: Coupon,
  options: CouponSeoPolicyOptions = {},
): SeoEligibilityDecision {
  const now = options.now ?? new Date();
  const sla = options.sla ?? DEFAULT_FRESHNESS_SLA;
  const path = `/cupons/${coupon.slug}`;
  const freshness = evaluateCouponFreshness(coupon, now, sla);
  const reasons: SeoEligibilityReason[] = [];

  if (freshness.state === "expired") {
    if (options.historicalArchiveApproved && options.hasActiveAlternatives) {
      return {
        indexable: true,
        robots: "index, follow",
        includeInSitemap: true,
        emitCommercialSchema: false,
        canonicalPath: path,
        reasons: ["retained_expired_historical_archive"],
        freshness,
        freshnessState: freshness.state,
      };
    }
    return {
      indexable: false,
      robots: "noindex, follow",
      includeInSitemap: false,
      emitCommercialSchema: false,
      canonicalPath: null,
      reasons: ["excluded_expired"],
      freshness,
      freshnessState: freshness.state,
    };
  }

  if (freshness.state === "unverified") {
    reasons.push("excluded_unverified");
  }
  if (freshness.state === "stale_sla") {
    reasons.push("excluded_stale_verification_sla");
  }
  if (!isSafeHttpsUrl(coupon.destinationUrl)) {
    reasons.push("excluded_invalid_destination");
  }

  if (reasons.length > 0) {
    return {
      indexable: false,
      robots: "noindex, follow",
      includeInSitemap: false,
      emitCommercialSchema: false,
      canonicalPath: null,
      reasons,
      freshness,
      freshnessState: freshness.state,
    };
  }

  return {
    indexable: true,
    robots: "index, follow",
    includeInSitemap: true,
    emitCommercialSchema: false,
    canonicalPath: path,
    reasons: ["eligible_live_coupon"],
    freshness,
    freshnessState: freshness.state,
  };
}

/** Decisão canônica de indexação e sitemap para `/blog/$slug`. */
export function evaluateBlogPostSeoPolicy(
  post: PublicBlogPost,
  now: Date = new Date(),
): SeoEligibilityDecision {
  const path = `/blog/${post.slug}`;
  const reasons: SeoEligibilityReason[] = [];
  const publishedMs = Date.parse(post.publishedAt);

  if (
    !post.slug.trim() ||
    post.title.trim().length < 6 ||
    post.excerpt.trim().length < 20 ||
    post.contentMarkdown.trim().length < 60 ||
    post.authorName.trim().length < 2
  ) {
    reasons.push("excluded_incomplete_article");
  }
  if (!Number.isFinite(publishedMs) || publishedMs > now.getTime()) {
    reasons.push("excluded_future_publication");
  }

  if (reasons.length > 0) {
    return {
      indexable: false,
      robots: "noindex, follow",
      includeInSitemap: false,
      emitCommercialSchema: false,
      canonicalPath: null,
      reasons,
    };
  }

  return {
    indexable: true,
    robots: "index, follow",
    includeInSitemap: true,
    emitCommercialSchema: false,
    canonicalPath: path,
    reasons: ["eligible_published_article"],
  };
}

export interface HubSeoPolicyOptions {
  readonly now?: Date;
  readonly sla?: CatalogFreshnessSlaConfig;
  /** Só pode ser `true` se o hub tiver guia/valor editorial independente aprovado. */
  readonly editorialUtilityApproved?: boolean;
}

/** Verifica se um produto pertence a uma categoria pelo ID ou rótulo normalizado. */
export function productBelongsToCategory(
  product: Pick<Product, "categoryId" | "category">,
  category: Pick<Category, "id" | "label">,
): boolean {
  return (
    product.categoryId === category.id ||
    product.category.trim().toLowerCase() === category.label.trim().toLowerCase()
  );
}

/** Verifica se um item pertence a uma loja pelo ID ou nome normalizado. */
export function itemBelongsToStore(
  item: { readonly storeId: string; readonly store: string },
  store: Pick<Store, "id" | "name">,
): boolean {
  return (
    item.storeId === store.id ||
    item.store.trim().toLowerCase() === store.name.trim().toLowerCase()
  );
}

/**
 * Decisão unificada para `/categorias/$slug` (piloto de SEO programático).
 * Nunca indexa categorias com apenas ofertas simbólicas ou sem estoque real.
 */
export function evaluateCategoryHubSeoPolicy(
  category: Category,
  products: readonly Product[],
  options: HubSeoPolicyOptions = {},
): HubSeoEligibilityDecision {
  const now = options.now ?? new Date();
  const sla = options.sla ?? DEFAULT_FRESHNESS_SLA;
  const path = `/categorias/${category.slug}`;

  const eligibleOffers = products.filter(
    (product) =>
      productBelongsToCategory(product, category) &&
      evaluateOfferSeoPolicy(product, { now, sla }).indexable,
  );
  const eligibleOfferCount = eligibleOffers.length;
  const pilotReady =
    eligibleOfferCount >= PILOT_HUB_THRESHOLDS.minEligibleOffers ||
    Boolean(options.editorialUtilityApproved);

  if (eligibleOfferCount === 0 && !options.editorialUtilityApproved) {
    return {
      indexable: false,
      robots: "noindex, follow",
      includeInSitemap: false,
      emitCommercialSchema: false,
      canonicalPath: null,
      reasons: ["excluded_empty_live_inventory"],
      eligibleOfferCount: 0,
      eligibleCouponCount: 0,
      pilotReady: false,
    };
  }

  return {
    indexable: true,
    robots: "index, follow",
    includeInSitemap: true,
    emitCommercialSchema: false,
    canonicalPath: path,
    reasons:
      eligibleOfferCount > 0
        ? ["eligible_hub_with_live_inventory"]
        : ["eligible_hub_editorial_utility"],
    eligibleOfferCount,
    eligibleCouponCount: 0,
    pilotReady,
  };
}

/**
 * Decisão unificada para `/lojas/$slug` (hub comercial unificado: ofertas + cupons).
 * Nunca indexa lojas inativas, vazias ou com apenas catálogo simbólico.
 */
export function evaluateStoreHubSeoPolicy(
  store: Store,
  products: readonly Product[],
  coupons: readonly Coupon[],
  options: HubSeoPolicyOptions = {},
): HubSeoEligibilityDecision {
  const now = options.now ?? new Date();
  const sla = options.sla ?? DEFAULT_FRESHNESS_SLA;
  const path = `/lojas/${store.slug}`;

  if (!store.active) {
    return {
      indexable: false,
      robots: "noindex, follow",
      includeInSitemap: false,
      emitCommercialSchema: false,
      canonicalPath: null,
      reasons: ["excluded_inactive_store"],
      eligibleOfferCount: 0,
      eligibleCouponCount: 0,
      pilotReady: false,
    };
  }

  const eligibleOfferCount = products.filter(
    (product) =>
      itemBelongsToStore(product, store) &&
      evaluateOfferSeoPolicy(product, { now, sla }).indexable,
  ).length;

  const eligibleCouponCount = coupons.filter(
    (coupon) =>
      itemBelongsToStore(coupon, store) &&
      evaluateCouponSeoPolicy(coupon, { now, sla }).indexable,
  ).length;

  const pilotReady =
    eligibleOfferCount >= PILOT_HUB_THRESHOLDS.minEligibleOffers ||
    eligibleCouponCount >= PILOT_HUB_THRESHOLDS.minEligibleCoupons ||
    Boolean(options.editorialUtilityApproved);

  if (eligibleOfferCount === 0 && eligibleCouponCount === 0 && !options.editorialUtilityApproved) {
    return {
      indexable: false,
      robots: "noindex, follow",
      includeInSitemap: false,
      emitCommercialSchema: false,
      canonicalPath: null,
      reasons: ["excluded_empty_live_inventory"],
      eligibleOfferCount: 0,
      eligibleCouponCount: 0,
      pilotReady: false,
    };
  }

  return {
    indexable: true,
    robots: "index, follow",
    includeInSitemap: true,
    emitCommercialSchema: false,
    canonicalPath: path,
    reasons:
      eligibleOfferCount > 0 || eligibleCouponCount > 0
        ? ["eligible_hub_with_live_inventory"]
        : ["eligible_hub_editorial_utility"],
    eligibleOfferCount,
    eligibleCouponCount,
    pilotReady,
  };
}

/**
 * Decisão para o diretório `/lojas`: só entra no índice/sitemap quando há ao
 * menos um hub de loja real elegível no catálogo.
 */
export function evaluateStoreDirectorySeoPolicy(
  stores: readonly Store[],
  products: readonly Product[],
  coupons: readonly Coupon[],
  options: HubSeoPolicyOptions = {},
): SeoEligibilityDecision & { readonly eligibleStoreCount: number } {
  const eligibleStoreCount = stores.filter(
    (store) => evaluateStoreHubSeoPolicy(store, products, coupons, options).indexable,
  ).length;

  if (eligibleStoreCount === 0) {
    return {
      indexable: false,
      robots: "noindex, follow",
      includeInSitemap: false,
      emitCommercialSchema: false,
      canonicalPath: null,
      reasons: ["excluded_empty_live_inventory"],
      eligibleStoreCount: 0,
    };
  }

  return {
    indexable: true,
    robots: "index, follow",
    includeInSitemap: true,
    emitCommercialSchema: false,
    canonicalPath: "/lojas",
    reasons: ["eligible_hub_with_live_inventory"],
    eligibleStoreCount,
  };
}

/**
 * Decisão para listagens com busca interna, facetas não estratégicas e paginação (T07).
 */
export function evaluateCatalogListingSeoPolicy(params: {
  readonly basePath: string;
  readonly searchTerm?: string;
  readonly page?: number;
  readonly hasNonStrategicFacet?: boolean;
}): SeoEligibilityDecision {
  if (params.searchTerm?.trim()) {
    return {
      indexable: false,
      robots: "noindex, follow",
      includeInSitemap: false,
      emitCommercialSchema: false,
      canonicalPath: null,
      reasons: ["excluded_internal_search_query"],
    };
  }

  if (params.hasNonStrategicFacet) {
    return {
      indexable: false,
      robots: "noindex, follow",
      includeInSitemap: false,
      emitCommercialSchema: false,
      canonicalPath: null,
      reasons: ["excluded_non_strategic_facet"],
    };
  }

  const page = params.page ?? 1;
  if (page > 1) {
    return {
      indexable: true,
      robots: "index, follow",
      includeInSitemap: false,
      emitCommercialSchema: false,
      canonicalPath: `${params.basePath}?page=${page}`,
      reasons: ["eligible_catalog_pagination"],
    };
  }

  return {
    indexable: true,
    robots: "index, follow",
    includeInSitemap: true,
    emitCommercialSchema: false,
    canonicalPath: params.basePath,
    reasons: ["eligible_catalog_listing"],
  };
}

/**
 * Segregação SSR (T04): remove o código de cupom do payload público serializado
 * no HTML anônimo (hydration / JSON-LD / logs).
 */
export function sanitizeCouponForPublicSsr(coupon: Coupon): Coupon {
  return {
    ...coupon,
    code: "",
  };
}

export function sanitizeCouponsForPublicSsr(coupons: readonly Coupon[]): Coupon[] {
  return coupons.map(sanitizeCouponForPublicSsr);
}
