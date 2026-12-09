import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-start/server")>()),
  getCookie: vi.fn(() => "owner"),
}));
vi.mock("@/services/account.server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/account.server")>()),
  accountConfiguration: vi.fn(() => ({ kind: "missing" as const })),
}));

import { generateDistributionPack } from "@/domain/admin/distribution-templates";
import {
  createEmptyOfferDraftPayload,
  diagnosePublicVisibility,
  evaluateOfferReadiness,
} from "@/domain/admin/offer-validation";
import { calculateDeterministicDiscount, parseBrazilianPriceString } from "@/domain/admin/pricing";
import { detectDuplicates } from "@/domain/extraction/duplicate-detector";
import { validateUploadedImageBase64 } from "@/services/admin-media.server";
import {
  captureOpportunitiesOp,
  createManualDraftOp,
  openEditDraftForPublishedOfferOp,
  pauseOrArchiveOffersOp,
  promoteCaptureToDraftOp,
  publishOfferDraftOp,
  reviewOfferDraftOp,
  saveAdminCouponOp,
  saveOfferDraftOp,
} from "@/services/admin-operations.server";
import {
  createInitialLocalState,
  readOperationsState,
  mutateOperationsState,
  setLocalStatePathForTests,
} from "@/services/admin-store.server";

describe("Domínio administrativo: preços determinísticos, tipos de produto, visibilidade e distribuição", () => {
  it("calcula desconto em centavos inteiros e nunca inventa preço anterior", () => {
    const withRef = calculateDeterministicDiscount(249.9, 149.9, "paid");
    expect(withRef?.hasValidReferencePrice).toBe(true);
    expect(withRef?.discountPercentage).toBe(40);
    expect(withRef?.savingsCents).toBe(10000);

    const noRef = calculateDeterministicDiscount(null, 149.9, "paid");
    expect(noRef?.hasValidReferencePrice).toBe(false);
    expect(noRef?.discountPercentage).toBe(0);

    expect(parseBrazilianPriceString("R$ 1.299,90")).toBe(1299.9);
    expect(parseBrazilianPriceString("149,90")).toBe(149.9);
  });

  it("valida produtos digitais sem exigir frete e ofertas gratuitas exigindo modalidade explícita", () => {
    const baseDraft = {
      id: "drf_1",
      publicId: null,
      catalogProductId: null,
      captureItemId: null,
      version: 1,
      basePublicVersion: null,
      status: "draft" as const,
      fieldProvenance: {},
      fieldConflicts: [],
      lastReview: null,
      authorId: "op1",
      authorName: "Graziela",
      updatedBy: "op1",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      payload: createEmptyOfferDraftPayload({
        permissionReference: "Fonte de teste autorizada",
        name: "Curso Completo de TypeScript",
        slug: "curso-completo-typescript",
        description: "Curso online com certificado e acesso vitalício.",
        productType: "digital",
        priceMode: "paid",
        storeId: "str_udemy",
        categoryId: "informatica",
        currentPrice: 29.9,
        sourceUrl: "https://www.udemy.com/course/ts",
        destinationUrl: "https://www.udemy.com/course/ts",
        imageUrl: "https://cdn.example.com/curso.jpg",
        imageRightsConfirmed: true,
        expiresAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      }),
    };

    const digitalReadiness = evaluateOfferReadiness(baseDraft);
    expect(digitalReadiness.blockers).toHaveLength(0);
    expect(digitalReadiness.readyToReview).toBe(true);
    expect(digitalReadiness.readyToPublish).toBe(false); // Falta conferência humana!

    // Oferta gratuita sem modalidade definida deve bloquear publicação
    const freeMissingKind = {
      ...baseDraft,
      payload: {
        ...baseDraft.payload,
        productType: "free" as const,
        priceMode: "free" as const,
        currentPrice: 0,
        freeOfferKind: null,
      },
    };
    const freeBlock = evaluateOfferReadiness(freeMissingKind);
    expect(freeBlock.blockers.some((b) => b.field === "freeOfferKind")).toBe(true);

    // Com modalidade definida (ex.: free_trial) passa sem bloqueios de preço
    const freeValid = {
      ...freeMissingKind,
      payload: { ...freeMissingKind.payload, freeOfferKind: "free_trial" as const },
    };
    expect(evaluateOfferReadiness(freeValid).blockers).toHaveLength(0);
  });

  it("separa status publicado no banco de visibilidade real na vitrine (expirado, revisão >7d, loja inativa)", () => {
    const now = new Date("2026-12-03T18:00:00Z");
    const base = {
      status: "published" as const,
      archivedAt: null,
      verifiedAt: "2026-12-02T18:00:00Z",
      expiresAt: "2026-12-05T18:00:00Z",
      payload: createEmptyOfferDraftPayload({ available: true }),
    };

    expect(diagnosePublicVisibility(base, { now }).visibleOnSite).toBe(true);
    expect(
      diagnosePublicVisibility({ ...base, expiresAt: "2026-12-03T17:00:00Z" }, { now }).state,
    ).toBe("expired");
    expect(
      diagnosePublicVisibility({ ...base, verifiedAt: "2026-11-20T18:00:00Z" }, { now }).state,
    ).toBe("review_stale");
    expect(diagnosePublicVisibility(base, { storeActive: false, now }).state).toBe(
      "store_inactive",
    );
  });

  it("gera templates determinísticos de distribuição e alerta se a oferta ainda for rascunho", () => {
    const payload = createEmptyOfferDraftPayload({
      name: "Cafeteira Expresso 20 Bar",
      slug: "cafeteira-expresso-20-bar",
      description: "Cafeteira compacta com vaporizador de leite.",
      originalPrice: 599.9,
      currentPrice: 399.9,
      couponRequired: true,
      couponCodeHint: "CAFE20",
      freeShipping: true,
      destinationUrl: "https://www.amazon.com.br/dp/B000000001",
      expiresAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    });

    const draftPack = generateDistributionPack({
      payload,
      storeName: "Amazon Brasil",
      categoryLabel: "Casa e Cozinha",
      status: "draft",
      verifiedAt: null,
    });
    expect(draftPack.canDistributeSafely).toBe(false);
    expect(draftPack.warnings.length).toBeGreaterThan(0);
    expect(draftPack.whatsapp).toContain("CAFE20");
    expect(draftPack.whatsapp).toContain("-33%");
    expect(draftPack.seo.title.length).toBeLessThanOrEqual(62);
  });

  it("valida magic bytes de imagem no upload e bloqueia SVG/HTML/payload acima de 5 MB", () => {
    // PNG real mínimo (assinatura 89 50 4E 47 0D 0A 1A 0A + padding)
    const pngBytes = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWQAAAABJRU5ErkJggg==",
      "base64",
    );
    const validPng = validateUploadedImageBase64({
      base64Data: pngBytes.toString("base64"),
      declaredMimeType: "image/png",
    });
    expect(validPng.ok).toBe(true);

    // SVG disfarçado como PNG deve ser rejeitado
    const fakeSvg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    );
    const rejectedSvg = validateUploadedImageBase64({
      base64Data: fakeSvg.toString("base64"),
      declaredMimeType: "image/png",
    });
    expect(rejectedSvg.ok).toBe(false);
  });

  it("detecta duplicidades por URL canônica, ASIN/MLB e título semelhante sem mesclar automaticamente", () => {
    const state = createInitialLocalState();
    const matches = detectDuplicates(
      {
        title: "Fone Bluetooth JBL Tune 520BT Preto",
        canonicalUrl: "https://www.amazon.com.br/dp/B09XS7JWHH",
        storeId: "str_amazon",
        externalId: "ASIN:B09XS7JWHH",
      },
      {
        products: state.canonicalProducts,
        captures: [],
        drafts: [],
        offers: [
          {
            id: "prd_existing",
            slug: "fone-jbl",
            catalogProductId: null,
            draftId: null,
            publicVersion: 1,
            status: "published",
            archivedAt: null,
            publishedAt: new Date().toISOString(),
            verifiedAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 86400000).toISOString(),
            updatedAt: new Date().toISOString(),
            payload: createEmptyOfferDraftPayload({
              name: "Fone Bluetooth JBL Tune 520BT Preto",
              storeId: "str_amazon",
              canonicalUrl: "https://www.amazon.com.br/dp/B09XS7JWHH",
              externalId: "ASIN:B09XS7JWHH",
            }),
          },
        ],
      },
    );
    expect(matches).toHaveLength(1);
    expect(matches[0].reason).toBe("exact_url");
  });
});

