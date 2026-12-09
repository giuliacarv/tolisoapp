import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { role } = vi.hoisted(() => ({ role: { value: "owner" } }));

vi.mock("@/services/admin-auth.server", async (original) => {
  const actual = await original<typeof import("@/services/admin-auth.server")>();
  return {
    ...actual,
    requireAdminOperator: async (required?: string) => {
      if (role.value === "anonymous" || (required === "owner" && role.value !== "owner")) {
        throw new actual.AdminAuthError("forbidden", "Operação de teste proibida");
      }
      return {
        userId: "fixture-operator",
        canManageSettings: role.value === "owner",
        role: role.value,
      };
    },
  };
});

import {
  detectAffiliateProvider,
  hasAffiliateTracking,
  isAffiliateProductUrl,
  parameterizeMercadoLivre,
  parseAffiliateUrl,
  suggestAffiliateStore,
} from "@/domain/admin/affiliates";
import { createManualDraftOp, saveOfferDraftOp } from "@/services/admin-operations.server";
import {
  createInitialLocalState,
  mutateOperationsState,
  readOperationsState,
  setLocalStatePathForTests,
} from "@/services/admin-store.server";
import {
  generateAffiliateLinkOp,
  getAffiliateSettingsOp,
  saveAffiliateSettingsOp,
  verifyAffiliatePublication,
} from "@/services/affiliate-engine.server";
import {
  buildShopeeRequest,
  generateShopeeLink,
  resolveAffiliateProductUrl,
} from "@/services/affiliate-providers.server";
import { prepareMercadoAffiliateUpdatesOp } from "@/services/affiliate-updates.server";
import { readAffiliateRuntime } from "@/services/affiliate-runtime.server";

// Synthetic identifiers. The transport is replaced in every Shopee test.
const mlOrigin =
  "https://www.mercadolivre.com.br/produto-de-teste/p/MLB123456?pdp_filters=item_id:MLB987654";
const spOrigin = "https://shopee.com.br/product/7001/9001?modelId=123";
const spShort = "https://s.shopee.com.br/fixture";
const fakeSecret = "fixture-only-no-live-api-key";
const shopee = {
  provider: "shopee" as const,
  enabled: true,
  appId: "123",
  secret: fakeSecret,
  subIds: ["qa"],
};
const mlFixture = {
  provider: "mercadolivre" as const,
  enabled: true,
  profile: "teste",
  mattWord: "teste",
  mattTool: "987",
};

