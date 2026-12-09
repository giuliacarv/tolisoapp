import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-start/server")>()),
  getCookie: vi.fn(() => "owner"),
}));
vi.mock("@/services/account.server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/account.server")>()),
  accountConfiguration: vi.fn(() => ({ kind: "missing" as const })),
}));

import { parseCaptureInput } from "@/domain/extraction/text-parser";
import { classifyAndCanonicalizeUrl } from "@/domain/extraction/url-classifier";
import { buildCaptureBookmarkletHref, decodeBrowserClipHash } from "@/lib/admin-bookmarklet";
import { captureOpportunitiesOp } from "@/services/admin-operations.server";
import {
  clearRuntimeAiHealthForTests,
  estimateAiCallReservationUsd,
  estimateAiCostUsd,
  getAiEnrichmentStatus,
  getRuntimeAiHealthSnapshot,
  runOptionalAiEnrichment,
  sanitizeAiProviderHealthRecord,
  testAiProviderConnection,
} from "@/services/extraction/ai-enrichment.server";
import { extractStructuredMetadataFromHtml } from "@/services/extraction/html-extractor.server";
import { runExtractionPipeline } from "@/services/extraction/router.server";
import {
  assertSafeOutboundUrl,
  isPrivateOrReservedIp,
  safeFetchDocument,
} from "@/services/extraction/url-security.server";
import { createInitialLocalState, setLocalStatePathForTests } from "@/services/admin-store.server";

const STORES = createInitialLocalState().stores.map((s) => ({
  ...s,
  extractionAllowed: true,
  permissionReference: "Autorização apenas da fixture isolada",
}));

