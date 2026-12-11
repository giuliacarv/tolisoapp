import {
  CANONICAL_SITE_URL,
  INSTAGRAM_URL,
  SITE_DOMAIN,
  SITE_NAME,
  SITE_SLOGAN,
  SOCIAL_IMAGE_ALT,
  SOCIAL_IMAGE_URL,
  WHATSAPP_GROUP_URL,
} from "@/config/site";
import { countBlogWords, type PublicBlogPost } from "@/domain/blog";
import { getCouponStatus } from "@/domain/coupons/coupon-rules";
import { getProductUnavailableReason } from "@/domain/products/product-rules";
import type { Coupon, Product } from "@/types";

export interface PageHeadOptions {
  /** Page title (already formatted or including brand). */
  title: string;
  /** Concise meta description (recommended 120-160 characters). */
  description: string;
  /** Route path starting with `/` (e.g. `/ofertas`, `/` for home). */
  path: string;
  /** Open Graph type (defaults to `website`). */
  ogType?: "website" | "article" | "product";
  /** Optional custom social share title (defaults to `title`). */
  shareTitle?: string;
  /** Optional custom social share description (defaults to `description`). */
  shareDescription?: string;
  /** Optional custom OG/Twitter image (must be absolute HTTPS or root-relative). */
  image?: string | null;
  /** Alt text for custom image. */
  imageAlt?: string;
  /** Set true on private, error, soft-404, or filtered search result pages. */
  noindex?: boolean;
  /** Set true with `noindex` on private/auth/admin routes so crawlers do not follow links. */
  nofollow?: boolean;
  /** Extra meta entries (e.g. `article:published_time`, `article:section`). */
  extraMeta?: Array<Record<string, string>>;
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

/** Normalizes any route path into an absolute canonical URL on the canonical origin. */
export function buildCanonicalUrl(path: string, origin = CANONICAL_SITE_URL): string {
  const cleanOrigin = origin.replace(/\/+$/, "");
  if (!path || path === "/") return `${cleanOrigin}/`;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${cleanOrigin}${normalizedPath}`;
}

/** Resolves an absolute image URL suitable for Open Graph, Twitter Cards, and JSON-LD. */
export function resolveSeoImageUrl(
  image?: string | null,
  origin = CANONICAL_SITE_URL,
): string | undefined {
  const raw = image?.trim();
  if (!raw) return undefined;
  if (/^https:\/\//i.test(raw)) return raw;
  if (raw.startsWith("/")) return `${origin.replace(/\/+$/, "")}${raw}`;
  return undefined;
}

/** Normalizes whitespace and trims a text snippet cleanly at word boundaries. */
export function truncateSeoText(text: string, maxLength: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  const sliced = clean.slice(0, Math.max(1, maxLength - 1));
  const lastSpace = sliced.lastIndexOf(" ");
  const cut = lastSpace >= Math.floor(maxLength * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.replace(/[.,;:!?-]+$/, "").trim()}…`;
}

/** Builds a consistent `<title>` with the PescaOferta brand suffix while respecting SERP length. */
export function formatPageTitle(primary: string, maxTotal = 60): string {
  const suffix = ` | ${SITE_NAME}`;
  const clean = primary.replace(/\s+/g, " ").trim();
  if (clean.toLowerCase().includes(SITE_NAME.toLowerCase())) {
    return truncateSeoText(clean, maxTotal);
  }
  const available = maxTotal - suffix.length;
  if (available <= 12) return `${clean}${suffix}`;
  return `${truncateSeoText(clean, available)}${suffix}`;
}

/**
 * Generates standardized head metadata (`meta` + `links`) for TanStack Router routes:
 * - Unique `<title>` and `<meta name="description">`
 * - Explicit `robots` directive (`index, follow` or `noindex, follow` / `noindex, nofollow`)
 * - Complete Open Graph & Twitter Card tags (including `og:image:secure_url`)
 * - Absolute `<link rel="canonical">` and `pt-BR` / `x-default` `hreflang` on indexable pages
 */
export function buildPageHead(options: PageHeadOptions) {
  const canonical = buildCanonicalUrl(options.path);
  const shareTitle = options.shareTitle ?? options.title;
  const shareDescription = options.shareDescription ?? options.description;
  const customImage = resolveSeoImageUrl(options.image);
  const robots = options.noindex
    ? options.nofollow
      ? "noindex, nofollow"
      : "noindex, follow"
    : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

  const meta: Array<Record<string, string>> = [
    { title: options.title },
    { name: "description", content: options.description },
    { name: "robots", content: robots },
    { property: "og:type", content: options.ogType ?? "website" },
    { property: "og:title", content: shareTitle },
    { property: "og:description", content: shareDescription },
    { property: "og:url", content: canonical },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: shareTitle },
    { name: "twitter:description", content: shareDescription },
  ];

