/**
 * CONTRATO DE FUNÇÕES DE SERVIDOR — CENTRAL INTELIGENTE DE OPERAÇÕES
 * ---------------------------------------------------------------------------
 * Todas as mutações administrativas trafegam por POST via TanStack Start
 * `createServerFn` (protegidas pelo CSRF middleware de `src/start.ts` e com
 * cabeçalhos `Cache-Control: private, no-store` e `Referrer-Policy: no-referrer`).
 */

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { affiliateRequestSchema, affiliateSettingsSchema } from "@/domain/admin/affiliates";
import {
  generateAffiliateLinkOp,
  getAffiliateSettingsOp,
  saveAffiliateSettingsOp,
} from "./affiliate-engine.server";
import { mercadoAffiliateUpdateSchema } from "@/domain/admin/affiliate-updates";
import { prepareMercadoAffiliateUpdatesOp } from "./affiliate-updates.server";
import { adminBlogPostInputSchema, blogStatusSchema } from "@/domain/blog";
import {
  deleteAdminBlogDraftOp,
  saveAdminBlogPostOp,
  setAdminBlogPostStatusOp,
} from "./admin-blog.server";
import { ADMIN_COUPON_FIELD_LIMITS } from "@/domain/admin/coupons";
import { offerDraftPayloadSchema } from "@/domain/admin/offer-validation";
import { adminWorkspaceSettingsSchema } from "@/domain/admin/settings";
import {
  getAdminLoginStateOp,
  getAdminOperatorContext,
  requestAdminLoginCodeOp,
  setLocalSandboxPersonaCookie,
  signOutAdminOp,
  verifyAdminLoginCodeOp,
} from "./admin-auth.server";
import {
  captureOpportunitiesOp,
  clearAiProviderConfigOp,
  createManualDraftOp,
  discardCaptureItemOp,
  duplicateOfferDraftOp,
  enrichDraftMissingFieldsOp,
  getWorkspaceSnapshotOp,
  openEditDraftForPublishedOfferOp,
  pauseOrArchiveOffersOp,
  promoteCaptureToDraftOp,
  publishOfferDraftOp,
  quickUpdateOfferPriceOp,
  reprocessCaptureItemOp,
  reviewOfferDraftOp,
  saveAdminCouponOp,
  saveAiGlobalSettingsOp,
  saveAiProviderConfigOp,
  saveOfferDraftOp,
  saveStoreOrCategoryOp,
  saveOperatingCostsOp,
  saveWorkspaceSettingsOp,
  testAiConnectionOp,
  uploadAdminMediaOp,
} from "./admin-operations.server";

export const getAffiliateSettings = createServerFn({ method: "GET" }).handler(async () =>
  getAffiliateSettingsOp(),
);

export const saveAffiliateSettings = createServerFn({ method: "POST" })
  .validator(affiliateSettingsSchema)
  .handler(async ({ data }) => saveAffiliateSettingsOp(data));

export const generateAffiliateLink = createServerFn({ method: "POST" })
  .validator(affiliateRequestSchema)
  .handler(async ({ data }) => generateAffiliateLinkOp(data));

export const prepareMercadoAffiliateUpdates = createServerFn({ method: "POST" })
  .validator(mercadoAffiliateUpdateSchema)
  .handler(async ({ data }) => prepareMercadoAffiliateUpdatesOp(data));

export const getAdminContext = createServerFn({ method: "GET" }).handler(async () => {
  return getAdminOperatorContext();
});

export const getAdminLoginState = createServerFn({ method: "GET" }).handler(async () => {
  return getAdminLoginStateOp();
});

export const requestAdminLoginCode = createServerFn({ method: "POST" })
  .validator(z.object({ email: z.string().max(320) }))
  .handler(async ({ data }) => {
    return requestAdminLoginCodeOp(data.email);
  });

export const verifyAdminLoginCode = createServerFn({ method: "POST" })
  .validator(z.object({ email: z.string().max(320), token: z.string().max(32) }))
  .handler(async ({ data }) => {
    return verifyAdminLoginCodeOp(data);
  });

