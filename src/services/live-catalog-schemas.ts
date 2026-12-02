import { CATALOG_STORE_IDS } from "@/domain/catalog-manifest-schema";
import { isDirectRetailerUrl } from "@/domain/catalog-manifest";
import { z } from "zod";

const httpsUrlSchema = z
  .string()
  .url()
  .refine((value) => {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port;
  }, "Informe uma URL HTTPS sem credenciais ou porta personalizada.");
const numericValueSchema = z.union([
  z.number().finite(),
  z
    .string()
    .regex(/^-?\d+(?:\.\d+)?$/u)
    .refine((value) => Number.isFinite(Number(value)), "Valor numérico inválido."),
]);

/** Representações validadas das linhas retornadas pelo PostgREST. */
export const liveStoreRowSchema = z
  .object({
    id: z.enum(CATALOG_STORE_IDS),
    slug: z.string(),
    name: z.string(),
    logo_url: httpsUrlSchema.nullable(),
    logo_alt: z.string(),
    external_url: httpsUrlSchema.nullable(),
    active: z.boolean(),
  })
  .superRefine((store, context) => {
    if (store.external_url && !isDirectRetailerUrl(store.external_url, store.id)) {
      context.addIssue({
        code: "custom",
        path: ["external_url"],
        message: "O link da loja precisa apontar para o domínio oficial.",
      });
    }
  });
export type LiveStoreRow = z.infer<typeof liveStoreRowSchema>;

export const liveCategoryRowSchema = z.object({
  id: z.string(),
  slug: z.string(),
  label: z.string(),
  description: z.string(),
  icon_name: z.string(),
  active: z.boolean(),
});
export type LiveCategoryRow = z.infer<typeof liveCategoryRowSchema>;

export const liveProductRowSchema = z
  .object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    description: z.string(),
    image_url: httpsUrlSchema,
    store_id: z.enum(CATALOG_STORE_IDS),
    category_id: z.string(),
    original_price: numericValueSchema,
    current_price: numericValueSchema,
    source_url: z.string().optional(),
    destination_url: httpsUrlSchema,
    affiliate_url: httpsUrlSchema.nullable(),
    featured: z.boolean(),
    available: z.boolean(),
    expires_at: z.string(),
    published_at: z.string(),
    verified_at: z.string().nullable(),
    updated_at: z.string(),
    gallery: z.array(httpsUrlSchema).nullable(),
    highlights: z.array(z.string()).nullable(),
    terms: z.string(),
  })
  .superRefine((product, context) => {
    if (!product.source_url || !isDirectRetailerUrl(product.source_url, product.store_id)) {
      context.addIssue({
        code: "custom",
        path: ["source_url"],
        message: "A fonte precisa apontar para o domínio oficial da loja.",
      });
    }
    if (!isDirectRetailerUrl(product.destination_url, product.store_id)) {
      context.addIssue({
        code: "custom",
        path: ["destination_url"],
        message: "O destino precisa apontar para o domínio oficial da loja.",
      });
    }
  });
export type LiveProductRow = z.infer<typeof liveProductRowSchema>;

export const liveCouponRowSchema = z
  .object({
    id: z.string(),
    slug: z.string(),
    store_id: z.enum(CATALOG_STORE_IDS),
    title: z.string(),
    description: z.string(),
    discount_type: z.enum(["percentage", "fixed", "shipping", "special"]),
    discount_value: numericValueSchema,
    minimum_purchase: numericValueSchema.nullable(),
    source_url: z.string().optional(),
    expires_at: z.string(),
    validated_at: z.string().nullable(),
    terms: z.string(),
    destination_url: httpsUrlSchema,
  })
  .superRefine((coupon, context) => {
    if (!coupon.source_url || !isDirectRetailerUrl(coupon.source_url, coupon.store_id)) {
      context.addIssue({
        code: "custom",
        path: ["source_url"],
        message: "A fonte precisa apontar para o domínio oficial da loja.",
      });
    }
    if (!isDirectRetailerUrl(coupon.destination_url, coupon.store_id)) {
      context.addIssue({
        code: "custom",
        path: ["destination_url"],
        message: "O destino precisa apontar para o domínio oficial da loja.",
      });
    }

    const discountValue = Number(coupon.discount_value);
    const minimumPurchase =
      coupon.minimum_purchase === null ? null : Number(coupon.minimum_purchase);
    if (
      (coupon.discount_type === "percentage" || coupon.discount_type === "fixed") &&
      discountValue <= 0
    ) {
      context.addIssue({
        code: "custom",
        path: ["discount_value"],
        message: "O desconto deve ser maior que zero.",
      });
    }
    if (coupon.discount_type === "percentage" && discountValue > 100) {
      context.addIssue({
        code: "custom",
        path: ["discount_value"],
        message: "O desconto percentual não pode passar de 100.",
      });
    }
    if (
      (coupon.discount_type === "shipping" || coupon.discount_type === "special") &&
      discountValue !== 0
    ) {
      context.addIssue({
        code: "custom",
        path: ["discount_value"],
        message: "Frete e benefício especial não usam valor numérico.",
      });
    }
    if (minimumPurchase !== null && minimumPurchase < 0) {
      context.addIssue({
        code: "custom",
        path: ["minimum_purchase"],
        message: "O valor mínimo de compra não pode ser negativo.",
      });
    }
  });
export type LiveCouponRow = z.infer<typeof liveCouponRowSchema>;

export const liveProductCategoryRowSchema = z.object({ category_id: z.string() });
export type LiveProductCategoryRow = z.infer<typeof liveProductCategoryRowSchema>;
