import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repositoryRoot = fileURLToPath(new URL("../..", import.meta.url));

function runCatalogCheck(
  args: readonly string[],
  environment: Record<string, string | undefined> = process.env,
) {
  return spawnSync("bun", ["run", "catalog:check", "--", ...args], {
    cwd: repositoryRoot,
    encoding: "utf8",
    env: environment,
  });
}

describe("CLI de diagnóstico somente leitura do catálogo", () => {
  it("explica que consulta as tabelas sem gravar no banco", () => {
    const result = runCatalogCheck(["--help"]);

    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("consultas GET de leitura");
  });

  it("encerra com instruções quando as variáveis públicas não estão configuradas", () => {
    const environment = {
      ...process.env,
      VITE_SUPABASE_URL: "",
      VITE_SUPABASE_PUBLISHABLE_KEY: "",
      VITE_SUPABASE_ANON_KEY: "",
    };
    const result = runCatalogCheck([], environment);

    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Catálogo não configurado");
    expect(result.stderr).toContain("Não use service_role");
  });
});
