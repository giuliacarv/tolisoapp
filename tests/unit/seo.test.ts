import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { imageSize } from "image-size";
import { describe, expect, it } from "vitest";

import { CANONICAL_SITE_URL, SITE_NAME, SITE_SLOGAN, SOCIAL_IMAGE_URL } from "@/config/site";
import type { PublicBlogPost } from "@/domain/blog";
import {
  buildBlogPostStructuredData,
  buildCanonicalUrl,
  buildCouponDetailStructuredData,
  buildHomeStructuredData,
  buildNoIndexHead,
  buildPageHead,
  buildProductDetailStructuredData,
  buildWebPageStructuredData,
  escapeXml,
  formatPageTitle,
  truncateSeoText,
} from "@/lib/seo";
import {
  STATIC_SITEMAP_ENTRIES,
  renderSitemapXml,
  resolveSitemapOrigin,
} from "@/routes/sitemap[.]xml";
import {
  applySeoAndSecurityHeaders,
  isNonCanonicalPublicHost,
  resolveCanonicalHostRedirect,
  resolveTrailingSlashRedirect,
} from "@/server";
import type { Coupon, Product } from "@/types";

const SAMPLE_LIVE_PRODUCT: Product = {
  id: "prod-live-1",
  slug: "air-fryer-4l-philips",
  name: "Fritadeira Air Fryer 4L",
  store: "Amazon",
  storeId: "amazon",
  category: "Casa e Cozinha",
  categoryId: "casa",
  description: "Fritadeira elétrica sem óleo com cesto removível e controle de temperatura.",
  image: "https://cdn.pescaoferta.com/img/air-fryer.jpg",
  originalPrice: 499.9,
  currentPrice: 299.9,
  discountPercentage: 40,
  creditsRequired: 2,
  expiresAt: "2099-12-31T23:59:59.000Z",
  featured: false,
  publishedAt: "2026-12-08T12:00:00.000Z",
  verified: true,
  symbolicFallback: false,
};

const SAMPLE_COUPON: Coupon = {
  id: "cup-1",
  slug: "amazon-15-off",
  storeId: "amazon",
  store: "Amazon",
  title: "15% OFF em eletrônicos selecionados",
  description: "Válido em pedidos acima de R$ 200 na loja oficial.",
  terms: "Uso único por conta.",
  discountType: "percentage",
  discountValue: 15,
  minimumPurchase: 200,
  code: "PESCA15",
  destinationUrl: "https://www.amazon.com.br/deals",
  expiresAt: "2099-12-31T23:59:59.000Z",
  checkedAt: "2026-12-09T10:00:00.000Z",
  validated: true,
  creditsRequired: 1,
};

const SAMPLE_BLOG_POST: PublicBlogPost = {
  id: "post-1",
  slug: "como-identificar-falsa-promocao",
  title: "Como identificar uma falsa promoção antes de comprar",
  excerpt: "Aprenda a checar histórico de preços, frete e condições reais de cupom.",
  contentMarkdown: "## Confira o preço final\n\nSempre some o frete e compare condições.",
  category: "comprar-melhor",
  categoryLabel: "Comprar melhor",
  tags: ["promocoes", "economia"],
  coverImageUrl: "https://pescaoferta.com/og-pescaoferta.jpg",
  coverImageAlt: "Guia de falsas promoções na PescaOferta",
  authorName: "Equipe PescaOferta",
  seoTitle: null,
  seoDescription: null,
  featured: true,
  readingTimeMinutes: 4,
  publishedAt: "2026-12-08T12:00:00.000Z",
  updatedAt: "2026-12-09T10:00:00.000Z",
};