  if (customImage) {
    const alt = options.imageAlt || shareTitle;
    meta.push(
      { property: "og:image", content: customImage },
      { property: "og:image:secure_url", content: customImage },
      { property: "og:image:alt", content: alt },
      { name: "twitter:image", content: customImage },
      { name: "twitter:image:alt", content: alt },
    );
  } else if (!options.noindex) {
    meta.push(
      { property: "og:image", content: SOCIAL_IMAGE_URL },
      { property: "og:image:secure_url", content: SOCIAL_IMAGE_URL },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: SOCIAL_IMAGE_ALT },
      { name: "twitter:image", content: SOCIAL_IMAGE_URL },
      { name: "twitter:image:alt", content: SOCIAL_IMAGE_ALT },
    );
  }

  if (options.extraMeta?.length) {
    meta.push(...options.extraMeta);
  }

  const links: Array<Record<string, string>> = options.noindex
    ? []
    : [
        { rel: "canonical", href: canonical },
        { rel: "alternate", hrefLang: "pt-BR", href: canonical },
        { rel: "alternate", hrefLang: "x-default", href: canonical },
      ];

  return { meta, links };
}

/** Minimal head helper for private, auth, or internal routes that must never be indexed. */
export function buildNoIndexHead(title: string, description?: string) {
  return {
    meta: [
      { title: formatPageTitle(title, 65) },
      ...(description ? [{ name: "description", content: description }] : []),
      { name: "robots", content: "noindex, nofollow" },
    ],
  };
}

/** Serializes JSON-LD safely for inline `<script type="application/ld+json">` injection. */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/** Builds a Schema.org `BreadcrumbList` node for JSON-LD graphs. */
export function buildBreadcrumbNode(items: readonly BreadcrumbItem[], origin = CANONICAL_SITE_URL) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: buildCanonicalUrl(item.path, origin),
    })),
  };
}

/** Home JSON-LD `@graph`: Organization + WebSite (with SearchAction) + WebPage. */
export function buildHomeStructuredData(
  title: string,
  description: string,
  origin = CANONICAL_SITE_URL,
): string {
  const homeUrl = buildCanonicalUrl("/", origin);
  const orgId = `${homeUrl}#organization`;
  const websiteId = `${homeUrl}#website`;
  const pageId = `${homeUrl}#webpage`;
  const sameAs = [INSTAGRAM_URL, WHATSAPP_GROUP_URL].filter((value): value is string =>
    Boolean(value),
  );

  return serializeJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": orgId,
        name: SITE_NAME,
        alternateName: [SITE_DOMAIN],
        url: homeUrl,
        slogan: SITE_SLOGAN,
        description,
        logo: {
          "@type": "ImageObject",
          url: `${origin.replace(/\/+$/, "")}/apple-touch-icon.png`,
          width: 180,
          height: 180,
        },
        image: {
          "@type": "ImageObject",
          url: SOCIAL_IMAGE_URL,
          width: 1200,
          height: 630,
          caption: SOCIAL_IMAGE_ALT,
        },
        ...(sameAs.length > 0 ? { sameAs } : {}),
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: homeUrl,
        name: SITE_NAME,
        alternateName: SITE_DOMAIN,
        description,
        inLanguage: "pt-BR",
        publisher: { "@id": orgId },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${origin.replace(/\/+$/, "")}/ofertas?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "WebPage",
        "@id": pageId,
        url: homeUrl,
        name: title,
        description,
        inLanguage: "pt-BR",
        isPartOf: { "@id": websiteId },
        about: { "@id": orgId },
      },
    ],
  });
}

