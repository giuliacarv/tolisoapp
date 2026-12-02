import { z } from "zod";

const MAX_NUMERIC_VALUE = 9_999_999_999.99;

export const CATALOG_STORE_IDS = ["str_amazon", "str_mercado_livre"] as const;
export type CatalogStoreId = (typeof CATALOG_STORE_IDS)[number];

export const CATALOG_STORE_HOSTS = {
  str_amazon: "amazon.com.br",
  str_mercado_livre: "mercadolivre.com.br",
} satisfies Record<CatalogStoreId, string>;

const CATEGORY_IDS = [
  "eletronicos",
  "casa",
  "beleza",
  "moda",
  "informatica",
  "acessorios",
] as const;

const idSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-zA-Z0-9_-]+$/);
const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

function hasForbiddenControlCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 8 || (code >= 11 && code <= 12) || (code >= 14 && code <= 31)) {
      return true;
    }
    if (code >= 127 && code <= 159) return true;
  }
  return false;
}

const textSchema = (max: number) =>
  z
    .string()
    .max(max)
    .refine((value) => !hasForbiddenControlCharacter(value), "Remova caracteres de controle.");
const requiredTextSchema = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((value) => !hasForbiddenControlCharacter(value), "Remova caracteres de controle.");
const httpsUrlSchema = z
  .string()
  .url()
  .refine((value) => {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      value.startsWith("https://") &&
      !url.username &&
      !url.password &&
      !url.port &&
      !hasForbiddenControlCharacter(value) &&
      !/\s/u.test(value)
    );
  }, "Informe uma URL HTTPS sem credenciais ou espaços.");
const timestampSchema = z.string().datetime({ offset: true });
const hasCentsPrecision = (value: number) =>
  Math.abs(value * 100 - Math.round(value * 100)) < 0.0000001;
const moneySchema = z
  .number()
  .finite()
  .nonnegative()
  .max(MAX_NUMERIC_VALUE)
  .refine(hasCentsPrecision, "Use no máximo duas casas decimais.");
const positiveMoneySchema = z
  .number()
  .finite()
  .positive()
  .max(MAX_NUMERIC_VALUE)
  .refine(hasCentsPrecision, "Use no máximo duas casas decimais.");

const productSchema = z
  .object({
    id: idSchema,
    slug: slugSchema,
    name: requiredTextSchema(240),
    description: textSchema(1000).default(""),
    image_url: httpsUrlSchema,
    store_id: z.enum(CATALOG_STORE_IDS),
    category_id: z.enum(CATEGORY_IDS),
    original_price: positiveMoneySchema,
    current_price: positiveMoneySchema,
    source_url: httpsUrlSchema,
    destination_url: httpsUrlSchema,
    featured: z.boolean().default(false),
    available: z.boolean(),
    expires_at: timestampSchema,
    verified_at: timestampSchema.nullable().default(null),
    gallery: z.array(httpsUrlSchema).max(8).readonly().default([]),
    highlights: z.array(requiredTextSchema(200)).max(8).readonly().default([]),
    terms: textSchema(4000).default(""),
  })
  .strict()
  .superRefine((product, context) => {
    if (product.original_price < product.current_price) {
      context.addIssue({
        code: "custom",
        path: ["original_price"],
        message: "O preço original não pode ser menor que o atual.",
      });
    }
  })
  .readonly();

const couponSchema = z
  .object({
    id: idSchema,
    slug: slugSchema,
    store_id: z.enum(CATALOG_STORE_IDS),
    title: requiredTextSchema(240),
    description: textSchema(1000).default(""),
    discount_type: z.enum(["percentage", "fixed", "shipping", "special"]),
    discount_value: moneySchema.default(0),
    minimum_purchase: moneySchema.nullable().default(null),
    expires_at: timestampSchema,
    validated_at: timestampSchema.nullable().default(null),
    terms: textSchema(4000).default(""),
    source_url: httpsUrlSchema,
    destination_url: httpsUrlSchema,
  })
  .strict()
  .superRefine((coupon, context) => {
    if (
      (coupon.discount_type === "percentage" || coupon.discount_type === "fixed") &&
      coupon.discount_value <= 0
    ) {
      context.addIssue({
        code: "custom",
        path: ["discount_value"],
        message: "Informe um desconto maior que zero.",
      });
    }
    if (coupon.discount_type === "percentage" && coupon.discount_value > 100) {
      context.addIssue({
        code: "custom",
        path: ["discount_value"],
        message: "O percentual do cupom não pode passar de 100.",
      });
    }
    if (
      (coupon.discount_type === "shipping" || coupon.discount_type === "special") &&
      coupon.discount_value !== 0
    ) {
      context.addIssue({
        code: "custom",
        path: ["discount_value"],
        message: "Frete e benefício especial usam valor zero nesta tabela.",
      });
    }
  })
  .readonly();

export const catalogManifestSchema = z
  .object({
    products: z.array(productSchema).readonly().default([]),
    coupons: z.array(couponSchema).readonly().default([]),
  })
  .strict()
  .superRefine((manifest, context) => {
    for (const [kind, rows] of [
      ["products", manifest.products],
      ["coupons", manifest.coupons],
    ] as const) {
      const ids = new Set<string>();
      const slugs = new Set<string>();
      rows.forEach((row, index) => {
        if (ids.has(row.id)) {
          context.addIssue({
            code: "custom",
            path: [kind, index, "id"],
            message: "Id duplicado em " + kind + ": " + row.id + ".",
          });
        }
        if (slugs.has(row.slug)) {
          context.addIssue({
            code: "custom",
            path: [kind, index, "slug"],
            message: "Slug duplicado em " + kind + ": " + row.slug + ".",
          });
        }
        ids.add(row.id);
        slugs.add(row.slug);
      });
    }
  })
  .readonly();

export type CatalogManifest = z.infer<typeof catalogManifestSchema>;
