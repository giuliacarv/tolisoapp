// Publica um ZIP gerado por package.mjs em pescaoferta.com pela API do cPanel, sem navegador.
//
// Uso (na raiz do checkout):
//   node <pasta-da-skill>/scripts/deploy.mjs --check          confere token, pastas e site; não muda nada
//   node <pasta-da-skill>/scripts/deploy.mjs <caminho-do-zip>  envia, extrai, troca a versão, reinicia e verifica
//
// Configuração em _privado/cpanel.env (pasta ignorada pelo Git):
//   CPANEL_HOST=pro119.dnspro.com.br:2083
//   CPANEL_USER=pescaoferta
//   CPANEL_TOKEN=<token criado em Segurança → Gerenciar tokens de API>
//   CPANEL_APP_ROOT=<pasta raiz do app no Setup Node.js App, relativa à home>
//   CPANEL_RELEASES=pescaoferta-releases   (opcional)
//
// O token nunca é impresso. A versão anterior fica como backup na pasta de releases;
// se a verificação falhar, o script restaura essa versão e reinicia o app.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";

const origin = "https://pescaoferta.com";
const repo = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();

async function loadConfig() {
  const file = join(repo, "_privado", "cpanel.env");
  let text;
  try {
    text = await readFile(file, "utf8");
  } catch {
    throw new Error(`Configuração ausente: crie ${file} (veja o cabeçalho deste script).`);
  }
  const env = {};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (match) env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
  for (const key of ["CPANEL_HOST", "CPANEL_USER", "CPANEL_TOKEN", "CPANEL_APP_ROOT"]) {
    assert.ok(env[key], `Falta ${key} em _privado/cpanel.env`);
  }
  const appRoot = env.CPANEL_APP_ROOT.replace(/^\/+|\/+$/g, "").replace(new RegExp(`^home\\d*/${env.CPANEL_USER}/`), "");
  assert.ok(appRoot && !appRoot.includes("..") && appRoot !== "public_html", "CPANEL_APP_ROOT inválido");
  return {
    host: env.CPANEL_HOST.replace(/^https?:\/\//, "").replace(/\/$/, ""),
    user: env.CPANEL_USER,
    token: env.CPANEL_TOKEN,
    appRoot,
    releases: (env.CPANEL_RELEASES || "pescaoferta-releases").replace(/^\/+|\/+$/g, ""),
  };
}

const config = await loadConfig();
const auth = { Authorization: `cpanel ${config.user}:${config.token}` };

async function call(url, init = {}) {
  const response = await fetch(url, { ...init, headers: { ...auth, ...(init.headers ?? {}) } });
  const body = await response.text();
  if (!response.ok) throw new Error(`cPanel respondeu HTTP ${response.status} em ${new URL(url).pathname}`);
  try {
    return JSON.parse(body);
  } catch {
    throw new Error(`Resposta inesperada do cPanel em ${new URL(url).pathname} (token ou usuário incorretos?)`);
  }
}

/** UAPI: /execute/Modulo/funcao */
async function uapi(module, fn, params = {}, init) {
  const url = new URL(`https://${config.host}/execute/${module}/${fn}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const result = await call(url, init);
  if (result.status !== 1) throw new Error(`${module}::${fn}: ${(result.errors ?? []).join("; ") || "falhou"}`);
  return result.data;
}

/** API 2 (para extrair, renomear e criar pasta, que a UAPI não cobre). */
async function api2(module, fn, params) {
  const url = new URL(`https://${config.host}/json-api/cpanel`);
  url.searchParams.set("cpanel_jsonapi_user", config.user);
  url.searchParams.set("cpanel_jsonapi_apiversion", "2");
  url.searchParams.set("cpanel_jsonapi_module", module);
  url.searchParams.set("cpanel_jsonapi_func", fn);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const result = await call(url);
  const data = result.cpanelresult;
  const failed = !data || data.error || (data.data ?? []).some((item) => item.result === 0 || item.result === "0");
  if (failed) {
    const reason = data?.error ?? (data?.data ?? []).map((item) => item.reason).filter(Boolean).join("; ");
    throw new Error(`${module}::${fn}: ${reason || "falhou"}`);
  }
  return data.data;
}

async function list(dir) {
  try {
    return (await uapi("Fileman", "list_files", { dir, include_mime: 0 })).map((item) => item.file);
  } catch {
    return null;
  }
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function restart(appRootAbs) {
  try {
    await api2("Fileman", "mkdir", { path: appRootAbs, name: "tmp" });
  } catch {
    // a pasta tmp já existe
  }
  await uapi("Fileman", "save_file_content", {
    dir: `${appRootAbs}/tmp`,
    file: "restart.txt",
    content: new Date().toISOString(),
  });
}

/** Confere o domínio. Com `assets`, exige que a home use os arquivos desta versão. */
async function verify(assets) {
  const problems = [];
  const get = (path, redirect = "follow") =>
    fetch(origin + path, { redirect, headers: { "cache-control": "no-cache" } });
  let html = "";
  for (let attempt = 1; attempt <= 12; attempt++) {
    const home = await get("/").catch(() => null);
    html = home?.ok ? await home.text() : "";
    const referenced = [...html.matchAll(/\/assets\/([\w.-]+\.(?:js|css))/g)].map((m) => m[1]);
    if (html && (!assets || referenced.some((name) => assets.has(name)))) break;
    html = "";
    await sleep(5000);
  }
  if (!html) problems.push(assets ? "home não serve os arquivos da nova versão" : "home não respondeu 200");
  const asset = html.match(/\/assets\/[\w.-]+\.js/)?.[0];
  for (const [path, expect] of [
    ["/ofertas", 200],
    ["/sitemap.xml", 200],
    ...(asset ? [[asset, 200]] : []),
  ]) {
    const response = await get(path).catch(() => null);
    if (response?.status !== expect) problems.push(`${path} → ${response?.status ?? "sem resposta"}`);
  }
  const admin = await get("/admin", "manual").catch(() => null);
  const location = admin?.headers.get("location") ?? "";
  if (!(admin && admin.status >= 300 && admin.status < 400 && location.includes("/admin/login"))) {
    problems.push(`/admin não redireciona para o login (${admin?.status ?? "sem resposta"})`);
  }
  for (const path of ["/app.cjs", "/dist/server/server.js", "/.env", "/package.json"]) {
    const response = await get(path).catch(() => null);
    const text = response?.ok ? await response.text() : "";
    if (response?.ok && !/<html/i.test(text)) problems.push(`${path} está exposto`);
  }
  const http = await fetch(origin.replace("https:", "http:") + "/", { redirect: "manual" }).catch(() => null);
  if (!(http && http.status >= 300 && http.status < 400 && (http.headers.get("location") ?? "").startsWith("https://"))) {
    problems.push("HTTP não redireciona para HTTPS");
  }
  return problems;
}

const user = await uapi("Variables", "get_user_information", { name: "home" }).catch(() => null);
const home = user?.home ?? `/home/${config.user}`;
const appRootAbs = `${home}/${config.appRoot}`;
const releasesAbs = `${home}/${config.releases}`;
const KNOWN = new Set(["app.cjs", "package.json", "dist", "tmp", "node_modules", "package-lock.json", ".htaccess", "stderr.log", "public", "THIRD-PARTY-SRVX-LICENSE.txt"]);

const active = await list(appRootAbs);
assert.ok(active, `Pasta ativa ${config.appRoot} não encontrada no cPanel`);
const unknown = active.filter((name) => !KNOWN.has(name));

if (process.argv[2] === "--check") {
  const releases = await list(releasesAbs);
  console.log(`Token OK · home ${home}`);
  console.log(`Raiz ativa ${config.appRoot}: ${active.join(", ") || "(vazia)"}`);
  if (unknown.length) console.log(`Atenção, itens fora do pacote na raiz ativa: ${unknown.join(", ")}`);
  console.log(`Releases ${config.releases}: ${releases ? `${releases.length} itens` : "não existe"}`);
  const problems = await verify();
  console.log(problems.length ? `Site: ${problems.join("; ")}` : "Site no ar: verificações OK");
  process.exit(0);
}

const zipPath = process.argv[2];
assert.ok(zipPath?.endsWith(".zip"), "Informe o ZIP gerado por package.mjs, ou --check");
const release = basename(zipPath, ".zip");
assert.match(release, /^pescaoferta-app-[a-f0-9]{7}-\d{14}$/);
if (unknown.length && !process.argv.includes("--force")) {
  throw new Error(
    `A raiz ativa tem itens que o pacote não traz (${unknown.join(", ")}); eles sumiriam na troca. ` +
      "Confira no cPanel e rode de novo com --force se puderem ficar só no backup.",
  );
}

// Lista os assets da nova versão para provar depois que o app reiniciou com ela.
const assets = new Set(
  execFileSync("tar", ["-tf", zipPath], { encoding: "utf8" })
    .split(/\r?\n/)
    .filter((entry) => entry.includes("/dist/client/assets/"))
    .map((entry) => entry.split("/").pop())
    .filter(Boolean),
);
assert.ok(assets.size, "ZIP sem dist/client/assets");

console.log(`1/5 Enviando ${release}.zip`);
if (!(await list(releasesAbs))) await api2("Fileman", "mkdir", { path: home, name: config.releases });
const form = new FormData();
form.set("dir", releasesAbs);
form.set("overwrite", "1");
form.set("file-1", new Blob([await readFile(zipPath)]), `${release}.zip`);
const upload = await call(`https://${config.host}/execute/Fileman/upload_files`, { method: "POST", body: form });
assert.equal(upload.status, 1, `Upload falhou: ${(upload.errors ?? []).join("; ")}`);

console.log("2/5 Extraindo na pasta de releases");
await api2("Fileman", "fileop", {
  op: "extract",
  sourcefiles: `${releasesAbs}/${release}.zip`,
  destfiles: releasesAbs,
});
const extracted = await list(`${releasesAbs}/${release}`);
for (const required of ["app.cjs", "package.json", "dist"]) {
  assert.ok(extracted?.includes(required), `Extração incompleta: falta ${required}`);
}
const dist = await list(`${releasesAbs}/${release}/dist`);
assert.ok(dist?.includes("server") && dist.includes("client"), "Extração incompleta: dist/server ou dist/client");

const backup = `${config.appRoot.split("/").pop()}-backup-${release.slice(-14)}`;
console.log(`3/5 Trocando a versão ativa (anterior vira ${config.releases}/${backup})`);
await api2("Fileman", "fileop", { op: "rename", sourcefiles: appRootAbs, destfiles: `${releasesAbs}/${backup}` });
try {
  await api2("Fileman", "fileop", { op: "rename", sourcefiles: `${releasesAbs}/${release}`, destfiles: appRootAbs });
} catch (error) {
  await api2("Fileman", "fileop", { op: "rename", sourcefiles: `${releasesAbs}/${backup}`, destfiles: appRootAbs });
  throw error;
}

console.log("4/5 Reiniciando o app");
await restart(appRootAbs);

console.log("5/5 Verificando pescaoferta.com");
const problems = await verify(assets);
if (problems.length) {
  console.error(`Falhou: ${problems.join("; ")}. Restaurando a versão anterior.`);
  await api2("Fileman", "fileop", { op: "rename", sourcefiles: appRootAbs, destfiles: `${releasesAbs}/${release}-falhou` });
  await api2("Fileman", "fileop", { op: "rename", sourcefiles: `${releasesAbs}/${backup}`, destfiles: appRootAbs });
  await restart(appRootAbs);
  const after = await verify();
  console.error(after.length ? `Após restaurar: ${after.join("; ")}` : "Versão anterior restaurada e no ar.");
  process.exit(1);
}
console.log(`Publicado: ${release} · backup ${config.releases}/${backup} · verificações OK`);