/** Generic structured data `@graph` for collection, about, contact, or editorial pages. */
export function buildWebPageStructuredData(params: {
  type: "WebPage" | "CollectionPage" | "AboutPage" | "ContactPage" | "Blog";
  title: string;
  description: string;
  path: string;
  breadcrumbs: readonly BreadcrumbItem[];
  origin?: string;
}): string {
  const origin = params.origin ?? CANONICAL_SITE_URL;
  const homeUrl = buildCanonicalUrl("/", origin);
  const pageUrl = buildCanonicalUrl(params.path, origin);

  return serializeJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": params.type,
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: params.title,
        description: params.description,
        inLanguage: "pt-BR",
        isPartOf: { "@id": `${homeUrl}#website` },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
      },
      {
        "@id": `${pageUrl}#breadcrumb`,
        ...buildBreadcrumbNode(params.breadcrumbs, origin),
      },
    ],
  });
}

/**
 * Structured data for `/ofertas/$slug`.
 * Governance rule (`04_QA_E_CRITERIOS_DE_ACEITE.md`): symbolic fallback records
 * MUST NEVER be emitted as commercial `Product`/`Offer` price/availability claims;
 * only real live-catalog products emit `Product` + `Offer` markup.
 */
export function buildProductDetailStructuredData(
  product: Product,
  origin = CANONICAL_SITE_URL,
): string {
  const pageUrl = buildCanonicalUrl(`/ofertas/${product.slug}`, origin);
  const breadcrumbNode = {
    "@id": `${pageUrl}#breadcrumb`,
    ...buildBreadcrumbNode(
      [
        { name: "Início", path: "/" },
        { name: "Ofertas", path: "/ofertas" },
        { name: product.name, path: `/ofertas/${product.slug}` },
      ],
      origin,
    ),
  };

  if (product.symbolicFallback) {
    return serializeJsonLd({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          "@id": `${pageUrl}#webpage`,
          url: pageUrl,
          name: product.name,
          description: truncateSeoText(product.description, 160),
          inLanguage: "pt-BR",
          breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        },
        breadcrumbNode,
      ],
    });
  }

  const unavailableReason = getProductUnavailableReason(product);
  const imageUrl = resolveSeoImageUrl(product.image, origin);
  const priceValidUntil =
    product.expiresAt && Number.isFinite(Date.parse(product.expiresAt))
      ? new Date(product.expiresAt).toISOString().slice(0, 10)
      : undefined;

  return serializeJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${pageUrl}#product`,
        name: product.name,
        description: truncateSeoText(product.description, 320),
        category: product.category,
        ...(imageUrl ? { image: [imageUrl] } : {}),
        offers: {
          "@type": "Offer",
          url: pageUrl,
          priceCurrency: "BRL",
          price: Number(product.currentPrice.toFixed(2)),
          ...(priceValidUntil ? { priceValidUntil } : {}),
          availability: unavailableReason
            ? "https://schema.org/OutOfStock"
            : "https://schema.org/InStock",
          seller: {
            "@type": "Organization",
            name: product.store,
          },
        },
      },
      breadcrumbNode,
    ],
  });
}