export const signOutAdmin = createServerFn({ method: "POST" }).handler(async () => {
  return signOutAdminOp();
});

export const switchLocalAdminPersona = createServerFn({ method: "POST" })
  .validator(z.object({ persona: z.enum(["owner", "editor", "consumer", "anonymous"]) }))
  .handler(async ({ data }) => {
    setLocalSandboxPersonaCookie(data.persona);
    return getAdminOperatorContext();
  });

export const getAdminWorkspace = createServerFn({ method: "GET" }).handler(async () => {
  return getWorkspaceSnapshotOp();
});

export const captureOpportunities = createServerFn({ method: "POST" })
  .validator(
    z.object({
      rawInput: z.string().trim().min(1, "Informe pelo menos uma URL ou texto.").max(25_000),
      pastedHtml: z.string().max(500_000).optional(),
      browserClip: offerDraftPayloadSchema.partial().optional(),
      useAi: z.boolean().optional(),
      requestId: z.string().max(100).optional(),
    }),
  )
  .handler(async ({ data }) => {
    return captureOpportunitiesOp(data);
  });

export const reprocessCaptureItem = createServerFn({ method: "POST" })
  .validator(
    z.object({
      captureId: z.string().min(1),
      useAi: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    return reprocessCaptureItemOp(data.captureId, { useAi: data.useAi });
  });

export const discardCaptureItem = createServerFn({ method: "POST" })
  .validator(z.object({ captureId: z.string().min(1), reason: z.string().max(240).optional() }))
  .handler(async ({ data }) => {
    return discardCaptureItemOp(data.captureId, data.reason);
  });

export const promoteCaptureToDraft = createServerFn({ method: "POST" })
  .validator(
    z.object({
      captureId: z.string().min(1),
      linkCatalogProductId: z.string().nullable().optional(),
    }),
  )
  .handler(async ({ data }) => {
    return promoteCaptureToDraftOp(data.captureId, {
      linkCatalogProductId: data.linkCatalogProductId,
    });
  });

export const createManualDraft = createServerFn({ method: "POST" })
  .validator(
    z.object({
      requestId: z.string().min(6).max(120).optional(),
      catalogProductId: z.string().nullable().optional(),
      initialPayload: offerDraftPayloadSchema.partial().optional(),
    }),
  )
  .handler(async ({ data }) => {
    return createManualDraftOp(data);
  });

export const openEditDraftForPublishedOffer = createServerFn({ method: "POST" })
  .validator(z.object({ publicOfferId: z.string().min(1) }))
  .handler(async ({ data }) => {
    return openEditDraftForPublishedOfferOp(data.publicOfferId);
  });

export const saveOfferDraft = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().min(1),
      expectedVersion: z.number().int().positive(),
      payload: offerDraftPayloadSchema.partial(),
      saveWithoutAffiliateGeneration: z.boolean().optional(),
      observedEditingMs: z.number().int().min(0).max(14_400_000).optional(),
      resolvedConflictFields: z.array(z.string()).optional(),
      acceptedAiFields: z.array(z.string()).optional(),
      rejectedAiFields: z.array(z.string()).optional(),
      catalogProductId: z.string().nullable().optional(),
    }),
  )
  .handler(async ({ data }) => {
    return saveOfferDraftOp(data);
  });

export const enrichDraftMissingFields = createServerFn({ method: "POST" })
  .validator(z.object({ draftId: z.string().min(1), useAi: z.boolean() }))
  .handler(async ({ data }) => {
    return enrichDraftMissingFieldsOp(data);
  });

export const duplicateOfferDraft = createServerFn({ method: "POST" })
  .validator(z.object({ sourceDraftId: z.string().min(1) }))
  .handler(async ({ data }) => {
    return duplicateOfferDraftOp(data.sourceDraftId);
  });

