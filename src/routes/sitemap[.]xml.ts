import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

import { CANONICAL_SITE_URL, SITE_URL } from "@/config/site";
import { getCouponStatus } from "@/domain/coupons/coupon-rules";
import { getProductUnavailableReason } from "@/domain/products/product-rules";
import { escapeXml } from "@/lib/seo";
import { categoryService, couponService, productService } from "@/services";
import { listPublishedBlogPostsOp } from "@/services/blog.server";
import { hasLiveCatalog } from "@/services/live-catalog-source";

export interface SitemapEntry {
  path: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
  lastmod?: string;
}

export const STATIC_SITEMAP_ENTRIES: readonly SitemapEntry[] = [
  { path: "/", changefreq: "daily", priority: "1.0" },
  { path: "/ofertas", changefreq: "daily", priority: "0.9" },
  { path: "/categorias", changefreq: "weekly", priority: "0.8" },
  { path: "/cupons", changefreq: "daily", priority: "0.9" },
  { path: "/blog", changefreq: "weekly", priority: "0.8" },
  { path: "/como-funciona", changefreq: "monthly", priority: "0.6" },
  { path: "/sobre-nos", changefreq: "monthly", priority: "0.6" },
  { path: "/ajuda", changefreq: "monthly", priority: "0.6" },
  { path: "/contato", changefreq: "yearly", priority: "0.4" },
  { path: "/afiliados", changefreq: "yearly", priority: "0.4" },
  { path: "/termos", changefreq: "yearly", priority: "0.3" },
  { path: "/privacidade", changefreq: "yearly", priority: "0.3" },
  { path: "/cookies", changefreq: "yearly", priority: "0.3" },
] as const;

export function resolveSitemapOrigin(requestUrl: string): string {
  if (SITE_URL.startsWith("https://")) return SITE_URL;
  try {
    const parsed = new URL(requestUrl);
    const host = parsed.hostname.toLowerCase();
    if (host === "www.pescaoferta.com" || host === "pescaoferta.com") {
      return CANONICAL_SITE_URL;
    }
    return parsed.origin;
  } catch {
    return CANONICAL_SITE_URL;
  }
}

function toIsoDate(value?: string | null): string | undefined {
  if (!value) return undefined;
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return undefined;
  return new Date(parsed).toISOString().slice(0, 10);
}

function pickLatestIsoDate(dates: readonly (string | undefined)[]): string | undefined {
  let latest: string | undefined;
  for (const date of dates) {
    if (date && (!latest || date > latest)) {
      latest = date;
    }
  }
  return latest;
}

export function renderSitemapXml(baseUrl: string, entries: readonly SitemapEntry[]): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const seen = new Set<string>();
  const urls: string[] = [];

  for (const entry of entries) {
    const normalizedPath = entry.path === "/" ? "/" : `/${entry.path.replace(/^\/+/, "")}`;
    if (seen.has(normalizedPath)) continue;
    seen.add(normalizedPath);

    const loc = escapeXml(`${cleanBase}${normalizedPath}`);
    urls.push(
      [
        `  <url>`,
        `    <loc>${loc}</loc>`,
        entry.lastmod ? `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : null,
        entry.changefreq ? `    <changefreq>${entry.changefreq}</changefreq>` : null,
        entry.priority ? `    <priority>${entry.priority}</priority>` : null,
        `  </url>`,
      ]
        .filter(Boolean)
        .join("\n"),
    );
  }

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...urls,
    `</urlset>`,
  ].join("\n");
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const baseUrl = resolveSitemapOrigin(request.url);
        const entries: SitemapEntry[] = STATIC_SITEMAP_ENTRIES.map((entry) => ({ ...entry }));
        const setEntryLastmod = (path: string, lastmod?: string) => {
          if (!lastmod) return;
          const target = entries.find((item) => item.path === path);
          if (target) target.lastmod = lastmod;
        };

        let latestBlogDate: string | undefined;
        let latestProductDate: string | undefined;
        let latestCouponDate: string | undefined;

        // Artigos publicados do blog
        try {
          const posts = await listPublishedBlogPostsOp();
          const postDates: Array<string | undefined> = [];
          for (const post of posts) {
            const lastmod = toIsoDate(post.updatedAt ?? post.publishedAt);
            postDates.push(lastmod);
            entries.push({
              path: `/blog/${post.slug}`,
              changefreq: "monthly",
              priority: "0.7",
              lastmod,
            });
          }
          latestBlogDate = pickLatestIsoDate(postDates);
          setEntryLastmod("/blog", latestBlogDate);
        } catch {
          // Mantém o sitemap principal íntegro se a consulta do blog falhar temporariamente.
        }

        // Hubs indexáveis de categorias
        try {
          const categories = await categoryService.list();
          for (const category of categories) {
            entries.push({
              path: `/categorias/${category.slug}`,
              changefreq: "weekly",
              priority: "0.8",
            });
          }
        } catch {
          // Falha transitória de categorias não deve invalidar o sitemap.
        }

        // Ofertas e cupons publicados do catálogo real (nunca inclui produtos simbólicos).
        if (hasLiveCatalog()) {
          const now = new Date();
          try {
            const products = await productService.list();
            const productDates: Array<string | undefined> = [];
            for (const product of products) {
              if (product.symbolicFallback) continue;
              if (getProductUnavailableReason(product, now)) continue;
              const lastmod = toIsoDate(product.updatedAt ?? product.publishedAt);
              productDates.push(lastmod);
              entries.push({
                path: `/ofertas/${product.slug}`,
                changefreq: "daily",
                priority: "0.8",
                lastmod,
              });
            }
            latestProductDate = pickLatestIsoDate(productDates);
            setEntryLastmod("/ofertas", latestProductDate);
            setEntryLastmod("/categorias", latestProductDate);
          } catch {
            // Falha transitória do catálogo não deve invalidar o sitemap.
          }

          try {
            const coupons = await couponService.list();
            const couponDates: Array<string | undefined> = [];
            for (const coupon of coupons) {
              if (getCouponStatus(coupon, now) === "expired") continue;
              const lastmod = toIsoDate(coupon.checkedAt);
              couponDates.push(lastmod);
              entries.push({
                path: `/cupons/${coupon.slug}`,
                changefreq: "daily",
                priority: "0.7",
                lastmod,
              });
            }
            latestCouponDate = pickLatestIsoDate(couponDates);
            setEntryLastmod("/cupons", latestCouponDate);
          } catch {
            // Falha transitória de cupons não deve invalidar o sitemap.
          }
        }

        setEntryLastmod(
          "/",
          pickLatestIsoDate([latestProductDate, latestCouponDate, latestBlogDate]),
        );

        const xml = renderSitemapXml(baseUrl, entries);

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
