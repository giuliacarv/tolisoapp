export const CATALOG_TABLES = ["stores", "categories", "products", "coupons"] as const;

export type CatalogTable = (typeof CATALOG_TABLES)[number];

export interface PublicCatalogConfig {
  base: string;
  key: string;
}

export interface PublicCatalogEnvironment {
  url?: string;
  publishableKey?: string;
  anonKey?: string;
}

export type PublicCatalogConfigResult =
  | { kind: "configured"; config: PublicCatalogConfig }
  | { kind: "missing" }
  | { kind: "incomplete" }
  | { kind: "invalid_url" };

export type CatalogTableCheck =
  | { table: CatalogTable; kind: "readable"; hasVisibleRow: boolean }
  | { table: CatalogTable; kind: "http_error"; status: number }
  | { table: CatalogTable; kind: "network_error" }
  | { table: CatalogTable; kind: "invalid_response" };

export function resolvePublicCatalogConfig(
  environment: PublicCatalogEnvironment,
): PublicCatalogConfigResult {
  const { url, publishableKey, anonKey } = environment;
  const normalizedUrl = url?.trim();
  const key = publishableKey?.trim() || anonKey?.trim();

  if (!normalizedUrl && !key) return { kind: "missing" };
  if (!normalizedUrl || !key) return { kind: "incomplete" };

  try {
    const parsed = new URL(normalizedUrl);
    if (parsed.protocol !== "https:") return { kind: "invalid_url" };
    return { kind: "configured", config: { base: parsed.origin, key } };
  } catch {
    return { kind: "invalid_url" };
  }
}

async function checkTable(
  table: CatalogTable,
  config: PublicCatalogConfig,
  fetcher: typeof fetch,
): Promise<CatalogTableCheck> {
  const endpoint = new URL(`${config.base}/rest/v1/${table}`);
  endpoint.searchParams.set("select", "id");
  endpoint.searchParams.set("limit", "1");

  let response: Response;
  try {
    response = await fetcher(endpoint.toString(), {
      headers: { apikey: config.key, Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return { table, kind: "network_error" };
  }

  if (!response.ok) return { table, kind: "http_error", status: response.status };

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    return { table, kind: "invalid_response" };
  }

  if (!Array.isArray(data)) return { table, kind: "invalid_response" };
  return { table, kind: "readable", hasVisibleRow: data.length > 0 };
}

export async function checkPublicCatalogTables(
  config: PublicCatalogConfig,
  fetcher: typeof fetch = fetch,
): Promise<CatalogTableCheck[]> {
  return Promise.all(CATALOG_TABLES.map((table) => checkTable(table, config, fetcher)));
}