describe("Validação e protocolos de afiliados", () => {
  it("identifica marketplaces e sugere a loja existente, inclusive pelo encurtador", () => {
    expect(detectAffiliateProvider(new URL(spOrigin))).toBe("shopee");
    expect(
      suggestAffiliateStore("https://meli.la/example", createInitialLocalState().stores)?.id,
    ).toBe("str_mercado_livre");
    expect(
      detectAffiliateProvider(new URL("https://shopee.com.br.example.org/product/1/2")),
    ).toBeUndefined();
    expect(
      isAffiliateProductUrl(
        "mercadolivre",
        new URL("https://produto.mercadolivre.com.br/MLB-123456-teste-_JM"),
      ),
    ).toBe(true);
    expect(
      isAffiliateProductUrl(
        "mercadolivre",
        new URL("https://www.mercadolivre.com.br/social/teste"),
      ),
    ).toBe(false);
    expect(
      isAffiliateProductUrl(
        "mercadolivre",
        new URL("https://www.mercadolivre.com.br/ofertas/p/MLB123456"),
      ),
    ).toBe(false);
  });

  it.each([
    "http://shopee.com.br/product/1/2",
    "https://foo@shopee.com.br/product/1/2",
    "https://shopee.com.br:444/product/1/2",
    "https://shopee.com.br\\product",
    "https://shopee.com.br/product/1/2\n",
    "javascript:alert(1)",
  ])("rejeita URL insegura %j", (url) => expect(parseAffiliateUrl(url)).toBeNull());

  it("substitui atribuições duplicadas em teste e preserva anúncio, vendedor, variação e fragmento", () => {
    const url = new URL(
      mlOrigin +
        "&seller_id=123&variation=99&matt_word=outro&matt_word=duplicado&MaTT_TOOL=32&tag=third#variacao",
    );
    expect(hasAffiliateTracking("mercadolivre", url)).toBe(true);
    const result = parameterizeMercadoLivre(url, mlFixture);
    expect(result).toBe(parameterizeMercadoLivre(new URL(result), mlFixture));
    const parsed = new URL(result);
    expect(parsed.searchParams.get("pdp_filters")).toBe("item_id:MLB987654");
    expect(parsed.searchParams.get("seller_id")).toBe("123");
    expect(parsed.searchParams.get("variation")).toBe("99");
    expect(parsed.searchParams.getAll("matt_word")).toEqual(["teste"]);
    expect(parsed.searchParams.getAll("matt_tool")).toEqual(["987"]);
    expect(parsed.searchParams.has("MaTT_TOOL")).toBe(false);
    expect(parsed.searchParams.has("tag")).toBe(false);
    expect(parsed.hash).toBe("#variacao");
    expect(url.searchParams.getAll("matt_word")).toHaveLength(2);
  });

  it("resolve apenas redirecionamentos do mesmo provedor e diferencia encurtador expirado", async () => {
    const start = new URL("https://meli.la/test");
    const redirect = (location: string) =>
      new Response(null, { status: 302, headers: { location } });
    const valid = vi
      .fn()
      .mockResolvedValueOnce(redirect("https://mercadolivre.com/sec/fixture"))
      .mockResolvedValueOnce(redirect(mlOrigin));
    expect((await resolveAffiliateProductUrl("mercadolivre", start, valid)).href).toEqual(mlOrigin);
    expect(valid).toHaveBeenCalledTimes(2);
    const blocked = vi.fn().mockResolvedValue(redirect("https://127.0.0.1/product/1"));
    await expect(resolveAffiliateProductUrl("mercadolivre", start, blocked)).rejects.toMatchObject({
      code: "redirect_blocked",
    });
    expect(blocked).toHaveBeenCalledTimes(1);
    await expect(
      resolveAffiliateProductUrl(
        "mercadolivre",
        start,
        vi.fn().mockResolvedValue(redirect(start.href)),
      ),
    ).rejects.toMatchObject({ code: "redirect_blocked" });
    await expect(
      resolveAffiliateProductUrl(
        "mercadolivre",
        start,
        vi.fn().mockResolvedValue(new Response(null, { status: 410 })),
      ),
    ).rejects.toMatchObject({ code: "unavailable" });
  });

  it("assina os bytes exatos e utiliza variáveis GraphQL com ShortLinkInput!", () => {
    const { body, headers } = buildShopeeRequest(spOrigin, ["qa"], "123", fakeSecret, 1700000000);
    const expected = createHash("sha256")
      .update("1231700000000" + body + fakeSecret)
      .digest("hex");
    expect(headers.Authorization).toBe(
      "SHA256 Credential=123, Timestamp=1700000000, Signature=" + expected,
    );
    const payload = JSON.parse(body);
    expect(payload.query).toContain("$input: ShortLinkInput!");
    expect(payload.query).not.toContain(spOrigin);
    expect(payload.variables).toEqual({ input: { originUrl: spOrigin, subIds: ["qa"] } });
  });

  it("trata HTTP, erros em HTTP 200, redirecionamentos de saída inválidos e falhas transitórias", async () => {
    const config = { ...shopee, subIds: ["qa"] };
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(
        Response.json({ data: { generateShortLink: { shortLink: spShort } } }),
      );
    await expect(generateShopeeLink(new URL(spOrigin), config, request)).resolves.toBe(spShort);
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[0][0]).toBe("https://open-api.affiliate.shopee.com.br/graphql");
    expect(request.mock.calls[0][1]).toMatchObject({ method: "POST", redirect: "error" });
    const errors = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        errors: [{ extensions: { code: 10030 }, message: "Mensagem externa confidencial" }],
        data: { generateShortLink: { shortLink: spShort } },
      }),
    );
    await expect(generateShopeeLink(new URL(spOrigin), config, errors)).rejects.toMatchObject({
      code: "rate_limited",
    });
    expect(errors).toHaveBeenCalledTimes(1);
    const badLink = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        data: { generateShortLink: { shortLink: "https://example.org/fixture" } },
      }),
    );
    await expect(generateShopeeLink(new URL(spOrigin), config, badLink)).rejects.toMatchObject({
      code: "upstream",
    });
    await expect(
      generateShopeeLink(
        new URL(spOrigin),
        config,
        vi.fn().mockRejectedValue(new DOMException("timeout", "TimeoutError")),
      ),
    ).rejects.toMatchObject({ code: "upstream" });
  });
});