/** Structured data `@graph` for `/cupons/$slug`: WebPage + Offer + BreadcrumbList. */
export function buildCouponDetailStructuredData(
  coupon: Coupon,
  origin = CANONICAL_SITE_URL,
): string {
  const homeUrl = buildCanonicalUrl("/", origin);
  const pageUrl = buildCanonicalUrl(`/cupons/${coupon.slug}`, origin);
  const status = getCouponStatus(coupon);
  const validThrough =
    coupon.expiresAt && Number.isFinite(Date.parse(coupon.expiresAt))
      ? new Date(coupon.expiresAt).toISOString()
      : undefined;

  return serializeJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: `Cupom ${coupon.store}: ${coupon.title}`,
        description: truncateSeoText(coupon.description, 160),
        inLanguage: "pt-BR",
        isPartOf: { "@id": `${homeUrl}#website` },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        mainEntity: { "@id": `${pageUrl}#offer` },
      },
      {
        "@type": "Offer",
        "@id": `${pageUrl}#offer`,
        name: `Cupom ${coupon.store}: ${coupon.title}`,
        description: truncateSeoText(coupon.description || coupon.terms, 320),
        url: pageUrl,
        priceCurrency: "BRL",
        availability:
          status === "expired" ? "https://schema.org/Discontinued" : "https://schema.org/InStock",
        ...(validThrough ? { validThrough } : {}),
        seller: {
          "@type": "Organization",
          name: coupon.store,
        },
      },
      {
        "@id": `${pageUrl}#breadcrumb`,
        ...buildBreadcrumbNode(
          [
            { name: "Início", path: "/" },
            { name: "Cupons", path: "/cupons" },
            { name: coupon.title, path: `/cupons/${coupon.slug}` },
          ],
          origin,
        ),
      },
    ],
  });
}

/** Structured data `@graph` for `/blog/$slug`: BlogPosting + BreadcrumbList. */
export function buildBlogPostStructuredData(
  post: PublicBlogPost,
  origin = CANONICAL_SITE_URL,
): string {
  const homeUrl = buildCanonicalUrl("/", origin);
  const pageUrl = buildCanonicalUrl(`/blog/${post.slug}`, origin);
  const coverUrl = resolveSeoImageUrl(post.coverImageUrl, origin) ?? SOCIAL_IMAGE_URL;
  const wordCount = countBlogWords(post.contentMarkdown);
  const isEditorialTeam =
    /^equipe\b/i.test(post.authorName.trim()) ||
    post.authorName.trim().toLowerCase() === SITE_NAME.toLowerCase();

  return serializeJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${pageUrl}#article`,
        headline: post.title,
        description: post.seoDescription || post.excerpt,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        author: isEditorialTeam
          ? {
              "@type": "Organization",
              "@id": `${homeUrl}#organization`,
              name: post.authorName,
              url: homeUrl,
            }
          : {
              "@type": "Person",
              name: post.authorName,
            },
        publisher: {
          "@type": "Organization",
          "@id": `${homeUrl}#organization`,
          name: SITE_NAME,
          url: homeUrl,
          logo: {
            "@type": "ImageObject",
            url: `${origin.replace(/\/+$/, "")}/apple-touch-icon.png`,
            width: 180,
            height: 180,
          },
        },
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": pageUrl,
        },
        image: [coverUrl],
        articleSection: post.categoryLabel,
        ...(post.tags.length > 0 ? { keywords: post.tags.join(", ") } : {}),
        ...(wordCount > 0 ? { wordCount } : {}),
        ...(post.readingTimeMinutes > 0 ? { timeRequired: `PT${post.readingTimeMinutes}M` } : {}),
        inLanguage: "pt-BR",
      },
      {
        "@id": `${pageUrl}#breadcrumb`,
        ...buildBreadcrumbNode(
          [
            { name: "Início", path: "/" },
            { name: "Blog", path: "/blog" },
            { name: post.categoryLabel, path: `/blog?categoria=${post.category}` },
            { name: post.title, path: `/blog/${post.slug}` },
          ],
          origin,
        ),
      },
    ],
  });
}

/** Escapes XML special characters for safe sitemap output. */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