describe("identidade e ativos SEO (PescaOferta / pescaoferta.com)", () => {
  it("mantém nome canônico PescaOferta, origem oficial e imagem OG existente", () => {
    expect(SITE_NAME).toBe("PescaOferta");
    expect(SITE_SLOGAN).toBe("Desconto de verdade. Sem história de pescador.");
    expect(CANONICAL_SITE_URL).toMatch(/^https:\/\//);
    expect(SOCIAL_IMAGE_URL).toMatch(/\/og-pescaoferta\.jpg$/);

    const ogImagePath = resolve(process.cwd(), "public/og-pescaoferta.jpg");
    expect(existsSync(ogImagePath)).toBe(true);
    const ogBuffer = readFileSync(ogImagePath);
    const dimensions = imageSize(ogBuffer);
    expect(dimensions.type).toBe("jpg");
    expect(dimensions.width).toBe(1200);
    expect(dimensions.height).toBe(630);
    // WhatsApp e crawlers sociais exigem imagem leve (< 300 KB) para gerar prévia confiável.
    expect(statSync(ogImagePath).size).toBeLessThan(300_000);

    // Asset legado da marca antiga não deve permanecer nem ser referenciado por nenhuma rota.
    expect(existsSync(resolve(process.cwd(), "public/og-descontai.jpg"))).toBe(false);
    const routesDir = resolve(process.cwd(), "src/routes");
    for (const file of readdirSync(routesDir)) {
      if (!file.endsWith(".ts") && !file.endsWith(".tsx")) continue;
      const source = readFileSync(resolve(routesDir, file), "utf8");
      expect(source, `Rota ${file} ainda referencia og-descontai`).not.toContain("og-descontai");
    }
  });

  it("valida robots.txt sem conflito Disallow x noindex, manifest.webmanifest e llms.txt", () => {
    const robots = readFileSync(resolve(process.cwd(), "public/robots.txt"), "utf8");
    expect(robots).toContain("Sitemap: https://pescaoferta.com/sitemap.xml");
    for (const blocked of [
      "/admin",
      "/api/",
      "/_serverFn",
      "/auth/callback",
      "/confirmar-email",
      "/recuperar-senha",
      "/redefinir-senha",
    ]) {
      expect(robots).toContain(`Disallow: ${blocked}`);
    }
    // Rotas HTML com links internos e `X-Robots-Tag: noindex, nofollow` permanecem
    // rastreáveis para que o Google leia o noindex e remova/ignore a URL sem aviso de bloqueio.
    for (const crawlableNoindexOrRedirect of [
      "/entrar",
      "/criar-conta",
      "/minha-conta",
      "/favoritos",
      "/design-system",
      "/faq",
      "/homepage2",
      "/homepage3",
    ]) {
      expect(robots).not.toContain(`Disallow: ${crawlableNoindexOrRedirect}`);
    }

    const manifest = JSON.parse(
      readFileSync(resolve(process.cwd(), "public/manifest.webmanifest"), "utf8"),
    ) as {
      short_name: string;
      lang: string;
      theme_color: string;
      icons: Array<{ src: string; sizes: string; type: string }>;
    };
    expect(manifest.short_name).toBe("PescaOferta");
    expect(manifest.lang).toBe("pt-BR");
    expect(manifest.theme_color).toBe("#0B6B3E");
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);

    const icoPath = resolve(process.cwd(), "public/favicon.ico");
    expect(existsSync(icoPath)).toBe(true);
    const icoHeader = readFileSync(icoPath).subarray(0, 4);
    expect([...icoHeader]).toEqual([0, 0, 1, 0]);

    const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    for (const icon of manifest.icons) {
      const assetPath = resolve(process.cwd(), "public", icon.src.replace(/^\/+/, ""));
      expect(existsSync(assetPath)).toBe(true);
      if (icon.type === "image/png") {
        const png = readFileSync(assetPath);
        expect([...png.subarray(0, 8)]).toEqual(pngSignature);
        const width = png.readUInt32BE(16);
        const height = png.readUInt32BE(20);
        expect(icon.sizes).toBe(`${width}x${height}`);
        // iOS preenche transparência de apple-touch-icon com preto; exige PNG opaco (RGB = 2).
        if (icon.src === "/apple-touch-icon.png") {
          expect(png[25]).toBe(2);
        }
      }
    }

    const llms = readFileSync(resolve(process.cwd(), "public/llms.txt"), "utf8");
    expect(llms).toContain("https://pescaoferta.com");
    expect(llms).toContain("PescaOferta");
    expect(llms).toContain("https://pescaoferta.com/categorias/eletronicos");
    expect(llms).toContain("https://pescaoferta.com/sitemap.xml");
  });
});