describe("Motor e editor em persistência isolada", () => {
  let folder: string;

  beforeEach(async () => {
    role.value = "owner";
    vi.stubEnv("PESCAOFERTA_MERCADOLIVRE_AUTO_APPROVED", "");
    vi.stubEnv("ADMIN_SECRETS_ENCRYPTION_KEY", "affiliate-integration-test-key-only");
    folder = await mkdtemp(join(tmpdir(), "pescaoferta-affiliates-"));
    setLocalStatePathForTests(join(folder, "workspace.json"));
    await mutateOperationsState((state) => {
      state.stores.push({
        ...state.stores[0],
        id: "str_shopee",
        slug: "shopee",
        name: "Shopee",
        domains: ["shopee.com.br"],
        affiliateDomains: ["s.shopee.com.br"],
      });
      state.stores = state.stores.map((store) =>
        store.id === "str_mercado_livre" ? { ...store, affiliateDomains: ["meli.la"] } : store,
      );
    });
  });
  afterEach(async () => {
    setLocalStatePathForTests(null);
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    await rm(folder, { recursive: true, force: true });
  });

  it("separa leitura, mutação e segredos por papel e protege o segredo em repouso", async () => {
    role.value = "anonymous";
    expect(await getAffiliateSettingsOp()).toMatchObject({ ok: false });
    role.value = "editor";
    expect(await getAffiliateSettingsOp()).toMatchObject({ ok: true, settings: null });
    expect(await saveAffiliateSettingsOp(shopee)).toMatchObject({ ok: false });
    role.value = "owner";
    expect(await saveAffiliateSettingsOp(shopee)).toEqual({ ok: true });
    const settings = await getAffiliateSettingsOp();
    expect(settings).toMatchObject({ settings: { shopee: { hasSecret: true } } });
    expect(JSON.stringify(settings)).not.toContain(fakeSecret);
    const state = await readAffiliateRuntime();
    expect(state.shopee?.secret).toBeTruthy();
    expect(JSON.stringify(state)).not.toContain(fakeSecret);
    expect(state.audit?.at(-1)).toMatchObject({
      action: "configuration_updated",
      provider: "shopee",
    });
  });

  it("gera, reutiliza, persiste e invalida o resultado da Shopee após rotação", async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockImplementation(async () =>
        Response.json({ data: { generateShortLink: { shortLink: spShort } } }),
      );
    vi.stubGlobal("fetch", request);
    const conversion = { storeId: "str_shopee", originalUrl: spOrigin, purpose: "offer" as const };
    expect(await generateAffiliateLinkOp(conversion)).toMatchObject({
      errorCode: "not_configured",
    });
    await saveAffiliateSettingsOp(shopee);
    expect(await generateAffiliateLinkOp(conversion)).toMatchObject({
      errorCode: "pending_validation",
    });
    expect(
      await generateAffiliateLinkOp({ ...conversion, storeId: "", purpose: "connection" }),
    ).toMatchObject({ success: true });
    const preview = await generateAffiliateLinkOp(conversion);
    expect(preview).toMatchObject({ success: true, affiliateUrl: spShort });
    const draft = await createManualDraftOp({
      initialPayload: {
        name: "Fixture de produto Shopee",
        storeId: "str_shopee",
        destinationUrl: spOrigin,
        sourceUrl: spOrigin,
        affiliateMode: "automatic",
        affiliateUrl: "https://example.org/injected",
      },
    });
    if (draft.kind !== "ok") throw new Error(draft.message);
    expect(request).toHaveBeenCalledTimes(1);
    expect(draft.data.payload).toMatchObject({
      destinationUrl: spOrigin,
      affiliateUrl: spShort,
      affiliateGeneration: { provider: "shopee" },
    });
    await expect(verifyAffiliatePublication(draft.data.payload)).resolves.toBeUndefined();
    await expect(
      verifyAffiliatePublication({
        ...draft.data.payload,
        affiliateUrl: "https://s.shopee.com.br/forged",
      }),
    ).rejects.toMatchObject({ code: "configuration_changed" });
    expect((await readOperationsState()).drafts[0].payload.affiliateUrl).toBe(spShort);
    const failure = await saveOfferDraftOp({
      id: draft.data.id,
      expectedVersion: draft.data.version,
      payload: { destinationUrl: "https://www.mercadolivre.com.br/p/MLB123456" },
    });
    expect(failure).toMatchObject({ kind: "validation" });
    expect((await readOperationsState()).drafts[0].payload.destinationUrl).toBe(spOrigin);
    await saveAffiliateSettingsOp({ ...shopee, secret: "fixture-rotated" });
    await expect(verifyAffiliatePublication(draft.data.payload)).rejects.toMatchObject({
      code: "configuration_changed",
    });
    expect(await generateAffiliateLinkOp(conversion)).toMatchObject({
      errorCode: "pending_validation",
    });
    expect(request).toHaveBeenCalledTimes(1);
    await saveAffiliateSettingsOp({ ...shopee, removeCredentials: true });
    expect((await readAffiliateRuntime()).shopee).toMatchObject({
      secret: null,
      enabled: false,
      appId: "",
    });
  });

  it("isolates previews, offers manual fallback and requires independent enablement of Mercado Livre", async () => {
    const input = { storeId: "str_mercado_livre", originalUrl: mlOrigin };
    const pending = await generateAffiliateLinkOp({ ...input, purpose: "preview" });
    expect(pending).toMatchObject({
      success: true,
      generationStatus: "experimental",
      validationStatus: "syntax_only",
    });
    expect(await generateAffiliateLinkOp({ ...input, purpose: "offer" })).toMatchObject({
      errorCode: "pending_validation",
    });
    const created = await createManualDraftOp({
      initialPayload: {
        name: "Fixture de produto Mercado Livre",
        storeId: input.storeId,
        destinationUrl: mlOrigin,
        sourceUrl: mlOrigin,
      },
    });
    if (created.kind !== "ok") throw new Error(created.message);
    const save = (
      expectedVersion: number,
      payload: Parameters<typeof saveOfferDraftOp>[0]["payload"],
      bypass = false,
    ) =>
      saveOfferDraftOp({
        id: created.data.id,
        expectedVersion,
        payload,
        saveWithoutAffiliateGeneration: bypass,
      });
    if (!pending.success) throw new Error(pending.errorCode);
    expect(
      await save(created.data.version, {
        affiliateMode: "manual",
        affiliateUrl: pending.affiliateUrl,
      }),
    ).toMatchObject({ kind: "validation" });
    const draft = await save(created.data.version, { affiliateMode: "automatic" }, true);
    if (draft.kind !== "ok") throw new Error(draft.message);
    expect(draft.data.payload.affiliateUrl).toBe("");
    const manual = await save(draft.data.version, {
      affiliateMode: "manual",
      affiliateUrl: "https://meli.la/official-fixture",
    });
    if (manual.kind !== "ok") throw new Error(manual.message);
    expect(manual.data.payload.affiliateUrl).toBe("https://meli.la/official-fixture");
    const none = await save(manual.data.version, {
      affiliateMode: "none",
      destinationUrl: "https://www.mercadolivre.com.br/p/MLB123457",
    });
    expect(none).toMatchObject({ kind: "ok", data: { payload: { affiliateUrl: "" } } });
    const settings = {
      ...mlFixture,
      officialReference: "https://meli.la/official-fixture",
      evidence: "fixture",
      approved: false,
    };
    expect(await saveAffiliateSettingsOp(settings)).toMatchObject({ ok: true });
    expect(await saveAffiliateSettingsOp({ ...settings, approved: true })).toMatchObject({
      ok: false,
    });
    vi.stubEnv("PESCAOFERTA_MERCADOLIVRE_AUTO_APPROVED", "true");
    expect(await saveAffiliateSettingsOp({ ...settings, approved: true })).toMatchObject({
      ok: true,
    });
    expect(await generateAffiliateLinkOp({ ...input, purpose: "offer" })).toMatchObject({
      success: true,
      validationStatus: "commercially_reviewed",
    });
    expect(await saveAffiliateSettingsOp({ ...settings, enabled: false })).toMatchObject({
      ok: true,
    });
    expect(await generateAffiliateLinkOp({ ...input, purpose: "offer" })).toMatchObject({
      errorCode: "disabled",
    });
  });

  it("aplica Matt Word e Matt Tool às novas gerações e prepara somente os cadastros escolhidos ou todos", async () => {
    const firstSettings = {
      ...mlFixture,
      officialReference: "https://meli.la/official-fixture",
      evidence: "evidência sintética de QA",
      approved: false,
    };
    vi.stubEnv("PESCAOFERTA_MERCADOLIVRE_AUTO_APPROVED", "true");
    expect(await saveAffiliateSettingsOp(firstSettings)).toEqual({ ok: true });
    expect(await saveAffiliateSettingsOp({ ...firstSettings, approved: true })).toEqual({
      ok: true,
    });
    const old = await createManualDraftOp({
      initialPayload: {
        name: "Mercado Livre antigo no teste",
        storeId: "str_mercado_livre",
        destinationUrl: mlOrigin,
        sourceUrl: mlOrigin,
        affiliateMode: "automatic",
      },
    });
    const anotherUrl = "https://www.mercadolivre.com.br/p/MLB123458";
    const another = await createManualDraftOp({
      initialPayload: {
        name: "Mercado Livre sem link no teste",
        storeId: "str_mercado_livre",
        destinationUrl: anotherUrl,
        sourceUrl: anotherUrl,
      },
    });
    if (old.kind !== "ok" || another.kind !== "ok") throw new Error("Fixtures não criados");
    const oldLink = old.data.payload.affiliateUrl;
    const oldConfig = (await readAffiliateRuntime()).mercadolivre!;
    const publishedOrigin = "https://www.mercadolivre.com.br/p/MLB123459";
    const legacyPublished = {
      ...another.data.payload,
      name: "Mercado Livre publicado no teste",
      slug: "ml-published-fixture",
      destinationUrl: publishedOrigin,
      sourceUrl: publishedOrigin,
      affiliateUrl: "https://meli.la/official-fixture",
    };
    await mutateOperationsState((state) => {
      state.publishedOffers.push({
        id: "ml-published-fixture",
        slug: legacyPublished.slug,
        catalogProductId: null,
        draftId: null,
        publicVersion: 1,
        status: "published",
        archivedAt: null,
        publishedAt: "",
        verifiedAt: "",
        expiresAt: "",
        updatedAt: "",
        payload: legacyPublished,
      });
    });

    const changedSettings = { ...firstSettings, mattWord: "nova-etiqueta", mattTool: "654" };
    expect(await saveAffiliateSettingsOp(changedSettings)).toEqual({ ok: true });
    expect(
      await prepareMercadoAffiliateUpdatesOp({
        scope: "all",
        expectedConfigurationId: oldConfig.id,
      }),
    ).toMatchObject({ ok: false });
    const editedOld = await saveOfferDraftOp({
      id: old.data.id,
      expectedVersion: old.data.version,
      payload: { description: "Edição sem alteração de afiliado." },
    });
    expect(editedOld).toMatchObject({ kind: "ok", data: { payload: { affiliateUrl: oldLink } } });
    expect(await saveAffiliateSettingsOp({ ...changedSettings, approved: true })).toEqual({
      ok: true,
    });
    const config = (await readAffiliateRuntime()).mercadolivre!;
    const newer = await createManualDraftOp({
      initialPayload: {
        name: "Mercado Livre novo no teste",
        storeId: "str_mercado_livre",
        destinationUrl: "https://www.mercadolivre.com.br/p/MLB123460",
        affiliateMode: "automatic",
      },
    });
    expect(newer).toMatchObject({
      kind: "ok",
      data: {
        payload: { affiliateUrl: expect.stringContaining("matt_word=nova-etiqueta&matt_tool=654") },
      },
    });

    role.value = "editor";
    expect(
      await prepareMercadoAffiliateUpdatesOp({ scope: "all", expectedConfigurationId: config.id }),
    ).toMatchObject({ ok: false });
    role.value = "owner";
    expect(
      await prepareMercadoAffiliateUpdatesOp({
        scope: "selected",
        ids: [old.data.id],
        expectedConfigurationId: config.id,
      }),
    ).toEqual({ ok: true, prepared: 1, skipped: 0, unchanged: 0 });
    const selected = await readOperationsState();
    expect(
      selected.drafts.find((draft) => draft.id === old.data.id)?.payload.affiliateUrl,
    ).toContain("matt_tool=654");
    expect(
      selected.drafts.find((draft) => draft.id === another.data.id)?.payload.affiliateUrl,
    ).toBe("");
    expect(selected.drafts.some((draft) => draft.publicId === "ml-published-fixture")).toBe(false);

    expect(
      await prepareMercadoAffiliateUpdatesOp({
        scope: "all",
        expectedConfigurationId: config.id,
      }),
    ).toEqual({ ok: true, prepared: 2, skipped: 0, unchanged: 2 });
    const all = await readOperationsState();
    const proposed = all.drafts.find((draft) => draft.publicId === "ml-published-fixture");
    expect(proposed?.payload.affiliateUrl).toContain("matt_word=nova-etiqueta&matt_tool=654");
    expect(all.publishedOffers[0].payload.affiliateUrl).toBe(legacyPublished.affiliateUrl);
    expect(all.publishedOffers[0].publicVersion).toBe(1);
    expect(
      await prepareMercadoAffiliateUpdatesOp({
        scope: "all",
        expectedConfigurationId: config.id,
      }),
    ).toEqual({ ok: true, prepared: 0, skipped: 0, unchanged: 4 });
  });

  it("deduplica chamadas concorrentes e limita novas gerações por workspace", async () => {
    const request = {
      storeId: "str_mercado_livre",
      originalUrl: mlOrigin,
      purpose: "preview" as const,
    };
    const concurrent = await Promise.all([
      generateAffiliateLinkOp(request),
      generateAffiliateLinkOp(request),
    ]);
    expect(concurrent.filter((result) => result.success).length).toBeGreaterThan(0);
    expect((await readAffiliateRuntime()).quota?.mercadolivre?.count).toBe(1);
    for (let index = 0; index < 4; index++) {
      expect(await generateAffiliateLinkOp({ ...request, refresh: true })).toMatchObject({
        success: true,
      });
    }
    expect(await generateAffiliateLinkOp({ ...request, refresh: true })).toMatchObject({
      errorCode: "rate_limited",
    });
    expect(await generateAffiliateLinkOp(request)).toMatchObject({ success: true });
  });
});
