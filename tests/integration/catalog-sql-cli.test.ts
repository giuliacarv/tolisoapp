import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repositoryRoot = fileURLToPath(new URL("../..", import.meta.url));
const draftManifest = {
  products: [
    {
      id: "prd_cli_fixture",
      slug: "fixture-de-cli",
      name: "Fixture local de CLI",
      description: "",
      image_url: "https://images.example.org/cli-fixture.jpg",
      store_id: "str_amazon",
      category_id: "eletronicos",
      original_price: 100,
      current_price: 90,
      source_url: "https://www.amazon.com.br/dp/B000000001",
      destination_url: "https://www.amazon.com.br/dp/B000000001",
      featured: false,
      available: true,
      expires_at: "2099-01-01T00:00:00.000Z",
      verified_at: null,
      gallery: [],
      highlights: [],
      terms: "",
    },
  ],
  coupons: [],
};

function runCatalogCli(args: readonly string[]) {
  return spawnSync("bun", ["run", "catalog:sql", "--", ...args], {
    cwd: repositoryRoot,
    encoding: "utf8",
  });
}

describe("CLI de SQL editorial do catálogo", () => {
  it("grava SQL de rascunho em UTF-8 para revisão", () => {
    const directory = mkdtempSync(join(tmpdir(), "pescaoferta-catalog-cli-"));
    const manifestPath = join(directory, "manifest.json");
    const outputPath = join(directory, "review.sql");

    try {
      writeFileSync(manifestPath, JSON.stringify(draftManifest), "utf8");
      const result = runCatalogCli([manifestPath, "--output", outputPath]);

      expect(result.error).toBeUndefined();
      expect(result.status).toBe(0);
      const sql = readFileSync(outputPath, "utf8");
      expect(sql).toContain("INSERT INTO public.products");
      expect(sql).toContain("'draft'");
      expect(sql).toContain("COMMIT;");
      expect(result.stdout).toContain("SQL gerado:");
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("recusa manifesto vazio sem criar arquivo SQL", () => {
    const directory = mkdtempSync(join(tmpdir(), "pescaoferta-catalog-cli-"));
    const manifestPath = join(directory, "manifest.json");
    const outputPath = join(directory, "review.sql");

    try {
      writeFileSync(manifestPath, JSON.stringify({ products: [], coupons: [] }), "utf8");
      const result = runCatalogCli([manifestPath, "--output", outputPath]);

      expect(result.error).toBeUndefined();
      expect(result.status).toBe(1);
      expect(existsSync(outputPath)).toBe(false);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("preserva o manifesto quando o caminho de saída coincide com a entrada", () => {
    const directory = mkdtempSync(join(tmpdir(), "pescaoferta-catalog-cli-"));
    const manifestPath = join(directory, "manifest.json");
    const manifestJson = JSON.stringify(draftManifest);

    try {
      writeFileSync(manifestPath, manifestJson, "utf8");
      const result = runCatalogCli([manifestPath, "--output", manifestPath]);

      expect(result.error).toBeUndefined();
      expect(result.status).toBe(1);
      expect(readFileSync(manifestPath, "utf8")).toBe(manifestJson);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("exibe a sintaxe ao pedir ajuda", () => {
    const result = runCatalogCli(["--help"]);

    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("--publish");
    expect(result.stdout).toContain("--output");
  });
});