describe("helpers de metadados e canonical (src/lib/seo.ts)", () => {
  it("normaliza URLs canônicas absolutas", () => {
    expect(buildCanonicalUrl("/", "https://pescaoferta.com")).toBe("https://pescaoferta.com/");
    expect(buildCanonicalUrl("/ofertas", "https://pescaoferta.com/")).toBe(
      "https://pescaoferta.com/ofertas",
    );
    expect(buildCanonicalUrl("cupons", "https://pescaoferta.com")).toBe(
      "https://pescaoferta.com/cupons",
    );
  });

  it("formata títulos com marca única e respeita limite de caracteres", () => {
    const title = formatPageTitle("Oferta muito longa de um produto com especificações extras", 60);
    expect(title.length).toBeLessThanOrEqual(60);
    expect(title).toMatch(/\| PescaOferta$/);
    expect(formatPageTitle("PescaOferta | Descontos reais", 60)).toBe(
      "PescaOferta | Descontos reais",
    );
    expect(truncateSeoText("  espaços   duplos  ", 40)).toBe("espaços duplos");
  });

  it("gera head indexável completo com canonical, hreflang pt-BR e OG/Twitter sem dimensões erradas em imagem customizada", () => {
    const customHead = buildPageHead({
      title: "Ofertas Online | PescaOferta",
      description: "Confira ofertas e promoções reais na PescaOferta.",
      path: "/ofertas",
      image: "https://cdn.pescaoferta.com/cover.webp",
      imageAlt: "Capa de ofertas",
    });

    expect(customHead.links).toEqual([
      { rel: "canonical", href: `${CANONICAL_SITE_URL}/ofertas` },
      { rel: "alternate", hrefLang: "pt-BR", href: `${CANONICAL_SITE_URL}/ofertas` },
      { rel: "alternate", hrefLang: "x-default", href: `${CANONICAL_SITE_URL}/ofertas` },
    ]);
    expect(customHead.meta).toContainEqual({
      name: "robots",
      content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    });
    expect(customHead.meta).toContainEqual({
      property: "og:image:secure_url",
      content: "https://cdn.pescaoferta.com/cover.webp",
    });
    expect(customHead.meta.some((entry) => entry.property === "og:image:type")).toBe(false);

    const defaultHead = buildPageHead({
      title: "Ofertas Online | PescaOferta",
      description: "Confira ofertas e promoções reais na PescaOferta.",
      path: "/ofertas",
    });
    expect(defaultHead.meta).toContainEqual({
      property: "og:image:type",
      content: "image/jpeg",
    });
    expect(defaultHead.meta).toContainEqual({
      property: "og:image:width",
      content: "1200",
    });
  });

  it("gera head noindex sem canonical/hreflang conflitante para buscas e páginas privadas", () => {
    const searchHead = buildPageHead({
      title: "Busca: air fryer | PescaOferta",
      description: "Resultados de busca.",
      path: "/ofertas",
      noindex: true,
    });
    expect(searchHead.links).toEqual([]);
    expect(searchHead.meta).toContainEqual({ name: "robots", content: "noindex, follow" });

    const privateHead = buildNoIndexHead("Minha conta");
    expect(privateHead.meta).toContainEqual({ name: "robots", content: "noindex, nofollow" });
    expect(privateHead.meta).toContainEqual({ title: "Minha conta | PescaOferta" });
  });
});

