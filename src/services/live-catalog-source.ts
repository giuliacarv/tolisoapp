/**
 * Cliente público mínimo do PostgREST usado pelo catálogo.
 * Não requer SDK adicional nem altera o bun.lock.
 *
 * Nunca usar chave service_role. Somente publishable/anon + RLS.
 * Quando o ambiente não tem configuração pública, retorna null:
 * os serviços permanecem em modo demonstrativo até a integração real.
 */
import { ServiceError } from "./service-utils";
import {
  resolvePublicCatalogConfig,
  type CatalogTable,
  type PublicCatalogConfigResult,
} from "./catalog-connection";

export type { CatalogTable } from "./catalog-connection";

export function hasLiveCatalog(): boolean {
  // Qualquer configuração explícita seleciona o modo público. Uma configuração
  // parcial ou inválida deve gerar erro visível, nunca trocar para dados mockados.
  return getPublicDatabaseConfig().kind !== "missing";
}

function getPublicDatabaseConfig(): PublicCatalogConfigResult {
  return resolvePublicCatalogConfig({
    url: import.meta.env.VITE_SUPABASE_URL as string | undefined,
    publishableKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined,
    anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined,
  });
}

export async function fetchPublicRows<T>(
  table: CatalogTable,
  schema: { parse(input: unknown): T },
  select = "*",
): Promise<T[] | null> {
  if (
    import.meta.env.DEV &&
    import.meta.env.VITE_CATALOG_LOCAL_PREVIEW_ENABLED === true &&
    typeof window !== "undefined" &&
    window.location.hostname === "127.0.0.1"
  ) {
    const previews = import.meta.glob<Partial<Record<CatalogTable, unknown[]>>>(
      "/catalog-preview.local/preview.json",
      { import: "default" },
    );
    const loadPreview = previews["/catalog-preview.local/preview.json"];
    if (loadPreview) {
      const rows = (await loadPreview())[table];
      if (rows) return rows.map((row) => schema.parse(row));
    }
  }

  const resolution = getPublicDatabaseConfig();
  if (resolution.kind === "missing") return null;
  if (resolution.kind === "incomplete") {
    throw new ServiceError(
      "Defina VITE_SUPABASE_URL e uma chave pública para conectar o catálogo.",
      "catalog_config_incomplete",
    );
  }
  if (resolution.kind === "invalid_url") {
    throw new ServiceError(
      "VITE_SUPABASE_URL precisa ser um endereço HTTPS válido.",
      "catalog_config_invalid_url",
    );
  }
  const config = resolution.config;

  const endpoint = new URL(`${config.base}/rest/v1/${table}`);
  endpoint.searchParams.set("select", select);

  let response: Response;
  try {
    response = await fetch(endpoint.toString(), {
      headers: { apikey: config.key, Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
  } catch (cause) {
    throw new ServiceError("Falha ao consultar catálogo público.", "catalog_network", { cause });
  }

  if (!response.ok) {
    throw new ServiceError(`Falha do catálogo: HTTP ${response.status}.`, "catalog_http");
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch (cause) {
    throw new ServiceError("Resposta inválida do catálogo.", "catalog_format", { cause });
  }
  if (!Array.isArray(data))
    throw new ServiceError("Formato do catálogo inválido.", "catalog_format");
  try {
    return data.map((row: unknown) => schema.parse(row));
  } catch (cause) {
    throw new ServiceError("Os dados recebidos do catálogo são inválidos.", "catalog_format", {
      cause,
    });
  }
}
