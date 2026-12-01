import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { argv, exit, platform, stderr, stdout } from "node:process";

import { validateCatalogManifest } from "@/domain/catalog-manifest";
import { generateCatalogSql } from "@/lib/catalog-sql";

function fail(message: string): never {
  stderr.write(message + "\n");
  exit(1);
}

const args = argv.slice(2);
const usage =
  "Uso: bun run catalog:sql -- <manifest.json> [--publish] [--upsert] [--output arquivo.sql]";
let manifestPath: string | undefined;
let outputPath: string | undefined;
let publish = false;
let upsert = false;

if (args.length === 1 && args[0] === "--help") {
  stdout.write(usage + "\n");
  exit(0);
}

for (let index = 0; index < args.length; index += 1) {
  const argument = args[index];
  if (argument === "--publish") {
    publish = true;
    continue;
  }
  if (argument === "--upsert") {
    upsert = true;
    continue;
  }
  if (argument === "--output") {
    const nextArgument = args[index + 1];
    if (!nextArgument || nextArgument.startsWith("--")) {
      fail("Informe um caminho depois de --output.");
    }
    if (outputPath) fail("Use --output uma única vez.");
    outputPath = nextArgument;
    index += 1;
    continue;
  }
  if (argument.startsWith("--")) fail("Opção desconhecida: " + argument);
  if (manifestPath) fail("Informe somente um manifesto JSON.");
  manifestPath = argument;
}

if (!manifestPath) {
  fail(usage);
}

let input: unknown;
try {
  input = JSON.parse(readFileSync(manifestPath, "utf8"));
} catch (error) {
  // no-excuse-ok: catch
  fail(
    "Não foi possível ler o manifesto: " + (error instanceof Error ? error.message : String(error)),
  );
}

const validation = validateCatalogManifest(input, { publish });
if (validation.kind === "invalid") {
  fail("Manifesto inválido:\n" + validation.errors.map((error) => "- " + error).join("\n"));
}

const manifest = validation.manifest;
if (manifest.products.length + manifest.coupons.length === 0) {
  fail("O manifesto precisa conter ao menos um produto ou cupom conferido.");
}

const sql = generateCatalogSql(manifest, { publish, upsert });
if (!outputPath) {
  stdout.write(sql);
} else {
  const inputRealPath = realpathSync(manifestPath);
  const outputResolvedPath = resolve(outputPath);
  const outputRealPath = existsSync(outputResolvedPath)
    ? realpathSync(outputResolvedPath)
    : outputResolvedPath;
  const samePath =
    platform === "win32"
      ? inputRealPath.toLowerCase() === outputRealPath.toLowerCase()
      : inputRealPath === outputRealPath;

  if (samePath) fail("O arquivo SQL não pode substituir o manifesto de entrada.");

  try {
    writeFileSync(outputResolvedPath, sql, "utf8");
  } catch (error) {
    // no-excuse-ok: catch
    fail(
      "Não foi possível gravar o SQL: " + (error instanceof Error ? error.message : String(error)),
    );
  }
  stdout.write("SQL gerado: " + outputResolvedPath + "\n");
}