export const reviewOfferDraft = createServerFn({ method: "POST" })
  .validator(
    z.object({
      draftId: z.string().min(1),
      expectedVersion: z.number().int().positive(),
      sourceUrl: z.string().max(2000),
      permissionReference: z.string().max(400),
      checks: z.object({
        priceChecked: z.boolean(),
        referencePriceChecked: z.boolean(),
        storeAndVariantChecked: z.boolean(),
        availabilityChecked: z.boolean(),
        destinationLinkChecked: z.boolean(),
        imageRightsChecked: z.boolean(),
        validityChecked: z.boolean(),
        couponTermsChecked: z.boolean(),
      }),
      notes: z.string().max(1000).default(""),
      observedReviewMs: z.number().int().min(0).max(14_400_000).optional(),
    }),
  )
  .handler(async ({ data }) => {
    return reviewOfferDraftOp(data);
  });

export const publishOfferDraft = createServerFn({ method: "POST" })
  .validator(
    z.object({
      draftId: z.string().min(1),
      expectedDraftVersion: z.number().int().positive(),
      expectedPublicVersion: z.number().int().positive().nullable(),
      requestId: z.string().min(6).max(120),
    }),
  )
  .handler(async ({ data }) => {
    return publishOfferDraftOp(data);
  });

export const pauseOrArchiveOffers = createServerFn({ method: "POST" })
  .validator(
    z.object({
      offerIds: z.array(z.string().min(1)).min(1).max(50),
      archive: z.boolean(),
      reason: z.string().max(400).default(""),
    }),
  )
  .handler(async ({ data }) => {
    return pauseOrArchiveOffersOp(data);
  });

export const quickUpdateOfferPrice = createServerFn({ method: "POST" })
  .validator(
    z.object({
      publicOfferId: z.string().min(1),
      newPrice: z.number().finite().nonnegative(),
      newOriginalPrice: z.number().finite().nonnegative().nullable().optional(),
      available: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    return quickUpdateOfferPriceOp(data);
  });

export const saveAdminCoupon = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().optional(),
      requestId: z.string().trim().min(8).max(120).optional(),
      expectedVersion: z.number().int().positive().optional(),
      expectedPublicVersion: z.number().int().positive().optional(),
      permissionReference: z.string().max(ADMIN_COUPON_FIELD_LIMITS.permissionReference).optional(),
      storeId: z.string().min(1),
      title: z.string().min(1).max(ADMIN_COUPON_FIELD_LIMITS.title),
      description: z.string().max(ADMIN_COUPON_FIELD_LIMITS.description).default(""),
      code: z.string().max(ADMIN_COUPON_FIELD_LIMITS.code).default(""),
      isAutomaticOffer: z.boolean().default(false),
      discountType: z.enum(["percentage", "fixed", "shipping", "special"]),
      discountValue: z.number().finite().nonnegative().default(0),
      minimumPurchase: z.number().finite().nonnegative().nullable().default(null),
      expiresAt: z.string().max(ADMIN_COUPON_FIELD_LIMITS.expiresAt),
      terms: z.string().max(ADMIN_COUPON_FIELD_LIMITS.terms).default(""),
      destinationUrl: z.string().max(ADMIN_COUPON_FIELD_LIMITS.destinationUrl).default(""),
      sourceUrl: z.string().max(ADMIN_COUPON_FIELD_LIMITS.sourceUrl).default(""),
      status: z.enum(["draft", "published", "paused", "archived"]).optional(),
      markValidatedNow: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    return saveAdminCouponOp(data);
  });