describe("Segurança de extração (SSRF, DNS rebinding, redirects, limites, anti-bypass)", () => {
  it("bloqueia IPs privados, loopback, link-local/metadata e IPv6 reservados", () => {
    const blocked = [
      "127.0.0.1",
      "10.0.0.5",
      "172.16.0.1",
      "192.168.1.10",
      "169.254.169.254",
      "100.64.0.1",
      "0.0.0.0",
      "::1",
      "::",
      "fc00::1",
      "fe80::1",
      "::ffff:127.0.0.1",
      "::ffff:169.254.169.254",
    ];
    for (const ip of blocked) {
      expect(isPrivateOrReservedIp(ip), `deveria bloquear ${ip}`).toBe(true);
    }
    expect(isPrivateOrReservedIp("93.184.216.34")).toBe(false);
    expect(isPrivateOrReservedIp("1.1.1.1")).toBe(false);
  });

  it("rejeita protocolos não-HTTPS, credenciais, portas customizadas, localhost e DNS rebinding", async () => {
    await expect(assertSafeOutboundUrl("http://example.com/item")).rejects.toThrow();
    await expect(assertSafeOutboundUrl("file:///etc/passwd")).rejects.toThrow();
    await expect(assertSafeOutboundUrl("https://user:pass@example.com/item")).rejects.toThrow();
    await expect(assertSafeOutboundUrl("https://example.com:8443/item")).rejects.toThrow();
    await expect(assertSafeOutboundUrl("https://localhost/admin")).rejects.toThrow();
    await expect(
      assertSafeOutboundUrl("https://169.254.169.254/latest/meta-data"),
    ).rejects.toThrow();

    // Simula DNS rebinding resolvendo domínio aparentemente público para 127.0.0.1
    await expect(
      assertSafeOutboundUrl("https://loja-maliciosa.example/produto", async () => ["127.0.0.1"]),
    ).rejects.toThrow();
  });

  it("bloqueia redirecionamento para destino interno/privado", async () => {
    const mockFetch: typeof fetch = async () =>
      new Response(null, {
        status: 302,
        headers: { Location: "http://169.254.169.254/latest/meta-data" },
      });

    const result = await safeFetchDocument("https://loja.example/oferta", {
      fetcher: mockFetch,
      dnsLookup: async () => ["93.184.216.34"],
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(["redirect_blocked", "ssrf_blocked", "invalid_url"]).toContain(result.code);
    }
  });

  it("rejeita resposta acima do limite de bytes configurado", async () => {
    const bigHtml = "<html><body>" + "A".repeat(4096) + "</body></html>";
    const mockFetch: typeof fetch = async () =>
      new Response(bigHtml, {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8" },
      });

    const result = await safeFetchDocument("https://loja.example/grande", {
      fetcher: mockFetch,
      dnsLookup: async () => ["93.184.216.34"],
      maxBytes: 512,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("too_large");
  });

  it("detecta bloqueio anti-bot / CAPTCHA e 429 sem tentar contornar", async () => {
    const captchaFetch: typeof fetch = async () =>
      new Response(
        '<html><body><div class="cf-turnstile">Verify you are human</div></body></html>',
        { status: 200, headers: { "content-type": "text/html" } },
      );

    const resCaptcha = await safeFetchDocument("https://loja.example/protegido", {
      fetcher: captchaFetch,
      dnsLookup: async () => ["93.184.216.34"],
    });
    expect(resCaptcha.ok).toBe(false);
    if (!resCaptcha.ok) expect(resCaptcha.code).toBe("captcha_or_blocked");

    const rateFetch: typeof fetch = async () => new Response("Too Many Requests", { status: 429 });
    const res429 = await safeFetchDocument("https://loja.example/limite", {
      fetcher: rateFetch,
      dnsLookup: async () => ["93.184.216.34"],
    });
    expect(res429.ok).toBe(false);
    if (!res429.ok) expect(res429.code).toBe("rate_limited");
  });
});

describe("Classificador de URL, parser de textos promocionais e extrator HTML", () => {
  it("canonicaliza URL Amazon removendo tracking, preservando detecção de afiliado e extraindo ASIN", () => {
    const res = classifyAndCanonicalizeUrl(
      "https://www.amazon.com.br/Fone-JBL/dp/B09XS7JWHH/?tag=pescaoferta-20&utm_source=wa",
      STORES,
    );
    expect(res.valid).toBe(true);
    expect(res.detectedStoreId).toBe("str_amazon");
    expect(res.externalId).toBe("ASIN:B09XS7JWHH");
    expect(res.canonicalUrl).toBe("https://www.amazon.com.br/dp/B09XS7JWHH");
    expect(res.hasAffiliateParams).toBe(true);
  });

  it("interpreta múltiplas URLs e mensagens de WhatsApp/Telegram com preço, cupom e frete", () => {
    const multi = parseCaptureInput(
      "https://www.amazon.com.br/dp/B09XS7JWHH\nhttps://www.kabum.com.br/produto/123456\n",
    );
    expect(multi).toHaveLength(2);
    expect(multi[0].inputKind).toBe("multi_url");

    const promo = parseCaptureInput(
      "🔥 Fone Bluetooth JBL Tune 520BT\nDe R$ 299,90 por R$ 179,90\nFrete grátis · 6x sem juros\nCupom: SOM20\nhttps://www.amazon.com.br/dp/B09XS7JWHH",
    );
    expect(promo).toHaveLength(1);
    expect(promo[0].titleHint).toContain("JBL Tune 520BT");
    expect(promo[0].originalPrice).toBe(299.9);
    expect(promo[0].currentPrice).toBe(179.9);
    expect(promo[0].couponCodeHint).toBe("SOM20");
    expect(promo[0].freeShippingHint).toBe(true);
    expect(promo[0].installmentsHint).toContain("6x sem juros");
  });

  it("extrai JSON-LD e sinaliza divergência explícita quando Open Graph traz preço diferente", () => {
    const html = `<!doctype html>
    <html>
      <head>
        <meta property="og:title" content="Fone Bluetooth JBL Tune 520BT" />
        <meta property="og:image" content="https://cdn.example.com/fone.jpg" />
        <meta property="product:price:amount" content="199.90" />
        <script type="application/ld+json">
          {
            "@context": "https://schema.org",
            "@type": "Product",
            "name": "Fone Bluetooth JBL Tune 520BT Preto",
            "brand": { "@type": "Brand", "name": "JBL" },
            "description": "Fone sem fio com autonomia de até 57 horas e carregamento rápido.",
            "image": ["https://cdn.example.com/fone-principal.jpg"],
            "offers": {
              "@type": "Offer",
              "price": "149.90",
              "priceCurrency": "BRL",
              "availability": "https://schema.org/InStock"
            }
          }
        </script>
      </head>
      <body><h1>Fone Bluetooth JBL Tune 520BT Preto</h1><script>alert('xss')</script></body>
    </html>`;

    const extracted = extractStructuredMetadataFromHtml(
      html,
      "https://www.amazon.com.br/dp/B09XS7JWHH",
      "str_amazon",
    );

    expect(extracted.payload.name).toBe("Fone Bluetooth JBL Tune 520BT Preto");
    expect(extracted.payload.currentPrice).toBe(149.9);
    expect(extracted.payload.brand).toBe("JBL");
    expect(extracted.payload.imageUrl).toBe("https://cdn.example.com/fone-principal.jpg");
    // Nunca inventa preço original se não veio na página
    expect(extracted.payload.originalPrice).toBeUndefined();
    // Divergência explícita detectada entre JSON-LD (149.90) e OG (199.90)
    const priceConflict = extracted.fieldConflicts.find((c) => c.field === "currentPrice");
    expect(priceConflict).toBeDefined();
    expect(priceConflict?.candidates.length).toBeGreaterThanOrEqual(2);
  });

  it("preserva resultado parcial e nunca sobrescreve campos travados manualmente no router", async () => {
    const res = await runExtractionPipeline(
      {
        rawInput: "Fone Bluetooth Teste\nPor R$ 120,00\nhttps://www.amazon.com.br/fora-do-ar",
        existingPayload: { name: "Nome revisado pela Graziela" },
        existingProvenance: {
          name: {
            source: "manual",
            method: "manual_edit",
            extractedAt: new Date().toISOString(),
            humanLocked: true,
            accepted: true,
          },
        },
      },
      {
        stores: STORES,
        fetcher: async () => new Response("Service Unavailable", { status: 503 }),
        dnsLookup: async () => ["93.184.216.34"],
      },
    );

    expect(res.status).toBe("partial");
    expect(res.extractedPayload.name).toBe("Nome revisado pela Graziela");
    expect(res.extractedPayload.currentPrice).toBe(120);
    expect(res.errorCode).toBe("http_error");
  });

  it("extrai Amazon BR com data-a-dynamic-image, galeria hiRes em script e destaques #feature-bullets", () => {
    const dynamicImages = JSON.stringify({
      "https://m.media-amazon.com/images/I/71small._SX300_.jpg": [300, 300],
      "https://m.media-amazon.com/images/I/71main._AC_SL1500_.jpg": [1500, 1500],
      "https://m.media-amazon.com/images/I/71med._SX679_.jpg": [679, 679],
    });
    const html = `<!doctype html>
    <html>
      <body>
        <input name="ASIN" value="B09XS7JWHH" />
        <span id="productTitle">Fone Bluetooth JBL Tune 520BT Preto</span>
        <div id="corePriceDisplay_desktop_feature_div">
          <span class="a-price"><span class="a-offscreen">R$ 179,90</span></span>
        </div>
        <span class="basisPrice"><span class="a-text-price"><span class="a-offscreen">R$ 299,90</span></span></span>
        <img id="landingImage" src="https://m.media-amazon.com/images/I/71small._SX300_.jpg" data-a-dynamic-image='${dynamicImages}' />
        <div id="feature-bullets">
          <ul>
            <li class="aok-hidden">Oculto não deve entrar</li>
            <li><span>Som JBL Pure Bass com conexão Bluetooth 5.3</span></li>
            <li><span>Até 57 horas de bateria com carga rápida USB-C</span></li>
            <li><span>Design dobrável leve e confortável para o dia a dia</span></li>
          </ul>
        </div>
        <div id="mir-layout-DELIVERY_BLOCK">Frete GRÁTIS com Amazon Prime</div>
        <script type="text/javascript">
          var data = {
            "colorImages": {
              "initial": [
                {"hiRes":"https://m.media-amazon.com/images/I/71main._AC_SL1500_.jpg","large":"https://m.media-amazon.com/images/I/71main._AC_SX425_.jpg"},
                {"hiRes":"https://m.media-amazon.com/images/I/81side._AC_SL1500_.jpg","large":"https://m.media-amazon.com/images/I/81side._AC_SX425_.jpg"},
                {"hiRes":"https://m.media-amazon.com/images/I/81box._AC_SL1500_.jpg","large":"https://m.media-amazon.com/images/I/81box._AC_SX425_.jpg"}
              ]
            }
          };
        </script>
      </body>
    </html>`;

    const extracted = extractStructuredMetadataFromHtml(
      html,
      "https://www.amazon.com.br/dp/B09XS7JWHH",
      "str_amazon",
    );

    expect(extracted.meta.adapterApplied).toBe("amazon_br");
    expect(extracted.payload.name).toBe("Fone Bluetooth JBL Tune 520BT Preto");
    expect(extracted.payload.currentPrice).toBe(179.9);
    expect(extracted.payload.originalPrice).toBe(299.9);
    expect(extracted.payload.freeShipping).toBe(true);
    // Maior resolução do data-a-dynamic-image vira imagem principal e não duplica na galeria
    expect(extracted.payload.imageUrl).toBe(
      "https://m.media-amazon.com/images/I/71main._AC_SL1500_.jpg",
    );
    expect(extracted.payload.gallery).not.toContain(extracted.payload.imageUrl);
    expect(extracted.payload.gallery).toContain(
      "https://m.media-amazon.com/images/I/81side._AC_SL1500_.jpg",
    );
    expect(extracted.payload.gallery).toContain(
      "https://m.media-amazon.com/images/I/81box._AC_SL1500_.jpg",
    );
    expect(extracted.payload.gallery?.length).toBeLessThanOrEqual(7);
    expect(extracted.payload.highlights).toEqual([
      "Som JBL Pure Bass com conexão Bluetooth 5.3",
      "Até 57 horas de bateria com carga rápida USB-C",
      "Design dobrável leve e confortável para o dia a dia",
    ]);
  });

  it("extrai Mercado Livre com galeria data-zoom, preloaded state, preço, parcelamento, frete grátis e destaques", () => {
    const html = `<!doctype html>
    <html>
      <body>
        <h1 class="ui-pdp-title">Cafeteira Expresso Oster PrimaLatte II 110V</h1>
        <s class="andes-money-amount">
          <span class="andes-money-amount__fraction">1.299</span>
          <span class="andes-money-amount__cents">90</span>
        </s>
        <div class="ui-pdp-price__second-line">
          <span class="andes-money-amount__fraction">899</span>
          <span class="andes-money-amount__cents">50</span>
        </div>
        <p class="ui-pdp-payment--md">em 10x R$ 89,95 sem juros</p>
        <p class="ui-pdp-color--GREEN">Frete grátis para todo o país</p>
        <div class="ui-pdp-gallery__figure">
          <img
            src="https://http2.mlstatic.com/D_NQ_NP_111111-MLB123456_012026-V.webp"
            data-zoom="https://http2.mlstatic.com/D_NQ_NP_2X_111111-MLB123456_012026-F.webp"
          />
          <img
            src="https://http2.mlstatic.com/D_NQ_NP_222222-MLB123456_012026-V.webp"
            data-zoom="https://http2.mlstatic.com/D_NQ_NP_2X_222222-MLB123456_012026-F.webp"
          />
        </div>
        <ul class="ui-vpp-highlighted-specs__features-list">
          <li>Bomba italiana de 19 bars de pressão</li>
          <li>Compatível com pó, sachê e cápsulas Nespresso</li>
        </ul>
        <script id="__PRELOADED_STATE__" type="application/json">
          {"gallery":["https://http2.mlstatic.com/D_NQ_NP_2X_333333-MLB123456_012026-O.webp"]}
        </script>
      </body>
    </html>`;

    const extracted = extractStructuredMetadataFromHtml(
      html,
      "https://produto.mercadolivre.com.br/MLB-1234567890-cafeteira-oster",
      "str_mercado_livre",
    );

    expect(extracted.meta.adapterApplied).toBe("mercadolivre_br");
    expect(extracted.payload.name).toBe("Cafeteira Expresso Oster PrimaLatte II 110V");
    expect(extracted.payload.currentPrice).toBe(899.5);
    expect(extracted.payload.originalPrice).toBe(1299.9);
    expect(extracted.payload.installmentsInfo).toContain("10x");
    expect(extracted.payload.freeShipping).toBe(true);
    expect(extracted.payload.externalId).toBe("MLB1234567890");
    expect(extracted.payload.imageUrl).toBe(
      "https://http2.mlstatic.com/D_NQ_NP_2X_111111-MLB123456_012026-F.webp",
    );
    expect(extracted.payload.gallery).not.toContain(extracted.payload.imageUrl);
    expect(extracted.payload.gallery).toContain(
      "https://http2.mlstatic.com/D_NQ_NP_2X_222222-MLB123456_012026-F.webp",
    );
    expect(extracted.payload.gallery).toContain(
      "https://http2.mlstatic.com/D_NQ_NP_2X_333333-MLB123456_012026-O.webp",
    );
    expect(extracted.payload.highlights).toEqual([
      "Bomba italiana de 19 bars de pressão",
      "Compatível com pó, sachê e cápsulas Nespresso",
    ]);
  });

  it("extrai produtos Next.js (__NEXT_DATA__ estilo KaBuM!/Magalu) sem inventar preço original inválido", () => {
    const nextDataPayload = {
      props: {
        pageProps: {
          product: {
            name: "Placa de Vídeo RTX 4060 Ventus 2X 8GB GDDR6",
            brand: { name: "MSI" },
            description: "Placa de vídeo com DLSS 3 e Ray Tracing para jogos em Full HD.",
            price: 2199.9,
            priceWithDiscount: 1849.9,
            oldPrice: 2399.9,
            photos: {
              gg: [
                "https://images.kabum.com.br/produtos/fotos/461396/rtx-4060-1_gg.jpg",
                "https://images.kabum.com.br/produtos/fotos/461396/rtx-4060-2_gg.jpg",
              ],
              p: ["https://images.kabum.com.br/produtos/fotos/461396/rtx-4060-1_p.jpg"],
            },
          },
        },
      },
    };
    const html = `<!doctype html>
    <html>
      <head>
        <script id="__NEXT_DATA__" type="application/json">${JSON.stringify(nextDataPayload)}</script>
      </head>
      <body></body>
    </html>`;

    const extracted = extractStructuredMetadataFromHtml(
      html,
      "https://www.kabum.com.br/produto/461396/placa-de-video-rtx-4060",
      "str_kabum",
    );

    expect(extracted.meta.adapterApplied).toBe("next_data");
    expect(extracted.payload.name).toBe("Placa de Vídeo RTX 4060 Ventus 2X 8GB GDDR6");
    expect(extracted.payload.brand).toBe("MSI");
    expect(extracted.payload.currentPrice).toBe(1849.9);
    expect(extracted.payload.originalPrice).toBe(2399.9);
    expect(extracted.payload.imageUrl).toBe(
      "https://images.kabum.com.br/produtos/fotos/461396/rtx-4060-1_gg.jpg",
    );
    expect(extracted.payload.gallery).toEqual([
      "https://images.kabum.com.br/produtos/fotos/461396/rtx-4060-2_gg.jpg",
    ]);

    // Garante que oldPrice <= currentPrice é descartado (nunca inventa desconto falso)
    const invalidOldPriceHtml = `<!doctype html><html><head><script id="__NEXT_DATA__" type="application/json">${JSON.stringify(
      {
        props: {
          pageProps: {
            initialState: {
              product: {
                title: "Monitor Gamer 27 IPS 165Hz",
                price: 999.9,
                oldPrice: 899.9,
                images: ["https://a-static.mlcdn.com.br/800x560/monitor-1.jpg"],
              },
            },
          },
        },
      },
    )}</script></head><body></body></html>`;

    const extractedNoFakeDiscount = extractStructuredMetadataFromHtml(
      invalidOldPriceHtml,
      "https://www.magazineluiza.com.br/monitor/p/abc12345/",
      "str_magalu",
    );
    expect(extractedNoFakeDiscount.payload.currentPrice).toBe(999.9);
    expect(extractedNoFakeDiscount.payload.originalPrice).toBeUndefined();
    expect(extractedNoFakeDiscount.payload.imageUrl).toBe(
      "https://a-static.mlcdn.com.br/800x560/monitor-1.jpg",
    );
    expect(extractedNoFakeDiscount.payload.gallery).toEqual([]);
  });

  it("resolve URLs protocol-relative em og:image:secure_url e <picture><source srcset> pegando maior resolução", () => {
    const html = `<!doctype html>
    <html>
      <head>
        <meta property="og:title" content="Teclado Mecânico Compacto 75%" />
        <meta property="og:image:secure_url" content="//cdn.partner.example/produtos/teclado-og.jpg" />
        <link rel="preload" as="image" href="//cdn.partner.example/produtos/teclado-preload.webp" />
      </head>
      <body>
        <picture>
          <source srcset="//cdn.partner.example/produtos/teclado-400.webp 400w, //cdn.partner.example/produtos/teclado-1200.webp 1200w" type="image/webp" />
          <img data-lazy="//cdn.partner.example/produtos/teclado-lazy.jpg" src="//cdn.partner.example/assets/favicon.svg" />
        </picture>
        <img src="//cdn.partner.example/produtos/icon-badge.png" />
      </body>
    </html>`;

    const extracted = extractStructuredMetadataFromHtml(
      html,
      "https://loja.partner.example/p/teclado-mecanico",
      null,
    );

    expect(extracted.payload.imageUrl).toBe("https://cdn.partner.example/produtos/teclado-og.jpg");
    expect(extracted.payload.gallery).toEqual([
      "https://cdn.partner.example/produtos/teclado-preload.webp",
      "https://cdn.partner.example/produtos/teclado-1200.webp",
      "https://cdn.partner.example/produtos/teclado-lazy.jpg",
    ]);
    expect(extracted.payload.gallery).not.toContain(
      "https://cdn.partner.example/produtos/teclado-400.webp",
    );
    expect(extracted.payload.gallery).not.toContain(
      "https://cdn.partner.example/assets/favicon.svg",
    );
  });

  it("reclassifica URL encurtada redirecionada (amzn.to -> amazon.com.br/dp/B0...) e mescla galeria/destaques no pipeline", async () => {
    const finalAmazonUrl =
      "https://www.amazon.com.br/Fone-JBL-Tune-520BT/dp/B09XS7JWHH/?tag=parceiro-20&utm_source=ig";
    const amazonHtml = `<!doctype html>
    <html>
      <body>
        <span id="productTitle">Fone Bluetooth JBL Tune 520BT</span>
        <div id="corePriceDisplay_desktop_feature_div">
          <span class="a-price"><span class="a-offscreen">R$ 179,90</span></span>
        </div>
        <img id="landingImage" data-a-dynamic-image='{"https://m.media-amazon.com/images/I/71hero._SL1500_.jpg":[1500,1500],"https://m.media-amazon.com/images/I/71angle._SL1000_.jpg":[1000,1000]}' />
        <div id="feature-bullets">
          <ul>
            <li><span>Bateria para até 57 horas de música contínua</span></li>
            <li><span>Conexão multiponto Bluetooth 5.3</span></li>
          </ul>
        </div>
      </body>
    </html>`;

    const redirectFetch: typeof fetch = async (input) => {
      const reqUrl = String(input);
      if (reqUrl.startsWith("https://amzn.to/")) {
        return new Response(null, {
          status: 302,
          headers: { Location: finalAmazonUrl },
        });
      }
      return new Response(amazonHtml, {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    };

    const res = await runExtractionPipeline(
      {
        url: "https://amzn.to/4xyz123",
      },
      {
        stores: STORES,
        fetcher: redirectFetch,
        dnsLookup: async () => ["93.184.216.34"],
      },
    );

    expect(res.status).toBe("ready_for_review");
    expect(res.urlClassification?.detectedStoreId).toBe("str_amazon");
    expect(res.extractedPayload.storeId).toBe("str_amazon");
    expect(res.extractedPayload.canonicalUrl).toBe("https://www.amazon.com.br/dp/B09XS7JWHH");
    expect(res.extractedPayload.destinationUrl).toBe("https://www.amazon.com.br/dp/B09XS7JWHH");
    expect(res.extractedPayload.externalId).toBe("ASIN:B09XS7JWHH");
    expect(res.extractedPayload.imageUrl).toBe(
      "https://m.media-amazon.com/images/I/71hero._SL1500_.jpg",
    );
    expect(res.extractedPayload.gallery).toEqual([
      "https://m.media-amazon.com/images/I/71angle._SL1000_.jpg",
    ]);
    expect(res.extractedPayload.highlights).toEqual([
      "Bateria para até 57 horas de música contínua",
      "Conexão multiponto Bluetooth 5.3",
    ]);
  });

  it("extrai preço da Amazon BR por whole+fraction quando .a-offscreen está vazio e ignora .a-text-strike fora da buybox", () => {
    const html = `<!doctype html>
    <html>
      <body>
        <span id="productTitle">Sony WH-1000XM5 Fone Sem Fio</span>
        <div id="corePriceDisplay_desktop_feature_div">
          <span class="a-price priceToPay">
            <span class="a-offscreen"></span>
            <span aria-hidden="true">
              <span class="a-price-whole">1.944,</span><span class="a-price-fraction">65</span>
            </span>
          </span>
        </div>
        <div id="related-accessories-carousel">
          <span class="a-text-strike">R$ 29,94</span>
        </div>
      </body>
    </html>`;

    const extracted = extractStructuredMetadataFromHtml(
      html,
      "https://www.amazon.com.br/dp/B09XS7JWHH",
      "str_amazon",
    );

    expect(extracted.payload.currentPrice).toBe(1944.65);
    expect(extracted.payload.originalPrice).toBeUndefined();
  });
});

describe("Camada opcional de IA (Provedores Gratuitos, Locais e OpenAI)", () => {
  const customPaidPricing = {
    providers: {
      custom: {
        pricingMode: "paid" as const,
        inputPricePerMillionUsd: 1,
        outputPricePerMillionUsd: 3,
      },
    },
  };
  const trackedKeys = [
    "OPENAI_API_KEY",
    "GEMINI_API_KEY",
    "GROQ_API_KEY",
    "OPENROUTER_API_KEY",
    "CEREBRAS_API_KEY",
    "MISTRAL_API_KEY",
    "OLLAMA_BASE_URL",
    "OLLAMA_MODEL",
    "AI_BASE_URL",
    "AI_API_KEY",
    "AI_MODEL",
    "GEMINI_MODEL",
    "GROQ_MODEL",
    "OPENROUTER_MODEL",
    "CEREBRAS_MODEL",
    "MISTRAL_MODEL",
    "OPENAI_MODEL",
    "AI_PROVIDER",
    "ADMIN_AI_ENRICHMENT_ENABLED",
  ] as const;
  const savedEnv: Record<string, string | undefined> = {};

  afterEach(() => {
    for (const k of trackedKeys) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
  });

  function clearAiEnv() {
    for (const k of trackedKeys) {
      if (!(k in savedEnv)) savedEnv[k] = process.env[k];
      delete process.env[k];
    }
  }

  it("não inventa tarifas para modelos pagos desconhecidos e reserva o limite de tokens", () => {
    expect(estimateAiCostUsd("free", "modelo-arbitrario", 1_000, 1_000)).toBe(0);
    expect(estimateAiCostUsd("local", "modelo-local", 1_000, 1_000)).toBe(0);
    expect(estimateAiCostUsd("paid", "modelo-arbitrario", 1_000, 1_000)).toBeNull();
    expect(
      estimateAiCostUsd("paid", "modelo-arbitrario", 1_000, 2_000, {
        inputPricePerMillionUsd: 2,
        outputPricePerMillionUsd: 8,
      }),
    ).toBe(0.018);
    expect(
      estimateAiCallReservationUsd("paid", "modelo-arbitrario", 10_000, 10_000, {
        inputPricePerMillionUsd: 1,
        outputPricePerMillionUsd: 3,
      }),
    ).toBe(0.04);
  });

  it("bloqueia antes da chamada quando o modelo pago não tem tarifa configurada", async () => {
    clearAiEnv();
    process.env.AI_BASE_URL = "https://models.example/v1";
    process.env.AI_API_KEY = "server-only-test-key";
    process.env.AI_PROVIDER = "custom";
    process.env.ADMIN_AI_ENRICHMENT_ENABLED = "true";
    let requestCount = 0;
    let reservationCount = 0;

    const result = await runOptionalAiEnrichment(
      { title: "Produto de teste" },
      {
        getTodayUsage: () => ({ callsToday: 0, estimatedCostUsdToday: 0 }),
        reserveUsage: async () => {
          reservationCount += 1;
          return true;
        },
      },
      async () => {
        requestCount += 1;
        return new Response("{}", { status: 200 });
      },
    );

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("pricing_not_configured");
    expect(requestCount).toBe(0);
    expect(reservationCount).toBe(0);
  });

  it("permanece desativada sem erro quando nenhum provedor está configurado", async () => {
    clearAiEnv();

    const status = getAiEnrichmentStatus();
    expect(status.available).toBe(false);
    expect(status.enabled).toBe(false);
    expect(status.catalog.length).toBeGreaterThanOrEqual(7);

    const res = await runOptionalAiEnrichment(
      { title: "Produto Teste" },
      {
        getTodayUsage: () => ({ callsToday: 0, estimatedCostUsdToday: 0 }),
        reserveUsage: async () => true,
      },
    );
    expect(res.ok).toBe(false);
    if (!res.ok) expect(["disabled", "not_configured"]).toContain(res.code);
  });

  it("não expõe endpoint customizado nem segredo no catálogo enviado ao painel", () => {
    clearAiEnv();
    process.env.AI_BASE_URL = "https://models.example/v1?token=server-only";
    process.env.AI_API_KEY = "sk-test-not-a-real-key";

    const customProvider = getAiEnrichmentStatus().catalog.find(
      (provider) => provider.id === "custom",
    );

    expect(customProvider?.configured).toBe(true);
    expect(customProvider?.docsUrl).toBe(
      "https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create",
    );
    expect(JSON.stringify(customProvider)).not.toContain("models.example");
    expect(JSON.stringify(customProvider)).not.toContain("server-only");
    expect(JSON.stringify(customProvider)).not.toContain("sk-test-not-a-real-key");
    expect(customProvider && "endpoint" in customProvider).toBe(false);
  });

  it("aponta cada provedor para documentação técnica, não para criação de chaves", () => {
    clearAiEnv();

    const expectedDocs: Record<string, string> = {
      gemini: "https://ai.google.dev/gemini-api/docs/models",
      groq: "https://console.groq.com/docs/models",
      openrouter: "https://openrouter.ai/docs/guides/overview/models",
      cerebras: "https://inference-docs.cerebras.ai/models/overview",
      mistral: "https://docs.mistral.ai/models",
      ollama: "https://docs.ollama.com/api",
      custom:
        "https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create",
      openai: "https://developers.openai.com/api/docs/models",
    };
    const catalog = getAiEnrichmentStatus().catalog;

    for (const [providerId, expectedUrl] of Object.entries(expectedDocs)) {
      const provider = catalog.find((entry) => entry.id === providerId);
      expect(provider?.docsUrl).toBe(expectedUrl);
      expect(new URL(provider!.docsUrl).pathname).not.toMatch(/(^|\/)(?:keys?|apikey)(?:\/|$)/i);
    }
  });

  it("não inclui endpoint nem segredo na mensagem de falha do teste de conexão", async () => {
    clearAiEnv();
    process.env.AI_BASE_URL = "https://models.example/v1?token=server-only";
    process.env.AI_API_KEY = "sk-test-not-a-real-key";
    process.env.AI_PROVIDER = "custom";
    process.env.ADMIN_AI_ENRICHMENT_ENABLED = "true";

    const result = await testAiProviderConnection(
      async () => {
        throw new Error(
          "Falha simulada em https://models.example/v1?token=server-only com sk-test-not-a-real-key",
        );
      },
      undefined,
      customPaidPricing,
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).not.toContain("models.example");
      expect(result.message).not.toContain("server-only");
      expect(result.message).not.toContain("sk-test-not-a-real-key");
    }
  });

  it("não repassa detalhes de erro HTTP do endpoint customizado ao navegador", async () => {
    clearAiEnv();
    process.env.AI_BASE_URL = "https://models.example/v1?token=server-only";
    process.env.AI_API_KEY = "sk-test-not-a-real-key";
    process.env.AI_PROVIDER = "custom";
    process.env.ADMIN_AI_ENRICHMENT_ENABLED = "true";

    const errorResponse = () =>
      new Response(
        JSON.stringify({
          error: {
            message:
              "Rejeitado em https://models.example/v1?token=server-only com sk-test-not-a-real-key",
          },
        }),
        { status: 401 },
      );
    const connectionResult = await testAiProviderConnection(
      async () => errorResponse(),
      undefined,
      customPaidPricing,
    );
    const enrichmentResult = await runOptionalAiEnrichment(
      { title: "Produto de teste" },
      {
        getTodayUsage: () => ({ callsToday: 0, estimatedCostUsdToday: 0 }),
        reserveUsage: async () => true,
      },
      async () => errorResponse(),
      customPaidPricing,
    );

    expect(connectionResult.ok).toBe(false);
    expect(enrichmentResult.ok).toBe(false);
    if (connectionResult.ok || enrichmentResult.ok) {
      throw new Error("A resposta HTTP de erro deveria falhar nos dois fluxos.");
    }
    const clientMessages = [connectionResult.message, enrichmentResult.message];
    for (const message of clientMessages) {
      expect(message).toContain("401");
      expect(message).not.toContain("models.example");
      expect(message).not.toContain("server-only");
      expect(message).not.toContain("sk-test-not-a-real-key");
    }
  });

  it("limita respostas da IA e recusa redirecionamentos que poderiam expor credenciais", async () => {
    clearAiEnv();
    process.env.AI_BASE_URL = "https://models.example/v1";
    process.env.AI_API_KEY = "server-only-test-key";
    process.env.AI_PROVIDER = "custom";
    process.env.ADMIN_AI_ENRICHMENT_ENABLED = "true";
    const redirects: Array<NonNullable<RequestInit["redirect"]>> = [];
    let call = 0;
    const mockFetch: typeof fetch = async (_input, init) => {
      redirects.push(init?.redirect ?? "follow");
      call += 1;
      return call === 1
        ? new Response("x".repeat(300 * 1024), { status: 200 })
        : new Response("{}", { status: 200 });
    };
    const tracker = {
      getTodayUsage: () => ({ callsToday: 0, estimatedCostUsdToday: 0 }),
      reserveUsage: async () => true,
    };

    const enrichment = await runOptionalAiEnrichment(
      { title: "Produto de teste" },
      tracker,
      mockFetch,
      customPaidPricing,
    );
    const connection = await testAiProviderConnection(mockFetch, undefined, customPaidPricing);

    expect(enrichment.ok).toBe(false);
    if (!enrichment.ok) expect(enrichment.message).toContain("limite de resposta");
    expect(connection.ok).toBe(true);
    expect(redirects).toEqual(["error", "error"]);
  });

  it("exige opt-in mesmo com provedor configurado e usa endpoint nativo do Gemini", async () => {
    clearAiEnv();
    process.env.GEMINI_API_KEY = "AIza-test-free-tier";
    process.env.OPENAI_API_KEY = "sk-paid-should-not-win-auto";

    const configuredFreeTier = {
      providers: {
        gemini: {
          pricingMode: "free" as const,
          inputPricePerMillionUsd: 0,
          outputPricePerMillionUsd: 0,
        },
      },
    };

    expect(getAiEnrichmentStatus().enabled).toBe(false);
    process.env.ADMIN_AI_ENRICHMENT_ENABLED = "true";
    const status = getAiEnrichmentStatus();
    expect(status.available).toBe(true);
    expect(status.enabled).toBe(true);
    expect(status.provider).toBe("gemini");
    expect(status.tier).toBe("paid");
    expect(status.catalog.find((provider) => provider.id === "gemini")?.pricingConfigured).toBe(
      false,
    );
    const invalidZeroRateStatus = getAiEnrichmentStatus({
      providers: {
        gemini: {
          pricingMode: "paid",
          inputPricePerMillionUsd: 0,
          outputPricePerMillionUsd: 0,
        },
      },
    });
    expect(
      invalidZeroRateStatus.catalog.find((provider) => provider.id === "gemini")?.pricingConfigured,
    ).toBe(false);

    let reservationCount = 0;
    let unpricedRequestCount = 0;
    const unpricedCall = await runOptionalAiEnrichment(
      { title: "Cafeteira" },
      {
        getTodayUsage: () => ({ callsToday: 0, estimatedCostUsdToday: 0 }),
        reserveUsage: async () => {
          reservationCount += 1;
          return true;
        },
      },
      async () => {
        unpricedRequestCount += 1;
        return new Response("{}", { status: 200 });
      },
    );
    expect(unpricedCall.ok).toBe(false);
    if (!unpricedCall.ok) expect(unpricedCall.code).toBe("pricing_not_configured");
    expect(reservationCount).toBe(0);
    expect(unpricedRequestCount).toBe(0);

    const calledUrls: string[] = [];
    const requestBodies: Record<string, unknown>[] = [];
    const mockFreeFetch: typeof fetch = async (input, init) => {
      calledUrls.push(String(input));
      requestBodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      normalizedTitle: "Cafeteira Expresso 20 Bar",
                      cleanDescription: "Cafeteira compacta ideal para preparo diário.",
                      highlights: ["20 bar de pressão", "Vaporizador integrado"],
                      suggestedCategoryId: "casa",
                    }),
                  },
                ],
              },
            },
          ],
          usageMetadata: {
            promptTokenCount: 150,
            candidatesTokenCount: 60,
            totalTokenCount: 210,
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    };

    const res = await runOptionalAiEnrichment(
      { title: "CAFETEIRA EXPRESSO 20 BAR SUPER OFERTA" },
      {
        getTodayUsage: () => ({ callsToday: 0, estimatedCostUsdToday: 0 }),
        reserveUsage: async () => true,
      },
      mockFreeFetch,
      configuredFreeTier,
    );
    expect(calledUrls[0]).toContain("generativelanguage.googleapis.com/v1beta/models/");
    expect(calledUrls[0]).toContain("/models/gemini-3.5-flash-lite:generateContent");
    expect(requestBodies[0]).not.toHaveProperty("generationConfig.temperature");
    expect(requestBodies[0]).not.toHaveProperty("generationConfig.thinkingConfig");
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.provider).toBe("gemini");
      expect(res.usage.estimatedCostUsd).toBe(0);
      expect(res.suggestions.normalizedTitle).toBe("Cafeteira Expresso 20 Bar");
    }

    const ping = await testAiProviderConnection(mockFreeFetch, undefined, configuredFreeTier);
    expect(ping.ok).toBe(true);
    expect(calledUrls[1]).toContain(":generateContent");
    expect(requestBodies[1]).not.toHaveProperty("generationConfig.temperature");
    expect(requestBodies[1]).not.toHaveProperty("generationConfig.thinkingConfig");

    // Se Ollama local estiver configurado, tem prioridade máxima sobre nuvem
    process.env.OLLAMA_BASE_URL = "http://127.0.0.1:11434/v1";
    const localStatus = getAiEnrichmentStatus(configuredFreeTier);
    expect(localStatus.provider).toBe("ollama");
    expect(localStatus.tier).toBe("local");
    expect(localStatus.enabled).toBe(true);
  });

  it("mantém modelo exibido e usado alinhados e limita AI_MODEL ao endpoint custom", () => {
    clearAiEnv();
    process.env.AI_MODEL = "legacy-custom-model";
    process.env.GEMINI_API_KEY = "gemini-test-key";
    process.env.AI_PROVIDER = "gemini";

    let status = getAiEnrichmentStatus();
    let gemini = status.catalog.find((provider) => provider.id === "gemini");
    expect(gemini?.defaultModel).toBe("gemini-3.5-flash-lite");
    expect(status.model).toBe(gemini?.defaultModel);

    process.env.GEMINI_MODEL = "gemini-explicit-model";
    status = getAiEnrichmentStatus();
    gemini = status.catalog.find((provider) => provider.id === "gemini");
    expect(status.model).toBe("gemini-explicit-model");
    expect(gemini?.defaultModel).toBe(status.model);

    process.env.CEREBRAS_API_KEY = "cerebras-test-key";
    process.env.AI_PROVIDER = "cerebras";
    status = getAiEnrichmentStatus();
    const cerebras = status.catalog.find((provider) => provider.id === "cerebras");
    expect(status.model).toBe("qwen-3.8-27b");
    expect(cerebras?.defaultModel).toBe(status.model);

    process.env.OPENAI_API_KEY = "openai-test-key";
    process.env.AI_PROVIDER = "openai";
    status = getAiEnrichmentStatus();
    const openai = status.catalog.find((provider) => provider.id === "openai");
    expect(status.model).toBe("gpt-6.2-sol");
    expect(openai?.defaultModel).toBe(status.model);

    process.env.AI_BASE_URL = "https://models.example/v1";
    process.env.AI_PROVIDER = "custom";
    status = getAiEnrichmentStatus();
    expect(status.model).toBe("legacy-custom-model");
    expect(status.catalog.find((provider) => provider.id === "custom")?.defaultModel).toBe(
      status.model,
    );
  });

  it("usa parâmetros compatíveis com o modelo OpenAI padrão no enrichment e no teste", async () => {
    clearAiEnv();
    process.env.OPENAI_API_KEY = "openai-test-key";
    process.env.AI_PROVIDER = "openai";
    process.env.ADMIN_AI_ENRICHMENT_ENABLED = "true";

    const requestBodies: Record<string, unknown>[] = [];
    const mockOpenAiFetch: typeof fetch = async (_input, init) => {
      requestBodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  normalizedTitle: "Cafeteira Expresso",
                  cleanDescription: "Cafeteira para preparo diário.",
                  highlights: ["Preparo expresso"],
                  suggestedCategoryId: "casa",
                }),
              },
            },
          ],
          usage: { prompt_tokens: 100, completion_tokens: 30, total_tokens: 130 },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    };
    const paidOpenAi = {
      providers: {
        openai: {
          pricingMode: "paid" as const,
          inputPricePerMillionUsd: 0.15,
          outputPricePerMillionUsd: 0.6,
        },
      },
    };

    const enrichment = await runOptionalAiEnrichment(
      { title: "Cafeteira" },
      {
        getTodayUsage: () => ({ callsToday: 0, estimatedCostUsdToday: 0 }),
        reserveUsage: async () => true,
      },
      mockOpenAiFetch,
      paidOpenAi,
    );
    expect(enrichment.ok).toBe(true);
    expect(requestBodies[0]).toMatchObject({
      model: "gpt-6.2-sol",
      max_completion_tokens: 700,
      response_format: { type: "json_object" },
    });
    expect(requestBodies[0]).not.toHaveProperty("temperature");
    expect(requestBodies[0]).not.toHaveProperty("max_tokens");

    const connectionTest = await testAiProviderConnection(mockOpenAiFetch, "openai", paidOpenAi);
    expect(connectionTest.ok).toBe(true);
    expect(requestBodies[1]).toMatchObject({
      model: "gpt-6.2-sol",
      max_completion_tokens: 20,
    });
    expect(requestBodies[1]).not.toHaveProperty("temperature");
    expect(requestBodies[1]).not.toHaveProperty("max_tokens");

    process.env.OPENAI_MODEL = "gpt-4o-mini";
    const legacyConnectionTest = await testAiProviderConnection(
      mockOpenAiFetch,
      "openai",
      paidOpenAi,
    );
    expect(legacyConnectionTest.ok).toBe(true);
    expect(requestBodies[2]).toMatchObject({
      model: "gpt-4o-mini",
      temperature: 0,
      max_tokens: 20,
    });
    expect(requestBodies[2]).not.toHaveProperty("max_completion_tokens");
  });

  it("no modo automático, pula provedor cloud sem tarifa quando há opção gratuita configurada", () => {
    clearAiEnv();
    process.env.GEMINI_API_KEY = "gemini-env-test-key";
    process.env.OPENROUTER_API_KEY = "openrouter-env-test-key";

    const status = getAiEnrichmentStatus({
      providers: { openrouter: { pricingMode: "free" } },
    });
    expect(status.activeProviderPreference).toBe("auto");
    expect(status.provider).toBe("openrouter");
    expect(status.tier).toBe("free");
    expect(status.catalog.find((provider) => provider.id === "gemini")?.pricingConfigured).toBe(
      false,
    );
  });

  it("no modo automático, escolhe tarifa paga configurada antes de provedor sem tarifa", () => {
    clearAiEnv();
    process.env.GEMINI_API_KEY = "gemini-env-test-key";
    process.env.OPENAI_API_KEY = "openai-env-test-key";

    const status = getAiEnrichmentStatus({
      providers: {
        openai: {
          pricingMode: "paid",
          inputPricePerMillionUsd: 0.15,
          outputPricePerMillionUsd: 0.6,
        },
      },
    });
    expect(status.activeProviderPreference).toBe("auto");
    expect(status.provider).toBe("openai");
    expect(status.tier).toBe("paid");
  });

  it("registra status de funcionamento por provedor e permite testar provedor específico sem vazar chave", async () => {
    clearRuntimeAiHealthForTests();
    process.env.ADMIN_AI_ENRICHMENT_ENABLED = "true";
    process.env.GEMINI_API_KEY = "gemini-secret-test-key";
    process.env.GROQ_API_KEY = "groq-secret-test-key";

    let calledUrl = "";
    const mockGroqOk = async (input: string | URL | Request) => {
      calledUrl = typeof input === "string" ? input : input.toString();
      return new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };

    const mockGeminiFail = async () =>
      new Response(JSON.stringify({ error: { message: "bad key gemini-secret-test-key" } }), {
        status: 401,
        headers: { "content-type": "application/json" },
      });

    const configuredCloudPrices = {
      providers: {
        groq: {
          pricingMode: "paid" as const,
          inputPricePerMillionUsd: 0.2,
          outputPricePerMillionUsd: 0.5,
        },
        gemini: {
          pricingMode: "paid" as const,
          inputPricePerMillionUsd: 0.15,
          outputPricePerMillionUsd: 0.6,
        },
      },
    };
    const groqPing = await testAiProviderConnection(mockGroqOk, "groq", configuredCloudPrices);
    expect(calledUrl).toContain("api.groq.com");
    expect(groqPing.ok).toBe(true);
    expect(groqPing.provider).toBe("groq");

    const geminiPing = await testAiProviderConnection(
      mockGeminiFail,
      "gemini",
      configuredCloudPrices,
    );
    expect(geminiPing.ok).toBe(false);
    expect(geminiPing.message).not.toContain("gemini-secret-test-key");

    const health = getRuntimeAiHealthSnapshot();
    expect(health.groq?.ok).toBe(true);
    expect(health.groq?.source).toBe("manual_test");
    expect(health.gemini?.ok).toBe(false);
    expect(health.gemini?.source).toBe("manual_test");
    expect(health.gemini?.message).not.toContain("gemini-secret-test-key");
  });

  it("sanitiza mensagens antigas de saúde antes de enviá-las ao painel", () => {
    const legacyRecord = {
      provider: "custom" as const,
      providerLabel: "Provedor Custom (OpenAI-compatível)",
      model: "modelo-teste",
      ok: false,
      latencyMs: 18,
      message: "Falha em https://models.example/v1?token=server-only com sk-test-not-a-real-key",
      checkedAt: new Date().toISOString(),
      source: "manual_test" as const,
    };

    const safeRecord = sanitizeAiProviderHealthRecord(legacyRecord);

    expect(safeRecord.message).not.toContain("models.example");
    expect(safeRecord.message).not.toContain("server-only");
    expect(safeRecord.message).not.toContain("sk-test-not-a-real-key");
    expect(safeRecord.message).toContain("Verifique a configuração no servidor.");
  });

  it("distingue variáveis detectadas quando nenhum provedor ficou ativo", () => {
    clearAiEnv();
    process.env.GEMINI_API_KEY = "gemini-secret-test-key";
    process.env.AI_PROVIDER = "openai";
    process.env.ADMIN_AI_ENRICHMENT_ENABLED = "true";

    const status = getAiEnrichmentStatus();

    expect(status.available).toBe(false);
    expect(status.provider).toBe(null);
    expect(status.configuredProviders).toContain("gemini");
    expect(status.configuredProviders).not.toContain("openai");
  });

  it("detecta redirect para account-verification (ML) sem corromper URL/título, aceita pastedHtml, browserClip e API Steam", async () => {
    const mlUrl =
      "https://www.mercadolivre.com.br/tenis-casual-masculino-e-feminino-xray-3-bdp-puma/up/MLBU3058726788#searchVariation=MLB25939086&wid=MLB5086612175";
    const mlClassified = classifyAndCanonicalizeUrl(mlUrl, STORES);
    expect(mlClassified.externalId).toBe("MLBU3058726788");

    // 1. Redirect para account-verification deve parar limpo sem sobrescrever URL nem nome
    const mlWallResult = await runExtractionPipeline(
      { rawInput: mlUrl },
      {
        stores: STORES,
        dnsLookup: async () => ["93.184.216.34"],
        fetcher: async () =>
          new Response(null, {
            status: 302,
            headers: {
              Location:
                "https://www.mercadolivre.com.br/gz/account-verification?go=https%3A%2F%2Fwww.mercadolivre.com.br%2Ftest",
            },
          }),
      },
    );
    expect(mlWallResult.errorCode).toBe("auth_or_login_wall");
    expect(mlWallResult.extractedPayload.canonicalUrl).toBe(
      "https://www.mercadolivre.com.br/tenis-casual-masculino-e-feminino-xray-3-bdp-puma/up/MLBU3058726788",
    );
    expect(mlWallResult.extractedPayload.name).not.toBe("Mercado Libre");

    // 2. Cola rica (pastedHtml) extrai título, preço e fotos do parceiro sem precisar de fetch
    const pastedMlResult = await runExtractionPipeline(
      {
        rawInput: mlUrl,
        pastedHtml: `
          <html><body>
            <h1 class="ui-pdp-title">Tênis Puma X-Ray 3</h1>
            <div class="ui-pdp-price__second-line"><span class="andes-money-amount__fraction">349</span><span class="andes-money-amount__cents">90</span></div>
            <figure class="ui-pdp-gallery__figure"><img data-zoom="https://http2.mlstatic.com/D_NQ_NP_111111-MLB.webp" /></figure>
          </body></html>
        `,
      },
      { stores: STORES },
    );
    expect(pastedMlResult.status).toBe("ready_for_review");
    expect(pastedMlResult.extractedPayload.name).toBe("Tênis Puma X-Ray 3");
    expect(pastedMlResult.extractedPayload.currentPrice).toBe(349.9);
    expect(pastedMlResult.extractedPayload.imageUrl).toBe(
      "https://http2.mlstatic.com/D_NQ_NP_111111-MLB.webp",
    );

    // 3. Browser clip (Bookmarklet 1 clique)
    const clipResult = await runExtractionPipeline(
      {
        rawInput: mlUrl,
        browserClip: {
          name: "GTA 6 PS5 Físico",
          currentPrice: 399.9,
          originalPrice: 449.9,
          imageUrl: "https://http2.mlstatic.com/D_NQ_NP_222222-MLB.webp",
          gallery: ["https://http2.mlstatic.com/D_NQ_NP_333333-MLB.webp"],
        },
      },
      { stores: STORES },
    );
    expect(clipResult.status).toBe("ready_for_review");
    expect(clipResult.extractedPayload.gallery).toEqual([
      "https://http2.mlstatic.com/D_NQ_NP_333333-MLB.webp",
    ]);

    // 4. Steam Store Official API (appdetails)
    const steamRes = await runExtractionPipeline(
      { rawInput: "https://store.steampowered.com/app/1091500/Cyberpunk_2077/" },
      {
        stores: STORES,
        dnsLookup: async () => ["93.184.216.34"],
        fetcher: async () =>
          new Response(
            JSON.stringify({
              "1091500": {
                success: true,
                data: {
                  name: "Cyberpunk 2077",
                  short_description: "RPG de ação em Night City.",
                  is_free: false,
                  price_overview: { initial: 19990, final: 9995 },
                  header_image:
                    "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1091500/header.jpg",
                  screenshots: [
                    {
                      path_full:
                        "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1091500/ss1.jpg",
                    },
                  ],
                  developers: ["CD PROJEKT RED"],
                },
              },
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          ),
      },
    );
    expect(steamRes.status).toBe("ready_for_review");
    expect(steamRes.extractedPayload.name).toBe("Cyberpunk 2077");
    expect(steamRes.extractedPayload.currentPrice).toBe(99.95);
    expect(steamRes.extractedPayload.originalPrice).toBe(199.9);
    expect(steamRes.extractedPayload.productType).toBe("digital");
  });

  it("bloqueia chamadas quando teto diário de orçamento/chamadas é atingido e descarta campos comerciais injetados", async () => {
    clearAiEnv();
    process.env.OPENAI_API_KEY = "sk-test-only-never-real";
    process.env.ADMIN_AI_ENRICHMENT_ENABLED = "true";

    const capped = await runOptionalAiEnrichment(
      { title: "Produto Teste" },
      { getTodayUsage: () => ({ callsToday: 100, estimatedCostUsdToday: 0.2 }) },
    );
    expect(capped.ok).toBe(false);
    if (!capped.ok) expect(capped.code).toBe("budget_exceeded");

    // Resposta mockada tentando injetar currentPrice/originalPrice — Zod deve descartar fisicamente!
    const mockOpenAiFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  normalizedTitle: "Fone JBL Tune 520BT",
                  highlights: ["Bateria longa", "Bluetooth 5.3"],
                  currentPrice: 1.99,
                  originalPrice: 999.99,
                  verifiedAt: "2026-12-03T00:00:00Z",
                }),
              },
            },
          ],
          usage: { prompt_tokens: 120, completion_tokens: 45, total_tokens: 165 },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );

    const okRes = await runOptionalAiEnrichment(
      { title: "FONE JBL TUNE 520BT PROMOCAO IMPERDIVEL" },
      {
        getTodayUsage: () => ({ callsToday: 0, estimatedCostUsdToday: 0 }),
        reserveUsage: async () => true,
      },
      mockOpenAiFetch,
      {
        providers: {
          openai: {
            pricingMode: "paid",
            inputPricePerMillionUsd: 0.15,
            outputPricePerMillionUsd: 0.6,
          },
        },
      },
    );

    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.suggestions.normalizedTitle).toBe("Fone JBL Tune 520BT");
      expect(okRes.suggestions.highlights).toEqual(["Bateria longa", "Bluetooth 5.3"]);
      expect("currentPrice" in okRes.suggestions).toBe(false);
      expect("originalPrice" in okRes.suggestions).toBe(false);
      expect("verifiedAt" in okRes.suggestions).toBe(false);
    }
  });
});

