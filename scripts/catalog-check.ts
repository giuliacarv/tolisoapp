import { argv, env, exit, stderr, stdout } from "node:process";

import {
  checkPublicCatalogTables,
  resolvePublicCatalogConfig,
} from "@/services/catalog-connection";

function fail(message: string): never {
  stderr.write(message + "\n");
  exit(1);
}

const args = argv.slice(2);
const usage =
  "Uso: bun run catalog:check [--help]\nFaz apenas consultas GET de leitura às quatro tabelas públicas.";

if (args.length === 1 && args[0] === "--help") {
  stdout.write(usage + "\n");
  exit(0);
}

if (args.length > 0) fail("Opção desconhecida.\n" + usage);

const resolution = resolvePublicCatalogConfig({
  url: env.VITE_SUPABASE_URL,
  publishableKey: env.VITE_SUPABASE_PUBLISHABLE_KEY,
  anonKey: env.VITE_SUPABASE_ANON_KEY,
});

if (resolution.kind === "missing") {
  fail(
    "Catálogo não configurado. Defina VITE_SUPABASE_URL e uma chave pública " +
      "VITE_SUPABASE_PUBLISHABLE_KEY ou VITE_SUPABASE_ANON_KEY. Não use service_role.",
  );
}

if (resolution.kind === "incomplete") {
  fail(
    "Configuração incompleta. Defina VITE_SUPABASE_URL e uma chave pública " +
      "VITE_SUPABASE_PUBLISHABLE_KEY ou VITE_SUPABASE_ANON_KEY.",
  );
}

if (resolution.kind === "invalid_url") {
  fail("VITE_SUPABASE_URL precisa ser uma URL HTTPS válida.");
}

const results = await checkPublicCatalogTables(resolution.config);
let failed = false;

for (const result of results) {
  if (result.kind === "readable") {
    stdout.write(
      result.hasVisibleRow
        ? `${result.table}: leitura pública disponível (ao menos uma linha visível).\n`
        : `${result.table}: consulta disponível, nenhuma linha visível (tabela vazia ou RLS).\n`,
    );
    continue;
  }

  failed = true;
  if (result.kind === "http_error") {
    stderr.write(`${result.table}: HTTP ${result.status}.\n`);
  } else if (result.kind === "network_error") {
    stderr.write(`${result.table}: falha de rede ou timeout.\n`);
  } else {
    stderr.write(`${result.table}: resposta inválida do PostgREST.\n`);
  }
}

if (failed) fail("Diagnóstico incompleto; nenhuma escrita foi realizada.");
stdout.write("Conexão REST verificada. O diagnóstico é somente leitura.\n");
