import { CATALOG_STORE_HOSTS, catalogManifestSchema } from "@/domain/catalog-manifest-schema";
import type { CatalogManifest, CatalogStoreId } from "@/domain/catalog-manifest-schema";
export type { CatalogManifest } from "@/domain/catalog-manifest-schema";

const MAX_VERIFICATION_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export interface CatalogManifestValidationOptions {
  readonly publish?: boolean;
  readonly now?: Date;
}

export type CatalogManifestValidation =
  | { readonly kind: "valid"; readonly manifest: CatalogManifest }
  | { readonly kind: "invalid"; readonly errors: readonly string[] };

interface VerificationWindow {
  readonly expiresAt: string;
  readonly verifiedAt: string | null;
}

interface DateWindowContext {
  readonly path: string;
  readonly now: Date;
  readonly publish: boolean;
}

function pathLabel(path: readonly (string | number)[]): string {
  return path.length ? path.map(String).join(".") : "manifest";
}

export function isDirectRetailerUrl(urlValue: string, storeId: CatalogStoreId): boolean {
  let url: URL;
  try {
    url = new URL(urlValue);
  } catch {
    return false;
  }
  const allowedHost = CATALOG_STORE_HOSTS[storeId];
  const hostMatches =
    url.hostname.toLowerCase() === allowedHost ||
    url.hostname.toLowerCase().endsWith("." + allowedHost);
  const hasCanonicalStorePath =
    !url.search && !url.hash && !urlValue.includes("?") && !urlValue.includes("#");
  return (
    url.protocol === "https:" &&
    !url.username &&
    !url.password &&
    !url.port &&
    hostMatches &&
    hasCanonicalStorePath
  );
}

function dateWindowErrors(
  window: VerificationWindow,
  { path, now, publish }: DateWindowContext,
): readonly string[] {
  const errors: string[] = [];
  const expiry = Date.parse(window.expiresAt);

  if (expiry <= now.getTime()) errors.push(path + ".expires_at precisa estar no futuro.");

  if (!window.verifiedAt) {
    if (publish) errors.push(path + " precisa de uma data de verificação para publicação.");
    return errors;
  }

  const verifiedAt = Date.parse(window.verifiedAt);
  if (verifiedAt > now.getTime()) errors.push(path + " tem uma verificação no futuro.");
  if (expiry <= verifiedAt) errors.push(path + ".expires_at precisa ser posterior à verificação.");
  if (publish && now.getTime() - verifiedAt > MAX_VERIFICATION_AGE_MS) {
    errors.push(path + " precisa ser verificado novamente; o catálogo aceita até 7 dias.");
  }

  return errors;
}

export function validateCatalogManifest(
  input: unknown,
  { publish = false, now = new Date() }: CatalogManifestValidationOptions = {},
): CatalogManifestValidation {
  const parsed = catalogManifestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      kind: "invalid",
      errors: parsed.error.issues.map((issue) => pathLabel(issue.path) + ": " + issue.message),
    };
  }

  const manifest = parsed.data;
  const errors: string[] = [];
  const context = { now, publish };

  manifest.products.forEach((product, index) => {
    const path = "products." + index;
    if (publish && !product.available) {
      errors.push(path + " não pode ser publicado como indisponível.");
    }
    if (!isDirectRetailerUrl(product.source_url, product.store_id)) {
      errors.push(path + ".source_url precisa ser URL direta da loja, sem parâmetros.");
    }
    if (!isDirectRetailerUrl(product.destination_url, product.store_id)) {
      errors.push(path + ".destination_url precisa ser URL direta da loja, sem parâmetros.");
    }
    errors.push(
      ...dateWindowErrors(
        { expiresAt: product.expires_at, verifiedAt: product.verified_at },
        { ...context, path },
      ),
    );
  });

  manifest.coupons.forEach((coupon, index) => {
    const path = "coupons." + index;
    if (!isDirectRetailerUrl(coupon.source_url, coupon.store_id)) {
      errors.push(path + ".source_url precisa ser URL direta da loja, sem parâmetros.");
    }
    if (!isDirectRetailerUrl(coupon.destination_url, coupon.store_id)) {
      errors.push(path + ".destination_url precisa ser URL direta da loja, sem parâmetros.");
    }
    errors.push(
      ...dateWindowErrors(
        { expiresAt: coupon.expires_at, verifiedAt: coupon.validated_at },
        { ...context, path },
      ),
    );
  });

  return errors.length ? { kind: "invalid", errors } : { kind: "valid", manifest };
}