describe("Melhorias de captura prática (permissão de loja, slugs, Ctrl+A/C/V e bookmarklet)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    setLocalStatePathForTests(null);
  });

  it("retorna store_extraction_disabled com orientação acionável quando a loja está sem extração habilitada", async () => {
    const lockedStores = createInitialLocalState().stores.map((s) => ({
      ...s,
      extractionAllowed: false,
      permissionReference: "",
    }));

    const res = await runExtractionPipeline(
      { url: "https://www.amazon.com.br/dp/B09XS7JWHH" },
      { stores: lockedStores },
    );

    expect(res.status).toBe("partial");
    expect(res.errorCode).toBe("store_extraction_disabled");
    expect(res.errorMessage).toContain("Amazon Brasil");
    expect(res.errorMessage).toContain("Capturar no pescaoferta.com");
  });

  it("bloqueia extração de domínios ainda não cadastrados e não faz requisição", async () => {
    const fetcher = vi.fn(async () => new Response("não deve consultar", { status: 200 }));
    const res = await runExtractionPipeline(
      { url: "https://loja-nao-cadastrada.example/produto" },
      { stores: createInitialLocalState().stores, fetcher },
    );

    expect(res.errorCode).toBe("store_extraction_disabled");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("escolhe o segmento descritivo mais longo da URL para o título inicial (ignora segmentos genéricos como /course/)", () => {
    const seeds = parseCaptureInput(
      "https://www.udemy.com/course/the-complete-web-development-bootcamp/",
    );
    expect(seeds).toHaveLength(1);
    expect(seeds[0].titleHint).toBe("The Complete Web Development Bootcamp");
  });

  it("trata colagem rica Ctrl+A/C/V com vários links de rodapé como 1 único item preservando pastedHtml", async () => {
    const dir = await mkdtemp(join(tmpdir(), "pescaoferta-paste-"));
    try {
      vi.stubEnv("ADMIN_LOCAL_SANDBOX", "true");
      setLocalStatePathForTests(join(dir, "ops.json"));

      const rawPageText = [
        "Ir para o conteúdo",
        "https://www.mercadolivre.com.br/ajuda",
        "",
        "Notebook Gamer ASUS TUF F15 R$ 4.799,00",
        "https://www.mercadolivre.com.br/notebook-gamer/p/MLB12345678",
        "",
        "Termos de uso https://www.mercadolivre.com.br/privacidade",
      ].join("\n");

      const html = `<!doctype html>
      <html>
        <head>
          <meta property="og:image" content="https://http2.mlstatic.com/D_NQ_NP_999111-MLB.webp" />
        </head>
        <body>
          <h1 class="ui-pdp-title">Notebook Gamer ASUS TUF F15 RTX</h1>
          <div class="ui-pdp-price__second-line">
            <span class="andes-money-amount__fraction">4.799</span>
            <span class="andes-money-amount__cents">00</span>
          </div>
          <img class="ui-pdp-image" data-zoom="https://http2.mlstatic.com/D_NQ_NP_888222-O.webp" src="https://http2.mlstatic.com/D_NQ_NP_999111-MLB.webp" />
        </body>
      </html>`;

      const opRes = await captureOpportunitiesOp(
        {
          rawInput: rawPageText,
          pastedHtml: html,
          requestId: "paste-single-test-1",
        },
        { fetcher: async () => new Response("should not fetch", { status: 500 }) },
      );

      expect(opRes.kind).toBe("ok");
      if (opRes.kind === "ok") {
        expect(opRes.data.items).toHaveLength(1);
        const item = opRes.data.items[0];
        expect(item.extractedPayload.name).toBe("Notebook Gamer ASUS TUF F15 RTX");
        expect(item.extractedPayload.currentPrice).toBe(4799);
        expect(item.extractedPayload.imageUrl).toContain("mlstatic.com");
      }
    } finally {
      setLocalStatePathForTests(null);
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("gera Bookmarklet atualizado e decodifica hash #clip= ignorando originalPrice órfão", () => {
    const href = buildCaptureBookmarkletHref("https://admin.pescaoferta.example/");
    expect(href.startsWith("javascript:")).toBe(true);
    expect(href).toContain("priceToPay");
    expect(href).toContain("a-price-whole");

    const encodeClip = (obj: Record<string, unknown>) => {
      const json = JSON.stringify(obj);
      const b64 = Buffer.from(json, "utf8").toString("base64");
      return `#clip=${encodeURIComponent(b64)}`;
    };

    const validDecoded = decodeBrowserClipHash(
      encodeClip({
        url: "https://www.mercadolivre.com.br/produto/p/MLB123456",
        name: "Smart TV 55 4K",
        currentPrice: 2199.9,
        originalPrice: 2799.9,
        imageUrl: "https://http2.mlstatic.com/D_NQ_NP_111111-O.webp",
        gallery: ["https://http2.mlstatic.com/D_NQ_NP_222222-O.webp"],
      }),
    );
    expect(validDecoded).not.toBeNull();
    expect(validDecoded?.clip.currentPrice).toBe(2199.9);
    expect(validDecoded?.clip.originalPrice).toBe(2799.9);
    expect(validDecoded?.clip.gallery).toEqual([
      "https://http2.mlstatic.com/D_NQ_NP_222222-O.webp",
    ]);

    const orphanOrigDecoded = decodeBrowserClipHash(
      encodeClip({
        url: "https://www.amazon.com.br/dp/B09XS7JWHH",
        name: "Produto sem preco atual",
        currentPrice: null,
        originalPrice: 29.94,
      }),
    );
    expect(orphanOrigDecoded).not.toBeNull();
    expect(orphanOrigDecoded?.clip.currentPrice).toBeUndefined();
    expect(orphanOrigDecoded?.clip.originalPrice).toBeUndefined();
  });
});