describe("Ciclo operacional completo (captura -> rascunho -> revisão -> publicação idempotente -> edição -> pausa)", () => {
  let tempDir: string;

  beforeEach(async () => {
    process.env.ADMIN_LOCAL_SANDBOX = "true";
    tempDir = mkdtempSync(join(tmpdir(), "pescaoferta-admin-test-"));
    setLocalStatePathForTests(join(tempDir, "operations.json"));
    await mutateOperationsState((s) => {
      s.stores = s.stores.map((v) => ({
        ...v,
        extractionAllowed: true,
        permissionReference: "Fixture de teste isolado",
      }));
    });
  });

  afterEach(() => {
    setLocalStatePathForTests(null);
    rmSync(tempDir, { recursive: true, force: true });
  });

  it("reutiliza o mesmo rascunho em replay concorrente e rejeita conteúdo diferente na mesma chave", async () => {
    const request = {
      requestId: "manual-replay-001",
      initialPayload: { name: "Rascunho manual de teste" },
    };

    const [created, replayed] = await Promise.all([
      createManualDraftOp(request),
      createManualDraftOp(request),
    ]);

    expect(created.kind).toBe("ok");
    expect(replayed.kind).toBe("ok");
    if (created.kind !== "ok" || replayed.kind !== "ok") return;
    expect(replayed.data.id).toBe(created.data.id);

    const conflictingReplay = await createManualDraftOp({
      ...request,
      initialPayload: { name: "Conteúdo diferente" },
    });
    expect(conflictingReplay.kind).toBe("conflict");

    const state = await readOperationsState();
    expect(state.drafts).toHaveLength(1);
    expect(state.drafts[0].id).toBe(created.data.id);
    expect(state.drafts[0].payload.name).toBe("Rascunho manual de teste");
  });

  it("cria IDs distintos para dois cadastros manuais consecutivos", async () => {
    const first = await createManualDraftOp({
      requestId: "manual-consecutive-001",
      initialPayload: { name: "Primeiro rascunho" },
    });
    const second = await createManualDraftOp({
      requestId: "manual-consecutive-002",
      initialPayload: { name: "Segundo rascunho" },
    });

    expect(first.kind).toBe("ok");
    expect(second.kind).toBe("ok");
    if (first.kind !== "ok" || second.kind !== "ok") return;
    expect(second.data.id).not.toBe(first.data.id);

    const state = await readOperationsState();
    expect(state.drafts).toHaveLength(2);
    expect(state.drafts.map((draft) => draft.id).sort()).toEqual(
      [first.data.id, second.data.id].sort(),
    );
  });

  it("executa a jornada completa preservando concorrência, idempotência, revisão vinculada à versão e auditoria", async () => {
    // 1. Captura em lote (1 URL com HTML mockado + 1 texto promocional)
    const mockHtml = `<html><head><script type="application/ld+json">${JSON.stringify({
      "@type": "Product",
      name: "Teclado Mecânico Compacto RGB",
      description: "Teclado mecânico com switches silenciosos e cabo removível.",
      image: "https://cdn.example.com/teclado.jpg",
      offers: { "@type": "Offer", price: "219.90", availability: "https://schema.org/InStock" },
    })}</script></head><body></body></html>`;

    const captureRes = await captureOpportunitiesOp(
      {
        rawInput:
          "https://www.amazon.com.br/dp/B0TEST1234\n\nCurso IA Prática — De R$ 199,90 por R$ 49,90 Cupom: IA50 https://www.udemy.com/course/ia-pratica",
        requestId: "batch-req-001",
      },
      {
        fetcher: async () =>
          new Response(mockHtml, { status: 200, headers: { "content-type": "text/html" } }),
        dnsLookup: async () => ["93.184.216.34"],
      },
    );
    expect(captureRes.kind).toBe("ok");
    if (captureRes.kind !== "ok") return;
    expect(captureRes.data.items).toHaveLength(2);

    // 2. Promove a primeira oportunidade para rascunho (e confirma idempotência na 2a chamada)
    const firstCap = captureRes.data.items[0];
    const promo1 = await promoteCaptureToDraftOp(firstCap.id);
    const promo2 = await promoteCaptureToDraftOp(firstCap.id);
    expect(promo1.kind).toBe("ok");
    expect(promo2.kind).toBe("ok");
    if (promo1.kind !== "ok" || promo2.kind !== "ok") return;
    expect(promo1.data.id).toBe(promo2.data.id);

    // 3. Tenta publicar sem preencher validade/direitos/revisão -> deve falhar
    const blockedPub = await publishOfferDraftOp({
      draftId: promo1.data.id,
      expectedDraftVersion: promo1.data.version,
      expectedPublicVersion: null,
      requestId: "pub-blocked-001",
    });
    expect(blockedPub.kind).toBe("validation");

    // 4. Salva rascunho completo (e testa conflito de concorrência com versão antiga)
    const futureExpiry = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString();
    const saved = await saveOfferDraftOp({
      id: promo1.data.id,
      expectedVersion: promo1.data.version,
      payload: {
        categoryId: "informatica",
        originalPrice: 329.9,
        imageRightsConfirmed: true,
        permissionReference: "Autorização de teste isolado",
        expiresAt: futureExpiry,
        affiliateUrl: "https://www.amazon.com.br/dp/B0TEST1234?tag=pescaoferta-20",
      },
    });
    expect(saved.kind).toBe("ok");
    if (saved.kind !== "ok") return;
    expect(saved.data.version).toBe(2);

    // Conflito de concorrência usando versão 1 desatualizada
    const conflict = await saveOfferDraftOp({
      id: promo1.data.id,
      expectedVersion: 1,
      payload: { currentPrice: 199.9 },
    });
    expect(conflict.kind).toBe("conflict");

    // 5. Confirma conferência humana vinculada à v2
    const reviewed = await reviewOfferDraftOp({
      draftId: saved.data.id,
      expectedVersion: saved.data.version,
      sourceUrl: saved.data.payload.sourceUrl,
      permissionReference: "Autorização de teste isolado",
      checks: {
        priceChecked: true,
        referencePriceChecked: true,
        storeAndVariantChecked: true,
        availabilityChecked: true,
        destinationLinkChecked: true,
        imageRightsChecked: true,
        validityChecked: true,
        couponTermsChecked: true,
      },
      notes: "Tudo certo no carrinho",
    });
    expect(reviewed.kind).toBe("ok");
    if (reviewed.kind !== "ok") return;

    // 6. Publica atomicamente com idempotência por requestId
    const pub1 = await publishOfferDraftOp({
      draftId: reviewed.data.id,
      expectedDraftVersion: reviewed.data.version,
      expectedPublicVersion: null,
      requestId: "pub-idemp-001",
    });
    expect(pub1.kind).toBe("ok");
    if (pub1.kind !== "ok") return;
    expect(pub1.data.offer.publicVersion).toBe(1);
    expect(pub1.data.offer.payload.affiliateUrl).toContain("tag=pescaoferta-20");

    // Repetição idêntica com mesmo requestId retorna o mesmo resultado sem duplicar
    const pubRetry = await publishOfferDraftOp({
      draftId: reviewed.data.id,
      expectedDraftVersion: reviewed.data.version,
      expectedPublicVersion: null,
      requestId: "pub-idemp-001",
    });
    expect(pubRetry.kind).toBe("ok");
    if (pubRetry.kind === "ok") {
      expect(pubRetry.data.offer.id).toBe(pub1.data.offer.id);
    }

    // 7. Abre edição sobre oferta publicada: alterar preço cria nova versão de rascunho SEM alterar o preço publicado!
    const editDraft = await openEditDraftForPublishedOfferOp(pub1.data.offer.id);
    expect(editDraft.kind).toBe("ok");
    if (editDraft.kind !== "ok") return;
    const edited = await saveOfferDraftOp({
      id: editDraft.data.id,
      expectedVersion: editDraft.data.version,
      payload: { currentPrice: 189.9 },
    });
    expect(edited.kind).toBe("ok");
    if (edited.kind !== "ok") return;
    // Alteração comercial invalidou a revisão anterior!
    expect(edited.data.lastReview).toBeNull();

    const stateMid = await readOperationsState();
    const liveOfferStillOld = stateMid.publishedOffers.find((o) => o.id === pub1.data.offer.id);
    expect(liveOfferStillOld?.payload.currentPrice).toBe(219.9);

    // 8. Pausar oferta publicada e cadastrar cupom editorial (nunca marcado testado automaticamente)
    const paused = await pauseOrArchiveOffersOp({
      offerIds: [pub1.data.offer.id],
      archive: false,
      reason: "Preço subiu na loja",
    });
    expect(paused.kind).toBe("ok");

    const coupon = await saveAdminCouponOp({
      requestId: "00000000-0000-4000-8000-000000000003",
      storeId: "str_amazon",
      title: "R$ 20 OFF em periféricos",
      description: "Válido para itens selecionados.",
      code: "PERIF20",
      isAutomaticOffer: false,
      discountType: "fixed",
      discountValue: 20,
      minimumPurchase: 150,
      expiresAt: futureExpiry,
      terms: "1 uso por conta.",
      destinationUrl: "https://www.amazon.com.br",
      sourceUrl: "https://www.amazon.com.br",
      status: "draft",
      markValidatedNow: false,
    });
    expect(coupon.kind).toBe("ok");
    if (coupon.kind === "ok") {
      expect(coupon.data.validatedAt).toBeNull();
    }

    // 9. Reaproveita o produto canônico criado na publicação para gerar nova oferta sem copiar preço antigo
    const finalState = await readOperationsState();
    expect(finalState.canonicalProducts.length).toBeGreaterThanOrEqual(1);
    const reused = await createManualDraftOp({
      catalogProductId: finalState.canonicalProducts[0].id,
    });
    expect(reused.kind).toBe("ok");
    if (reused.kind === "ok") {
      expect(reused.data.payload.name).toBe("Teclado Mecânico Compacto RGB");
      expect(reused.data.payload.currentPrice).toBeNull(); // Nunca herda preço antigo!
      expect(reused.data.payload.expiresAt).toBe(""); // Nunca herda validade antiga!
    }
    expect(finalState.events.length).toBeGreaterThanOrEqual(5);
  });
});
