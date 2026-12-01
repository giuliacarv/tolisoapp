import type { CatalogManifest } from "@/domain/catalog-manifest";

export interface CatalogSqlOptions {
  readonly publish?: boolean;
  readonly upsert?: boolean;
  readonly now?: Date;
}

interface InsertStatement {
  readonly table: "products" | "coupons";
  readonly columns: readonly string[];
  readonly values: readonly string[];
  readonly upsert: boolean;
}

function sqlText(value: string): string {
  const escaped = value
    .replaceAll("\\", "\\\\")
    .replaceAll("'", "\\'")
    .replaceAll("\r", "\\r")
    .replaceAll("\n", "\\n")
    .replaceAll("\t", "\\t");
  return "E'" + escaped + "'";
}

function sqlNumber(value: number): string {
  return value.toFixed(2);
}

function sqlTimestamp(value: string | null): string {
  return value ? sqlText(value) + "::timestamptz" : "NULL";
}

function sqlTextArray(values: readonly string[]): string {
  return "ARRAY[" + values.map(sqlText).join(", ") + "]::text[]";
}

function renderInsert({ table, columns, values, upsert }: InsertStatement): string {
  const conflictClause = upsert
    ? "\nON CONFLICT (id) DO UPDATE SET\n" +
      columns
        .filter((column) => column !== "id")
        .map((column) => "  " + column + " = EXCLUDED." + column)
        .join(",\n") +
      ",\n  updated_at = now()"
    : "";

  return (
    "INSERT INTO public." +
    table +
    " (" +
    columns.join(", ") +
    ")\nVALUES (" +
    values.join(", ") +
    ")" +
    conflictClause +
    ";"
  );
}

export function generateCatalogSql(
  manifest: CatalogManifest,
  { publish = false, upsert = false, now = new Date() }: CatalogSqlOptions = {},
): string {
  const status = sqlText(publish ? "published" : "draft");
  const publishedAt = publish ? sqlTimestamp(now.toISOString()) : "NULL";
  const statements: string[] = [];

  for (const product of manifest.products) {
    const columns = [
      "id",
      "slug",
      "name",
      "description",
      "image_url",
      "store_id",
      "category_id",
      "original_price",
      "current_price",
      "destination_url",
      "source_url",
      "affiliate_url",
      "featured",
      "available",
      "status",
      "published_at",
      "verified_at",
      "expires_at",
      "gallery",
      "highlights",
      "terms",
    ];
    const values = [
      sqlText(product.id),
      sqlText(product.slug),
      sqlText(product.name),
      sqlText(product.description),
      sqlText(product.image_url),
      sqlText(product.store_id),
      sqlText(product.category_id),
      sqlNumber(product.original_price),
      sqlNumber(product.current_price),
      sqlText(product.destination_url),
      sqlText(product.source_url),
      "NULL",
      String(product.featured),
      String(product.available),
      status,
      publishedAt,
      sqlTimestamp(product.verified_at),
      sqlTimestamp(product.expires_at),
      sqlTextArray(product.gallery),
      sqlTextArray(product.highlights),
      sqlText(product.terms),
    ];
    statements.push(renderInsert({ table: "products", columns, values, upsert }));
  }

  for (const coupon of manifest.coupons) {
    const columns = [
      "id",
      "slug",
      "store_id",
      "title",
      "description",
      "discount_type",
      "discount_value",
      "minimum_purchase",
      "expires_at",
      "validated_at",
      "terms",
      "destination_url",
      "source_url",
      "status",
      "published_at",
    ];
    const values = [
      sqlText(coupon.id),
      sqlText(coupon.slug),
      sqlText(coupon.store_id),
      sqlText(coupon.title),
      sqlText(coupon.description),
      sqlText(coupon.discount_type),
      sqlNumber(coupon.discount_value),
      coupon.minimum_purchase == null ? "NULL" : sqlNumber(coupon.minimum_purchase),
      sqlTimestamp(coupon.expires_at),
      sqlTimestamp(coupon.validated_at),
      sqlText(coupon.terms),
      sqlText(coupon.destination_url),
      sqlText(coupon.source_url),
      status,
      publishedAt,
    ];
    statements.push(renderInsert({ table: "coupons", columns, values, upsert }));
  }

  const mode = publish ? "published" : "draft";
  const duplicateBehavior = upsert
    ? "Existing rows with the same id will be updated."
    : "Existing ids cause the transaction to fail; nothing is overwritten.";
  return [
    "-- Offline SQL generated from a catalog manifest.",
    "-- Mode: " + mode + ". " + duplicateBehavior,
    "-- Review every source and destination URL before running this transaction.",
    "-- Affiliate URLs are omitted; full coupon codes are not part of this catalog.",
    "BEGIN;",
    ...statements,
    "COMMIT;",
    "",
  ].join("\n");
}
