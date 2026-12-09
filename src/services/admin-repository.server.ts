import { createClient } from "@supabase/supabase-js";
import { accountClient, accountConfiguration } from "./account.server";
import { requireAdminOperator } from "./admin-auth.server";
import { createEmptyOfferDraftPayload } from "@/domain/admin/offer-validation";
import type { LocalOperationsState } from "./admin-store.server";
import type { AdminCategoryRecord } from "@/domain/admin/types";
import { isBlogCategoryId } from "@/domain/blog";

/** Privileged credentials never cross the server-function boundary. RPCs are service-role-only. */
export function adminDatabaseClient() {
  const config = accountConfiguration();
  const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (config.kind !== "configured" || !secret) {
    throw new Error(
      "Backend administrativo não configurado: configure a chave privada SUPABASE_SECRET_KEY no servidor e aplique db/admin-workspace.sql. Nenhuma gravação local foi feita.",
    );
  }
  return createClient(config.config.base, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function loadRemoteOperationsState(initial: LocalOperationsState) {
  await requireAdminOperator();
  // The authenticated server client carries the HttpOnly Supabase session. The RPC derives
  // its actor from auth.uid(), so a caller cannot pass another operator's user id.
  const client = accountClient();
  const { data, error } = await client.rpc("admin_load_workspace");
  if (error)
    throw new Error(
      "Não foi possível carregar o catálogo editorial. Verifique a migração administrativa e as permissões; os dados foram preservados.",
      { cause: error },
    );
  if (data.state)
    return { revision: Number(data.revision), state: data.state as LocalOperationsState };

  // Bootstrap only from the current database. Sandbox defaults never become remote catalog records.
  const results = await Promise.all(
    ["stores", "categories", "products", "coupons"].map((table) => client.from(table).select("*")),
  );
  if (results.some((result) => result.error))
    throw new Error("Não foi possível carregar as referências do catálogo.");
  const [stores, categories, products, coupons] = results.map((result) => result.data ?? []);
  const state: LocalOperationsState = {
    ...initial,
    stores: [],
    categories: [],
    publishedOffers: [],
    coupons: [],
    blogPosts: [],
  };
  state.stores = stores.map((s) => ({
    id: s.id,
    slug: s.slug,
    name: s.name,
    domains: s.allowed_domains?.length
      ? s.allowed_domains
      : s.external_url
        ? [new URL(s.external_url).hostname]
        : [],
    affiliateDomains: s.affiliate_domains ?? [],
    logoUrl: s.logo_url ?? "",
    externalUrl: s.external_url ?? "",
    active: s.active,
    extractionAllowed: false,
    defaultAffiliateProgram: "",
    defaultShippingPreset: "",
    defaultReviewWindowDays: 7,
    permissionReference: "",
  }));
  state.categories = categories.map((c) => ({
    id: c.id,
    slug: c.slug,
    label: c.label,
    description: c.description,
    iconName: c.icon_name as AdminCategoryRecord["iconName"],
    active: c.active,
  }));
  state.publishedOffers = products.map((p) => ({
    id: p.id,
    slug: p.slug,
    catalogProductId: p.catalog_product_id ?? null,
    draftId: null,
    publicVersion: p.public_version ?? 1,
    status: p.archived_at ? "archived" : p.status === "published" ? "published" : "paused",
    archivedAt: p.archived_at ?? null,
    publishedAt: p.published_at ?? p.created_at,
    verifiedAt: p.verified_at ?? "",
    expiresAt: p.expires_at,
    updatedAt: p.updated_at,
    payload: createEmptyOfferDraftPayload({
      name: p.name,
      slug: p.slug,
      description: p.description,
      imageUrl: p.image_url,
      storeId: p.store_id,
      categoryId: p.category_id,
      originalPrice: p.original_price == null ? null : Number(p.original_price),
      currentPrice: Number(p.current_price),
      sourceUrl: p.source_url,
      destinationUrl: p.destination_url,
      affiliateUrl: p.affiliate_url ?? "",
      featured: p.featured,
      available: p.available,
      expiresAt: p.expires_at,
      gallery: p.gallery ?? [],
      highlights: p.highlights ?? [],
      terms: p.terms ?? "",
      productType: p.product_type ?? "physical",
      priceMode: p.price_mode ?? "paid",
      freeOfferKind: p.free_offer_kind ?? null,
    }),
  }));
  state.coupons = coupons.map((c) => ({
    id: c.id,
    slug: c.slug,
    storeId: c.store_id,
    title: c.title,
    description: c.description,
    code: c.code ?? "",
    isAutomaticOffer: !c.code,
    discountType: c.discount_type,
    discountValue: Number(c.discount_value),
    minimumPurchase: c.minimum_purchase == null ? null : Number(c.minimum_purchase),
    expiresAt: c.expires_at,
    validatedAt: c.validated_at,
    terms: c.terms,
    destinationUrl: c.destination_url,
    sourceUrl: c.source_url,
    status: c.status,
    publicVersion: c.public_version ?? 1,
    createdAt: c.created_at,
    updatedAt: c.updated_at,
  }));
  const blogResult = await client.from("blog_posts").select("*");
  if (!blogResult.error && Array.isArray(blogResult.data)) {
    state.blogPosts = blogResult.data.map((b) => ({
      id: b.id,
      slug: b.slug,
      title: b.title,
      excerpt: b.excerpt ?? "",
      contentMarkdown: b.content_markdown ?? "",
      category: isBlogCategoryId(b.category) ? b.category : "comprar-melhor",
      tags: Array.isArray(b.tags) ? b.tags : [],
      coverImageUrl: b.cover_image_url ?? "",
      coverImageAlt: b.cover_image_alt ?? "",
      authorName: b.author_name ?? "",
      seoTitle: b.seo_title ?? "",
      seoDescription: b.seo_description ?? "",
      featured: Boolean(b.featured),
      status: b.status === "published" || b.status === "archived" ? b.status : "draft",
      version: Number(b.public_version ?? 1),
      readingTimeMinutes: Number(b.reading_time_minutes ?? 1),
      publishedAt: b.published_at ?? null,
      archivedAt: b.archived_at ?? null,
      createdAt: b.created_at,
      updatedAt: b.updated_at,
      createdBy: "bootstrap",
      updatedBy: "bootstrap",
    }));
  }
  return { revision: 0, state };
}

export async function commitRemoteOperationsState(revision: number, state: LocalOperationsState) {
  await requireAdminOperator();
  const { error } = await accountClient().rpc("admin_commit_workspace", {
    p_expected_revision: revision,
    p_state: state,
  });
  if (error?.message?.includes("WORKSPACE_CONFLICT")) return false;
  if (error)
    throw new Error(
      "Não foi possível salvar a operação no banco. Nenhuma alteração parcial foi publicada.",
      { cause: error },
    );
  return true;
}