describe("dados estruturados JSON-LD", () => {
  it("gera @graph da Home com Organization, WebSite+SearchAction e WebPage seguros", () => {
    const raw = buildHomeStructuredData(
      "PescaOferta",
      "Descrição <script>",
      "https://pescaoferta.com",
    );
    expect(raw).not.toContain("<script>");
    const parsed = JSON.parse(raw) as { "@graph": Array<Record<string, unknown>> };
    const types = parsed["@graph"].map((node) => node["@type"]);
    expect(types).toEqual(["Organization", "WebSite", "WebPage"]);

    const org = parsed["@graph"][0] as {
      logo?: { url?: string; width?: number; height?: number };
    };
    expect(org.logo).toMatchObject({
      url: "https://pescaoferta.com/apple-touch-icon.png",
      width: 180,
      height: 180,
    });

    const website = parsed["@graph"][1] as {
      potentialAction?: { target?: { urlTemplate?: string } };
    };
    expect(website.potentialAction?.target?.urlTemplate).toBe(
      "https://pescaoferta.com/ofertas?q={search_term_string}",
    );
  });

  it("nunca emite schema Product/Offer para registros simbólicos (governança editorial)", () => {
    const symbolic: Product = { ...SAMPLE_LIVE_PRODUCT, symbolicFallback: true };
    const parsed = JSON.parse(
      buildProductDetailStructuredData(symbolic, "https://pescaoferta.com"),
    ) as { "@graph": Array<Record<string, unknown>> };
    const types = parsed["@graph"].map((node) => node["@type"]);
    expect(types).toEqual(["WebPage", "BreadcrumbList"]);
    expect(types).not.toContain("Product");
  });

  it("emite Product + Offer + BreadcrumbList para produtos reais do catálogo ao vivo", () => {
    const parsed = JSON.parse(
      buildProductDetailStructuredData(SAMPLE_LIVE_PRODUCT, "https://pescaoferta.com"),
    ) as { "@graph": Array<Record<string, unknown>> };
    const productNode = parsed["@graph"].find((node) => node["@type"] === "Product") as {
      offers?: { priceCurrency?: string; price?: number; availability?: string };
    };
    expect(productNode?.offers?.priceCurrency).toBe("BRL");
    expect(productNode?.offers?.price).toBe(299.9);
    expect(productNode?.offers?.availability).toBe("https://schema.org/InStock");

    const expired: Product = { ...SAMPLE_LIVE_PRODUCT, expiresAt: "2020-01-01T00:00:00.000Z" };
    const expiredParsed = JSON.parse(
      buildProductDetailStructuredData(expired, "https://pescaoferta.com"),
    ) as { "@graph": Array<Record<string, unknown>> };
    const expiredNode = expiredParsed["@graph"].find((node) => node["@type"] === "Product") as {
      offers?: { availability?: string };
    };
    expect(expiredNode?.offers?.availability).toBe("https://schema.org/OutOfStock");
  });

  it("emite WebPage + Offer + BreadcrumbList para cupons ativos e expirados", () => {
    const activeParsed = JSON.parse(
      buildCouponDetailStructuredData(SAMPLE_COUPON, "https://pescaoferta.com"),
    ) as { "@graph": Array<Record<string, unknown>> };
    expect(activeParsed["@graph"].map((n) => n["@type"])).toEqual([
      "WebPage",
      "Offer",
      "BreadcrumbList",
    ]);
    const activeOffer = activeParsed["@graph"][1] as { availability?: string };
    expect(activeOffer.availability).toBe("https://schema.org/InStock");

    const expiredParsed = JSON.parse(
      buildCouponDetailStructuredData(
        { ...SAMPLE_COUPON, expiresAt: "2020-01-01T00:00:00.000Z" },
        "https://pescaoferta.com",
      ),
    ) as { "@graph": Array<Record<string, unknown>> };
    const expiredOffer = expiredParsed["@graph"][1] as { availability?: string };
    expect(expiredOffer.availability).toBe("https://schema.org/Discontinued");
  });

  it("gera BlogPosting com Organization/Person coerente, wordCount e BreadcrumbList alinhado", () => {
    const teamRaw = buildBlogPostStructuredData(SAMPLE_BLOG_POST, "https://pescaoferta.com");
    const teamParsed = JSON.parse(teamRaw) as { "@graph": Array<Record<string, unknown>> };
    expect(teamParsed["@graph"].map((n) => n["@type"])).toEqual(["BlogPosting", "BreadcrumbList"]);
    const teamArticle = teamParsed["@graph"][0] as {
      author?: { "@type"?: string };
      wordCount?: number;
    };
    expect(teamArticle.author?.["@type"]).toBe("Organization");
    expect(teamArticle.wordCount).toBeGreaterThan(0);

    const breadcrumb = teamParsed["@graph"][1] as { itemListElement?: Array<{ name?: string }> };
    expect(breadcrumb.itemListElement?.map((item) => item.name)).toEqual([
      "Início",
      "Blog",
      "Comprar melhor",
      SAMPLE_BLOG_POST.title,
    ]);

    const personParsed = JSON.parse(
      buildBlogPostStructuredData(
        { ...SAMPLE_BLOG_POST, authorName: "Giulia Carvalho" },
        "https://pescaoferta.com",
      ),
    ) as { "@graph": Array<{ author?: { "@type"?: string } }> };
    expect(personParsed["@graph"][0]?.author?.["@type"]).toBe("Person");

    const pageRaw = buildWebPageStructuredData({
      type: "CollectionPage",
      title: "Ofertas",
      description: "Lista de ofertas",
      path: "/ofertas",
      breadcrumbs: [
        { name: "Início", path: "/" },
        { name: "Ofertas", path: "/ofertas" },
      ],
      origin: "https://pescaoferta.com",
    });
    const pageParsed = JSON.parse(pageRaw) as { "@graph": Array<Record<string, unknown>> };
    expect(pageParsed["@graph"].map((n) => n["@type"])).toEqual([
      "CollectionPage",
      "BreadcrumbList",
    ]);
  });
});

