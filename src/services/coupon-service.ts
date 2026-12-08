import { validatePublicCatalogLinks } from "@/domain/catalog-links";
/** Cupons públicos: somente itens retornados pelo catálogo conectado. */
import { getCouponStatus } from "@/domain/coupons/coupon-rules";
import { DEMO_CREDIT_BALANCE, buildRedemptionPreview } from "@/domain/credits/credit-rules";
import type { Coupon, CouponStatus, RedemptionPreview } from "@/types";

import { liveCouponRowSchema, liveStoreRowSchema, mapLiveCoupon } from "./live-catalog-mappers";
import { fetchPublicRows } from "./live-catalog-source";
import { NotFoundError, ServiceError, ValidationError } from "./service-utils";

export interface CouponQuery {
  status?: CouponStatus;
  storeId?: string;
}
export interface CouponService {
  list(query?: CouponQuery): Promise<Coupon[]>;
  getById(id: string): Promise<Coupon>;
  findBySlug(slug: string): Promise<Coupon | null>;
  listByStore(couponId: string, limit?: number): Promise<Coupon[]>;
  previewRedemption(couponId: string): Promise<RedemptionPreview>;
}

async function loadCoupons(): Promise<Coupon[]> {
  if (import.meta.env.DEV && import.meta.env.VITE_DESIGN_PREVIEW === "true") {
    return (await import("./design-preview")).previewCoupons;
  }
  const rows = await fetchPublicRows("coupons", liveCouponRowSchema);
  if (rows === null) return [];
  if (rows.length === 0) return [];

  const stores = await fetchPublicRows("stores", liveStoreRowSchema);
  if (!stores) throw new ServiceError("Não foi possível carregar lojas dos cupons.");
  const byId = new Map(stores.map((s) => [s.id, s.name]));
  return rows.map((row) => {
    const storeName = byId.get(row.store_id);
    if (!storeName) throw new ServiceError(`Loja ausente do cupom ${row.id}`);
    validatePublicCatalogLinks(row, stores.find((store) => store.id === row.store_id)!);
    return mapLiveCoupon(row, storeName);
  });
}

export const couponService: CouponService = {
  async list({ status, storeId }: CouponQuery = {}) {
    const now = new Date();
    return (await loadCoupons()).filter((coupon) => {
      if (storeId && coupon.storeId !== storeId) return false;
      return !status || getCouponStatus(coupon, now) === status;
    });
  },
  async getById(id) {
    if (!id.trim()) throw new ValidationError("Id de cupom obrigatório.");
    const coupon = (await loadCoupons()).find((c) => c.id === id);
    if (!coupon) throw new NotFoundError("Cupom", id);
    return coupon;
  },
  async findBySlug(slug) {
    if (!slug.trim()) throw new ValidationError("Slug de cupom obrigatório.");
    return (await loadCoupons()).find((c) => c.slug === slug) ?? null;
  },
  async listByStore(couponId, limit = 3) {
    const coupons = await loadCoupons();
    const current = coupons.find((c) => c.id === couponId);
    if (!current) return [];
    return coupons
      .filter((c) => c.id !== couponId && c.storeId === current.storeId)
      .slice(0, Math.max(0, limit));
  },
  async previewRedemption(couponId) {
    const coupon = await couponService.getById(couponId);
    return buildRedemptionPreview({
      kind: "coupon",
      itemId: coupon.id,
      title: coupon.title,
      store: coupon.store,
      creditsRequired: coupon.creditsRequired,
      balance: DEMO_CREDIT_BALANCE,
    });
  },
};
