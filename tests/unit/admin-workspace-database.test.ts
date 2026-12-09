import { liveProductRowSchema, mapLiveProduct } from "@/services/live-catalog-mappers";
import { productPriceLabel } from "@/domain/products/price-label";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { createInitialLocalState, createDraftInState } from "@/services/admin-store.server";
import { createCouponValidationSnapshot } from "@/domain/admin/coupons";
import { createDefaultSourceRegistrySettings } from "@/domain/admin/source-registry";
import type {
  AdminCouponRecord,
  AdminOperatorContext,
  PublishedOfferRecord,
} from "@/domain/admin/types";

const ownerId = "00000000-0000-4000-8000-000000000001";
const editorId = "00000000-0000-4000-8000-000000000002";
const owner: AdminOperatorContext = {
  authenticated: true,
  authorized: true,
  mode: "supabase",
  userId: ownerId,
  email: null,
  displayName: "Operador de teste",
  role: "owner",
  canPublish: true,
  canManageSettings: true,
  aiAvailable: false,
  aiEnabled: false,
  aiProviderLabel: "",
  aiTier: null,
  aiModel: null,
};

describe("Backend administrativo PostgreSQL: persistência, publicação, RLS e atomicidade", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
      CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      GRANT USAGE ON SCHEMA public TO anon,authenticated,service_role;
      INSERT INTO auth.users VALUES('${ownerId}'),('${editorId}');`);
    await db.exec(await readFile("db/schema.sql", "utf8"));
    const migration = await readFile("db/admin-workspace.sql", "utf8");
    await db.exec(migration);
    await db.exec(migration);
    await db.exec(await readFile("db/admin-workspace-authenticated-rpc.sql", "utf8"));
    await db.exec(
      `INSERT INTO public.catalog_operators(user_id,role,active) VALUES('${ownerId}','owner',true),('${editorId}','editor',true);`,
    );
  }, 30_000);
  afterAll(async () => {
    await db?.close();
  });

  it("isola a configuração e as reservas de afiliados do acesso REST de operadores e visitantes", async () => {
    const migration = await readFile("db/admin-affiliates.sql", "utf8");
    await db.exec(migration);
    for (const role of ["anon", "authenticated"]) {
      await db.exec(`SET ROLE ${role}`);
      try {
        await expect(db.query("SELECT data FROM public.admin_affiliate_runtime")).rejects.toThrow(
          /permission denied/,
        );
        await expect(
          db.query("UPDATE public.admin_affiliate_runtime SET data = '{}'"),
        ).rejects.toThrow(/permission denied/);
      } finally {
        await db.exec("RESET ROLE");
      }
    }
    await db.exec("SET ROLE service_role");
    try {
      const update =
        "UPDATE public.admin_affiliate_runtime SET revision = revision + 1 WHERE revision = 0 RETURNING revision";
      expect((await db.query(update)).rows).toHaveLength(1);
      expect((await db.query(update)).rows).toHaveLength(0);
    } finally {
      await db.exec("RESET ROLE");
    }
    await db.exec(migration);
  });

  it("permite ao servidor ler as referências usadas no bootstrap do painel", async () => {
    const migration = await readFile("db/admin-workspace-reference-read.sql", "utf8");
    await db.exec(migration);

    await db.exec("SET ROLE service_role");
    try {
      for (const table of ["stores", "categories", "products", "coupons"] as const) {
        await db.query(`SELECT id FROM public.${table} LIMIT 0`);
      }
    } finally {
      await db.exec("RESET ROLE");
    }
  });

  it("vincula as RPCs autenticadas ao operador da sessão e bloqueia personificação", async () => {
    const asAuthenticated = async <T>(actor: string, operation: () => Promise<T>) => {
      await db.exec("SET ROLE authenticated");
      await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [actor]);
      try {
        return await operation();
      } finally {
        await db.exec("RESET ROLE");
        await db.query("SELECT set_config('request.jwt.claim.sub','',false)");
      }
    };

    const ownerState = await asAuthenticated(ownerId, () =>
      db.query<{ admin_load_workspace: { revision: number; state: null } }>(
        "SELECT public.admin_load_workspace()",
      ),
    );
    expect(ownerState.rows[0]?.admin_load_workspace).toEqual({ revision: 0, state: null });
    await expect(
      asAuthenticated("00000000-0000-4000-8000-000000000003", () =>
        db.query("SELECT public.admin_load_workspace()"),
      ),
    ).rejects.toThrow(/FORBIDDEN/);

    await expect(
      asAuthenticated(editorId, () =>
        db.query("SELECT public.admin_commit_workspace($1::uuid,$2::bigint,$3::jsonb)", [
          ownerId,
          0,
          "{}",
        ]),
      ),
    ).rejects.toThrow(/permission denied/i);

    await db.exec("SET ROLE anon");
    try {
      await expect(db.query("SELECT public.admin_load_workspace()")).rejects.toThrow(
        /permission denied/i,
      );
    } finally {
      await db.exec("RESET ROLE");
      await db.query("SELECT set_config('request.jwt.claim.sub','',false)");
    }
  });

  it("publica no catálogo anônimo, preserva a vitrine ao editar e pausa sem apagar IDs", async () => {
    const state = createInitialLocalState();
    state.stores = [{ ...state.stores[0], logoUrl: "", domains: ["amazon.com.br"] }];
    state.categories = [state.categories.find((c) => c.id === "eletronicos")!];
    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 86_400_000).toISOString();
    const draft = createDraftInState(state, owner, {
      initialPayload: {
        name: "Produto de fixture",
        description: "Somente no banco descartável",
        storeId: "str_amazon",
        categoryId: "eletronicos",
        currentPrice: 50,
        originalPrice: 100,
        sourceUrl: "https://www.amazon.com.br/dp/FIXTURE",
        destinationUrl: "https://www.amazon.com.br/dp/FIXTURE",
        imageUrl: "https://example.com/fixture.png",
        available: true,
        imageRightsConfirmed: true,
        permissionReference: "Licença da fixture",
        expiresAt,
      },
    });
    const reviewed = {
      ...draft,
      lastReview: {
        reviewedPayload: structuredClone(draft.payload),
        draftVersion: 1,
        sourceUrl: draft.payload.sourceUrl,
        permissionReference: "Licença da fixture",
        checkedConditions: {
          priceChecked: true,
          referencePriceChecked: true,
          storeAndVariantChecked: true,
          availabilityChecked: true,
          destinationLinkChecked: true,
          imageRightsChecked: true,
          validityChecked: true,
          couponTermsChecked: true,
        },
        notes: "Fixture",
        reviewerId: ownerId,
        reviewerName: "Teste",
        verifiedAt: now,
        reviewExpiresAt: expiresAt,
      },
    };
    state.drafts[0] = reviewed;
    const offer: PublishedOfferRecord = {
      id: "prd_fixture",
      slug: draft.payload.slug,
      catalogProductId: null,
      draftId: draft.id,
      publicVersion: 1,
      status: "published",
      archivedAt: null,
      publishedAt: now,
      verifiedAt: now,
      expiresAt,
      updatedAt: now,
      payload: structuredClone(draft.payload),
    };
    state.publishedOffers = [offer];

    const commit = async (revision: number, value = state, actor = ownerId) => {
      await db.exec("SET ROLE authenticated");
      await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [actor]);
      try {
        return await db.query("SELECT public.admin_commit_workspace($1::bigint,$2::jsonb)", [
          revision,
          JSON.stringify(value),
        ]);
      } finally {
        await db.exec("RESET ROLE");
        await db.query("SELECT set_config('request.jwt.claim.sub','',false)");
      }
    };
    await commit(0);
    await db.exec("SET ROLE anon");
    expect((await db.query("SELECT id,current_price FROM public.products")).rows).toEqual([
      { id: "prd_fixture", current_price: "50.00" },
    ]);
    await expect(db.query("SELECT * FROM admin_private.workspace")).rejects.toThrow();
    await expect(db.query("SELECT public.admin_load_workspace($1)", [ownerId])).rejects.toThrow();
    await db.exec("RESET ROLE");

    state.drafts[0] = {
      ...reviewed,
      version: 2,
      payload: { ...reviewed.payload, name: "Alteração ainda privada" },
      lastReview: null,
    };
    await commit(1);
    expect(
      (await db.query<{ name: string }>("SELECT name FROM public.products")).rows[0].name,
    ).toBe("Produto de fixture");
    await expect(commit(1)).rejects.toThrow(/WORKSPACE_CONFLICT/);

    const invalid = structuredClone(state);
    invalid.publishedOffers[0] = {
      ...offer,
      publicVersion: 2,
      payload: { ...offer.payload, currentPrice: 1 },
    };
    await expect(commit(2, invalid)).rejects.toThrow(/PUBLICATION_REVIEW_REQUIRED/);
    expect((await db.query("SELECT revision FROM admin_private.workspace")).rows).toEqual([
      { revision: 2 },
    ]);
    await expect(commit(2, invalid, editorId)).rejects.toThrow(/OWNER_REQUIRED/);
    const editorSettingsMutation = structuredClone(state);
    editorSettingsMutation.workspaceSettings = {
      editorial: {
        defaultReviewWindowDays: 3,
        defaultOfferExpiryDays: 5,
        defaultProductType: "physical",
        defaultCategoryId: "",
        defaultStoreId: "",
        autoNormalizeSlugs: true,
      },
      capture: { preferAiOnCapture: false, defaultQueueFilter: "pending" },
      distribution: {
        publicSiteBaseUrl: "",
        seoBrandSuffix: "Tô Liso",
        defaultHashtags: ["#ToLisoApp"],
        whatsappFooterNote: "",
        instagramCtaLine: "",
      },
      vitrine: { tickerMode: "recent", tickerText: "" },
      sourceRegistry: createDefaultSourceRegistrySettings(),
    };
    await expect(commit(2, editorSettingsMutation, editorId)).rejects.toThrow(/OWNER_REQUIRED/);

    state.publishedOffers[0] = { ...offer, publicVersion: 2, status: "paused" };
    await commit(2);
    await db.exec("SET ROLE anon");
    expect((await db.query("SELECT id FROM public.products")).rows).toEqual([]);
    await expect(db.query("UPDATE public.products SET status='published'")).rejects.toThrow();
    await db.exec("RESET ROLE");
    expect((await db.query("SELECT id FROM public.products")).rows).toEqual([
      { id: "prd_fixture" },
    ]);

    const freeDraft = createDraftInState(state, owner, {
      initialPayload: {
        ...draft.payload,
        name: "Teste gratuito",
        slug: "teste-gratuito",
        currentPrice: 0,
        originalPrice: null,
        priceMode: "free",
        productType: "free",
        freeOfferKind: "free_trial",
      },
    });
    state.drafts[0] = {
      ...freeDraft,
      lastReview: {
        ...reviewed.lastReview,
        reviewedPayload: structuredClone(freeDraft.payload),
        draftVersion: 1,
      },
    };
    state.publishedOffers.push({
      ...offer,
      id: "prd_free",
      slug: "teste-gratuito",
      draftId: freeDraft.id,
      payload: structuredClone(freeDraft.payload),
    });
    await commit(3);
    await db.exec("SET ROLE anon");
    const freeRow = (await db.query("SELECT * FROM public.products WHERE id='prd_free'")).rows[0];
    const publicFree = mapLiveProduct(
      liveProductRowSchema.parse(JSON.parse(JSON.stringify(freeRow))),
      "Loja",
      "Categoria",
    );
    expect(publicFree.currentPrice).toBe(0);
    expect(publicFree.discountPercentage).toBe(0);
    expect(productPriceLabel(publicFree)).toBe("Teste grátis");
    await db.exec("RESET ROLE");

    const couponBase: Omit<AdminCouponRecord, "validationSnapshot"> = {
      permissionReference: "Condições do parceiro conferidas no teste",
      id: "cpn_fixture",
      slug: "cupom-fixture",
      storeId: "str_amazon",
      title: "Cupom de teste",
      description: "Somente no banco descartável",
      code: "FIXTURE10",
      isAutomaticOffer: false,
      discountType: "percentage",
      discountValue: 10,
      minimumPurchase: null,
      expiresAt,
      validatedAt: now,
      terms: "Condições fictícias de teste",
      destinationUrl: "https://www.amazon.com.br/dp/FIXTURE",
      sourceUrl: "https://www.amazon.com.br/dp/FIXTURE",
      status: "published",
      publicVersion: 1,
      createdAt: now,
      updatedAt: now,
    };
    const coupon: AdminCouponRecord = {
      ...couponBase,
      validationSnapshot: createCouponValidationSnapshot(couponBase),
    };
    const couponState = structuredClone(state);
    couponState.coupons = [coupon];
    await commit(4, couponState);
    state.coupons = [coupon];
    await db.exec("SET ROLE anon");
    expect((await db.query("SELECT id,code FROM public.coupons")).rows).toEqual([
      { id: "cpn_fixture", code: "FIXTURE10" },
    ]);
    await db.exec("RESET ROLE");

    const invalidCouponState = structuredClone(couponState);
    invalidCouponState.coupons[0] = {
      ...coupon,
      publicVersion: 2,
      permissionReference: "",
      validationSnapshot: { ...coupon.validationSnapshot!, permissionReference: "" },
    };
    await expect(commit(5, invalidCouponState)).rejects.toThrow(/COUPON_REVIEW_REQUIRED/);
    expect(
      (await db.query("SELECT public_version FROM public.coupons WHERE id='cpn_fixture'")).rows,
    ).toEqual([{ public_version: 1 }]);

    const privateCouponDraftState = structuredClone(couponState);
    privateCouponDraftState.couponDrafts = [
      {
        ...coupon,
        title: "Cupom editado ainda em revisão",
        status: "draft",
        publicVersion: 2,
        validatedAt: null,
        validationSnapshot: null,
      },
    ];
    await commit(5, privateCouponDraftState, editorId);
    expect(
      (await db.query("SELECT title FROM public.coupons WHERE id='cpn_fixture'")).rows,
    ).toEqual([{ title: "Cupom de teste" }]);

    const revisedCouponBase: Omit<AdminCouponRecord, "validationSnapshot"> = {
      ...coupon,
      title: "Cupom editado e revisado",
      publicVersion: 3,
      validatedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const revisedCoupon: AdminCouponRecord = {
      ...revisedCouponBase,
      validationSnapshot: createCouponValidationSnapshot(revisedCouponBase),
    };
    const publishedCouponState = structuredClone(privateCouponDraftState);
    publishedCouponState.coupons = [revisedCoupon];
    publishedCouponState.couponDrafts = [];
    await commit(6, publishedCouponState);
    state.coupons = [revisedCoupon];
    expect(
      (await db.query("SELECT title,public_version FROM public.coupons WHERE id='cpn_fixture'"))
        .rows,
    ).toEqual([{ title: "Cupom editado e revisado", public_version: 3 }]);

    // Audit cannot disappear through a later application bug.
    const truncated = { ...state, events: [] };
    await expect(commit(7, truncated)).rejects.toThrow(/AUDIT_IMMUTABLE/);
    await db.exec(`UPDATE public.catalog_operators SET active=false WHERE user_id='${ownerId}'`);
    await expect(commit(7)).rejects.toThrow(/FORBIDDEN/);
  }, 30_000);

  it("interrompe a migração se a versão normalizada antiga ainda contém operação privada", async () => {
    const isolated = new PGlite();
    try {
      await isolated.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
        CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY);
        CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT NULL::uuid $$;
        GRANT USAGE ON SCHEMA public TO anon,authenticated,service_role;`);
      await isolated.exec(await readFile("db/schema.sql", "utf8"));
      await isolated.exec(
        "CREATE TABLE public.catalog_drafts(id text PRIMARY KEY); INSERT INTO public.catalog_drafts VALUES('preserve-me');",
      );
      await expect(isolated.exec(await readFile("db/admin-workspace.sql", "utf8"))).rejects.toThrow(
        /LEGACY_ADMIN_DATA_PRESENT/,
      );
      await isolated.exec("ROLLBACK");
      expect((await isolated.query("SELECT id FROM public.catalog_drafts")).rows).toEqual([
        { id: "preserve-me" },
      ]);
      const migratedWorkspace = await isolated.query<{ table_name: string | null }>(
        "SELECT to_regclass('admin_private.workspace')::text AS table_name",
      );
      expect(migratedWorkspace.rows[0]?.table_name).toBeNull();
    } finally {
      await isolated.close();
    }
  }, 30_000);
});