describe("sitemap.xml e cabeçalhos HTTP de SEO no servidor", () => {
  it("exclui rotas de redirecionamento e privadas do sitemap estático e escapa XML", () => {
    const paths = STATIC_SITEMAP_ENTRIES.map((entry) => entry.path);
    expect(paths).toContain("/");
    expect(paths).toContain("/ofertas");
    expect(paths).toContain("/categorias");
    expect(paths).toContain("/cupons");
    expect(paths).toContain("/blog");
    expect(paths).toContain("/sobre-nos");
    expect(paths).toContain("/ajuda");
    for (const forbidden of [
      "/creditos",
      "/faq",
      "/homepage2",
      "/homepage3",
      "/admin",
      "/minha-conta",
      "/favoritos",
      "/entrar",
      "/criar-conta",
      "/design-system",
    ]) {
      expect(paths).not.toContain(forbidden);
    }

    expect(escapeXml("a&b<c>\"'")).toBe("a&amp;b&lt;c&gt;&quot;&apos;");
    const xml = renderSitemapXml("https://pescaoferta.com/", [
      { path: "/", priority: "1.0" },
      { path: "/", priority: "0.5" },
      { path: "/ofertas/item&1", lastmod: "2026-12-09" },
    ]);
    expect(xml.match(/<loc>/g)).toHaveLength(2);
    expect(xml).toContain("<loc>https://pescaoferta.com/ofertas/item&amp;1</loc>");
    expect(xml).toContain("<lastmod>2026-12-09</lastmod>");
    expect(resolveSitemapOrigin("https://www.pescaoferta.com/sitemap.xml")).toBe(
      "https://pescaoferta.com",
    );
    expect(resolveSitemapOrigin("https://pescaoferta.com/sitemap.xml")).toBe(
      "https://pescaoferta.com",
    );
  });

  it("redireciona www.pescaoferta.com e normaliza barras finais em salto único", () => {
    const wwwReq = new Request("https://www.pescaoferta.com/ofertas?q=fone");
    expect(resolveCanonicalHostRedirect(wwwReq)).toBe(`${CANONICAL_SITE_URL}/ofertas?q=fone`);

    const wwwTrailingReq = new Request("https://www.pescaoferta.com/blog/");
    expect(resolveCanonicalHostRedirect(wwwTrailingReq)).toBe(`${CANONICAL_SITE_URL}/blog`);

    const forwardedReq = new Request("http://127.0.0.1:8080/cupons", {
      headers: { "x-forwarded-host": "www.pescaoferta.com" },
    });
    expect(resolveCanonicalHostRedirect(forwardedReq)).toBe(`${CANONICAL_SITE_URL}/cupons`);

    const apexReq = new Request("https://pescaoferta.com/ofertas");
    expect(resolveCanonicalHostRedirect(apexReq)).toBeNull();

    expect(resolveTrailingSlashRedirect(new Request("https://pescaoferta.com/blog/"))).toBe(
      "/blog",
    );
    expect(resolveTrailingSlashRedirect(new Request("https://pescaoferta.com/ofertas/?q=tv"))).toBe(
      "/ofertas?q=tv",
    );
    expect(resolveTrailingSlashRedirect(new Request("https://pescaoferta.com/"))).toBeNull();
    expect(resolveTrailingSlashRedirect(new Request("https://pescaoferta.com/api/v1/"))).toBeNull();
    expect(
      resolveTrailingSlashRedirect(
        new Request("https://pescaoferta.com/blog/", { method: "POST" }),
      ),
    ).toBeNull();
  });

  it("detecta hosts de preview/staging e aplica cabeçalhos de segurança e X-Robots-Tag", () => {
    expect(
      isNonCanonicalPublicHost(new Request("https://preview--toliso.netlify.app/ofertas")),
    ).toBe(true);
    expect(isNonCanonicalPublicHost(new Request("https://pescaoferta.com/ofertas"))).toBe(false);
    expect(isNonCanonicalPublicHost(new Request("http://127.0.0.1:8080/ofertas"))).toBe(false);

    const publicRes = applySeoAndSecurityHeaders(
      new Response("<html></html>", { status: 200, headers: { "content-type": "text/html" } }),
      "/ofertas",
    );
    expect(publicRes.headers.get("x-content-type-options")).toBe("nosniff");
    expect(publicRes.headers.get("x-frame-options")).toBe("SAMEORIGIN");
    expect(publicRes.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(publicRes.headers.get("x-robots-tag")).toBeNull();

    const previewRes = applySeoAndSecurityHeaders(
      new Response("<html></html>", { status: 200, headers: { "content-type": "text/html" } }),
      "/ofertas",
      { nonCanonicalHost: true },
    );
    expect(previewRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");

    const notFoundRes = applySeoAndSecurityHeaders(
      new Response("<html>404</html>", { status: 404, headers: { "content-type": "text/html" } }),
      "/nao-existe",
    );
    expect(notFoundRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");

    const privateRes = applySeoAndSecurityHeaders(
      new Response("<html>admin</html>", { status: 200, headers: { "content-type": "text/html" } }),
      "/admin",
    );
    expect(privateRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(privateRes.headers.get("cache-control")).toBe("private, no-store");
    expect(privateRes.headers.get("referrer-policy")).toBe("no-referrer");
  });
});
