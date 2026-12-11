import { expect, test } from "@playwright/test";

import { gotoStable } from "./utils/stabilize";

test.describe("SEO técnico, SSR, HTTP 404 real e hubs de categorias", () => {
  test("entrega HTML SSR real sem skeletons vazios, carrega apenas fonte pública e protege buscas com noindex", async ({
    request,
  }) => {
    const homeRes = await request.get("/");
    expect(homeRes.status()).toBe(200);
    const homeHtml = await homeRes.text();
    expect(homeHtml).toContain("Bricolage+Grotesque");
    expect(homeHtml).not.toContain("DM+Sans");
    expect(homeHtml).not.toContain("Space+Grotesk");
    expect(homeHtml).toContain("/categorias/eletronicos");
    expect(homeHtml).toContain("/ofertas/");
    expect(homeHtml).toContain('href="/favicon.ico"');
    expect(homeHtml).toContain('href="/favicon.png"');
    expect(homeHtml).toContain('href="/apple-touch-icon.png"');

    for (const asset of ["/favicon.ico", "/favicon.png", "/apple-touch-icon.png"]) {
      const res = await request.get(asset);
      expect(res.status(), `Esperado HTTP 200 em ${asset}`).toBe(200);
      expect(res.headers()["content-type"]).toMatch(/^image\//);
    }

    const blogSearchRes = await request.get("/blog?q=frete");
    expect(blogSearchRes.status()).toBe(200);
    const blogSearchHtml = await blogSearchRes.text();
    expect(blogSearchHtml).toContain('content="noindex, follow"');

    const ofertasSearchRes = await request.get("/ofertas?q=fone");
    expect(ofertasSearchRes.status()).toBe(200);
    const ofertasSearchHtml = await ofertasSearchRes.text();
    expect(ofertasSearchHtml).toContain('content="noindex, follow"');
  });

  test("retorna HTTP 404 real com X-Robots-Tag noindex em slugs inexistentes e 301 em barras finais/atalhos", async ({
    request,
  }) => {
    for (const missingPath of [
      "/blog/slug-inexistente-seo",
      "/ofertas/slug-inexistente-seo",
      "/cupons/slug-inexistente-seo",
      "/categorias/slug-inexistente-seo",
    ]) {
      const res = await request.get(missingPath);
      expect(res.status(), `Esperado HTTP 404 em ${missingPath}`).toBe(404);
      expect(res.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    }

    const trailingSlash = await request.get("/blog/", { maxRedirects: 0 });
    expect(trailingSlash.status()).toBe(301);
    expect(trailingSlash.headers().location).toBe("/blog");

    const creditosRedirect = await request.get("/creditos", { maxRedirects: 0 });
    expect(creditosRedirect.status()).toBe(301);

    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain("/categorias/eletronicos</loc>");
    expect(sitemapXml).toContain("/blog</loc>");
  });

  test("renderiza hub indexável /categorias/$slug com canonical, JSON-LD, links irmãos e marca produto simbólico como noindex", async ({
    page,
    request,
  }) => {
    await gotoStable(page, "/categorias/eletronicos");
    await expect(
      page.getByRole("heading", { name: "Ofertas de Eletrônicos", level: 1 }),
    ).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/categorias\/eletronicos$/,
    );

    const jsonLdRaw = await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent();
    expect(jsonLdRaw).toContain("CollectionPage");
    expect(jsonLdRaw).toContain("BreadcrumbList");

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);

    const productLinks = page.locator('main a[href^="/ofertas/"]');
    const productLinkCount = await productLinks.count();
    expect(productLinkCount).toBeGreaterThan(0);
    const firstProductHref = await productLinks.first().getAttribute("href");
    expect(firstProductHref).toBeTruthy();
    const detailRes = await request.get(firstProductHref!);
    expect(detailRes.status()).toBe(200);
    const detailHtml = await detailRes.text();
    expect(detailHtml).toContain("application/ld+json");
    // Em catálogo simbólico de fallback (fora do modo design-preview), a página recebe noindex.
    if (!firstProductHref!.startsWith("/ofertas/pre_")) {
      expect(detailHtml).toContain('content="noindex, follow"');
    }
  });
});