export const saveStoreOrCategory = createServerFn({ method: "POST" })
  .validator(
    z.discriminatedUnion("kind", [
      z.object({
        kind: z.literal("store"),
        store: z.object({
          id: z.string().min(1).max(80),
          slug: z.string().min(1).max(100),
          name: z.string().min(1).max(120),
          domains: z.array(z.string().min(1).max(120)).min(1).max(10),
          logoUrl: z.string().max(500).default("/favicon.png"),
          externalUrl: z.string().max(500),
          active: z.boolean(),
          extractionAllowed: z.boolean(),
          permissionReference: z.string().max(1000).default(""),
          affiliateDomains: z.array(z.string().min(1).max(120)).max(10).default([]),
          defaultAffiliateProgram: z.string().max(120).default(""),
          defaultShippingPreset: z.string().max(200).default(""),
          defaultReviewWindowDays: z.number().int().min(1).max(7).default(7),
        }),
      }),
      z.object({
        kind: z.literal("category"),
        category: z.object({
          id: z.string().min(1).max(80),
          slug: z.string().min(1).max(100),
          label: z.string().min(1).max(100),
          description: z.string().max(400).default(""),
          iconName: z.enum(["smartphone", "home", "sparkles", "shirt", "laptop", "watch"]),
          active: z.boolean(),
        }),
      }),
    ]),
  )
  .handler(async ({ data }) => {
    return saveStoreOrCategoryOp(data);
  });

export const uploadAdminMedia = createServerFn({ method: "POST" })
  .validator(
    z.object({
      draftId: z.string().nullable().optional(),
      base64Data: z.string().min(1).max(8_000_000),
      declaredMimeType: z.string().max(80).optional(),
      altText: z.string().max(240).optional(),
    }),
  )
  .handler(async ({ data }) => {
    return uploadAdminMediaOp(data);
  });

const aiProviderIdSchema = z.enum([
  "ollama",
  "gemini",
  "groq",
  "cerebras",
  "openrouter",
  "mistral",
  "custom",
  "openai",
]);

export const testAiConnection = createServerFn({ method: "POST" })
  .validator(
    z
      .object({
        providerId: aiProviderIdSchema.optional(),
      })
      .optional(),
  )
  .handler(async ({ data }) => {
    return testAiConnectionOp(data?.providerId);
  });

export const saveAiProviderConfig = createServerFn({ method: "POST" })
  .validator(
    z.object({
      providerId: aiProviderIdSchema,
      apiKey: z.string().max(600).optional(),
      baseUrl: z.string().max(600).optional(),
      model: z.string().max(140).optional(),
      pricingMode: z.enum(["free", "paid"]).optional(),
      inputPricePerMillionUsd: z.string().max(32).optional(),
      outputPricePerMillionUsd: z.string().max(32).optional(),
      setAsActive: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    return saveAiProviderConfigOp(data);
  });

export const clearAiProviderConfig = createServerFn({ method: "POST" })
  .validator(
    z.object({
      providerId: aiProviderIdSchema,
    }),
  )
  .handler(async ({ data }) => {
    return clearAiProviderConfigOp(data.providerId);
  });

export const saveAiGlobalSettings = createServerFn({ method: "POST" })
  .validator(
    z.object({
      activeProvider: z.union([aiProviderIdSchema, z.literal("auto")]).optional(),
      enabled: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    return saveAiGlobalSettingsOp(data);
  });

export const saveOperatingCosts = createServerFn({ method: "POST" })
  .validator(
    z.object({
      hourlyRateBrl: z.number().finite().min(0).max(100000).nullable(),
      infrastructureDailyBrl: z.number().finite().min(0).max(1000000).nullable(),
      usdToBrl: z.number().finite().positive().max(1000).nullable(),
    }),
  )
  .handler(async ({ data }) => saveOperatingCostsOp(data));

export const saveWorkspaceSettings = createServerFn({ method: "POST" })
  .validator(adminWorkspaceSettingsSchema)
  .handler(async ({ data }) => saveWorkspaceSettingsOp(data));

export const saveAdminBlogPost = createServerFn({ method: "POST" })
  .validator(adminBlogPostInputSchema)
  .handler(async ({ data }) => saveAdminBlogPostOp(data));

export const setAdminBlogPostStatus = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().min(1).max(80),
      expectedVersion: z.number().int().positive(),
      status: blogStatusSchema,
      reason: z.string().max(400).optional(),
    }),
  )
  .handler(async ({ data }) => setAdminBlogPostStatusOp(data));

export const deleteAdminBlogDraft = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().min(1).max(80),
      expectedVersion: z.number().int().positive(),
    }),
  )
  .handler(async ({ data }) => deleteAdminBlogDraftOp(data));
