import { describe, expect, it } from "vitest";

import {
  CATALOG_TABLES,
  checkPublicCatalogTables,
  resolvePublicCatalogConfig,
} from "@/services/catalog-connection";

describe("configuração pública do catálogo", () => {
  it("prefere a chave publishable e normaliza a URL para a origem HTTPS", () => {
    const result = resolvePublicCatalogConfig({
      url: "https://database.example.test/path",
      publishableKey: "public-key",
      anonKey: "legacy-key",
    });

    expect(result).toEqual({
      kind: "configured",
      config: { base: "https://database.example.test", key: "public-key" },
    });
  });

  it("aceita a chave anon legada quando não há chave publishable", () => {
    const result = resolvePublicCatalogConfig({
      url: "https://database.example.test",
      anonKey: "legacy-key",
    });

    expect(result.kind).toBe("configured");
    if (result.kind === "configured") expect(result.config.key).toBe("legacy-key");
  });

  it("usa a chave anon legada quando a variável publishable está vazia", () => {
    const result = resolvePublicCatalogConfig({
      url: "https://database.example.test",
      publishableKey: " ",
      anonKey: "legacy-key",
    });

    expect(result.kind).toBe("configured");
    if (result.kind === "configured") expect(result.config.key).toBe("legacy-key");
  });

  it("diferencia variáveis ausentes de uma URL inválida ou insegura", () => {
    expect(resolvePublicCatalogConfig({ url: "https://database.example.test" })).toEqual({
      kind: "incomplete",
    });
    expect(
      resolvePublicCatalogConfig({ url: "http://database.example.test", publishableKey: "key" }),
    ).toEqual({ kind: "invalid_url" });
    expect(resolvePublicCatalogConfig({ url: "not-a-url", publishableKey: "key" })).toEqual({
      kind: "invalid_url",
    });
  });
});

describe("diagnóstico REST somente leitura", () => {
  const config = { base: "https://database.example.test", key: "public-key-for-tests" };

  it("consulta as quatro tabelas usando apenas GET e identifica linhas públicas visíveis", async () => {
    const requests: Array<{ url: string; init?: RequestInit }> = [];
    const fetcher: typeof fetch = async (input, init) => {
      requests.push({ url: String(input), init });
      const table = new URL(String(input)).pathname.split("/").at(-1);
      return new Response(
        JSON.stringify(table === "products" || table === "coupons" ? [] : [{ id: "row" }]),
        {
          status: 200,
        },
      );
    };

    const results = await checkPublicCatalogTables(config, fetcher);

    expect(results).toEqual([
      { table: "stores", kind: "readable", hasVisibleRow: true },
      { table: "categories", kind: "readable", hasVisibleRow: true },
      { table: "products", kind: "readable", hasVisibleRow: false },
      { table: "coupons", kind: "readable", hasVisibleRow: false },
    ]);
    expect(requests).toHaveLength(CATALOG_TABLES.length);

    for (const request of requests) {
      const url = new URL(request.url);
      expect(url.pathname).toMatch(/^\/rest\/v1\/(stores|categories|products|coupons)$/);
      expect(url.searchParams.get("select")).toBe("id");
      expect(url.searchParams.get("limit")).toBe("1");
      expect(request.init?.method).toBeUndefined();
      expect(new Headers(request.init?.headers).get("apikey")).toBe(config.key);
    }
  });

  it("classifica respostas HTTP, rede e formato sem expor corpos de erro", async () => {
    const fetcher: typeof fetch = async (input) => {
      const table = new URL(String(input)).pathname.split("/").at(-1);
      if (table === "stores") return new Response("secret backend detail", { status: 401 });
      if (table === "categories") throw new Error("secret network detail");
      if (table === "products") return new Response("not-json", { status: 200 });
      return new Response("{}", { status: 200 });
    };

    const results = await checkPublicCatalogTables(config, fetcher);

    expect(results).toEqual([
      { table: "stores", kind: "http_error", status: 401 },
      { table: "categories", kind: "network_error" },
      { table: "products", kind: "invalid_response" },
      { table: "coupons", kind: "invalid_response" },
    ]);
    expect(JSON.stringify(results)).not.toContain("secret");
  });
});
