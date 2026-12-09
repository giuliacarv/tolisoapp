import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { createWriteStream } from "node:fs";
import { copyFile, cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setTimeout } from "node:timers/promises";

const origin = "https://pescaoferta.com";
const repo = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const remote = execFileSync("git", ["remote", "get-url", "origin"], {
  cwd: repo,
  encoding: "utf8",
}).trim();
assert.match(
  remote,
  /^(?:https:\/\/github\.com\/|git@github\.com:)giuliacarv\/tolisoapp(?:\.git)?$/i,
);
const ref = process.argv[2] ?? "origin/main";
assert.match(ref, /^(?:origin\/main|[a-f0-9]{7,40})$/i);
const git = (...args) => execFileSync("git", args, { cwd: repo, encoding: "utf8" }).trim();
const revision = git("rev-parse", "--verify", `${ref}^{commit}`);
git("merge-base", "--is-ancestor", revision, "origin/main");
const release = `pescaoferta-app-${revision.slice(0, 7)}-${new Date()
  .toISOString()
  .replace(/[^0-9]/g, "")
  .slice(0, 14)}`;
const temp = await mkdtemp(join(tmpdir(), "pescaoferta-cpanel-"));
const source = join(temp, "source");
const packageRoot = join(temp, release);
const output = join(repo, "_privado", "cpanel-releases");

function run(command, args, cwd) {
  execFileSync(command, args, { cwd, stdio: "inherit" });
}

async function smoke(folder) {
  const reservation = createServer().listen(0, "127.0.0.1");
  await once(reservation, "listening");
  const port = reservation.address().port;
  await new Promise((done) => reservation.close(done));
  const server = spawn(process.execPath, ["app.cjs"], {
    cwd: folder,
    windowsHide: true,
    stdio: ["ignore", "ignore", "inherit"],
    env: {
      SystemRoot: process.env.SystemRoot,
      NODE_ENV: "production",
      HOST: "127.0.0.1",
      PORT: String(port),
    },
  });
  const base = `http://127.0.0.1:${port}`;
  try {
    let home;
    for (let attempt = 0; attempt < 40 && !home && server.exitCode === null; attempt++) {
      home = await fetch(base, { signal: AbortSignal.timeout(6000) }).catch(() => undefined);
      if (!home) await setTimeout(150);
    }
    assert.equal(home?.status, 200, "Falha no SSR da home");
    const html = await home.text();
    assert.ok(html.includes(`href="${origin}/"`), "Origem canônica incorreta");
    assert.doesNotMatch(html, /<title>[^<]*pescapromo\.com/i, "Marca com domínio incorreto");
    const css = html.match(/href="(\/assets\/[^"<>]+\.css)"/)?.[1];
    assert.ok(css, "A home não referencia CSS");
    const asset = await fetch(base + css);
    assert.equal(asset.status, 200);
    assert.match(asset.headers.get("content-type"), /^text\/css/);
    await asset.body?.cancel();
    assert.match(
      await (await fetch(`${base}/sitemap.xml`)).text(),
      /https:\/\/pescaoferta\.com\/ofertas/,
    );
    assert.equal((await fetch(`${base}/admin`, { redirect: "manual" })).status, 307);
    for (const path of ["/app.cjs", "/dist/server/server.js", "/.env"]) {
      assert.equal((await fetch(base + path)).status, 404, `Arquivo interno acessível: ${path}`);
    }
  } finally {
    server.kill();
  }
}

try {
  await mkdir(source);
  const archive = join(temp, "source.tar");
  run(
    "git",
    [
      "archive",
      "--format=tar",
      `--output=${archive}`,
      revision,
      "src",
      "public",
      "package.json",
      "bun.lock",
      "bunfig.toml",
      "tsconfig.json",
      "vite.config.ts",
    ],
    repo,
  );
  run("tar", ["-xf", archive, "-C", source], repo);
  run("bun", ["install", "--frozen-lockfile"], source);
  const requireFromSource = createRequire(join(source, "package.json"));
  const load = (name) => import(pathToFileURL(requireFromSource.resolve(name)).href);
  const { createBuilder, loadEnv } = await load("vite");
  const publicEnv = loadEnv("production", repo, "VITE_");
  const endpoint = new URL(publicEnv.VITE_SUPABASE_URL);
  const key = publicEnv.VITE_SUPABASE_PUBLISHABLE_KEY || publicEnv.VITE_SUPABASE_ANON_KEY;
  const role = key?.startsWith("eyJ")
    ? JSON.parse(Buffer.from(key.split(".")[1], "base64url")).role
    : undefined;
  assert.equal(endpoint.origin, "https://rgheplnxfngudbezgykg.supabase.co");
  assert.ok(key?.startsWith("sb_publishable_") || role === "anon", "Use a chave pública Supabase");
  for (const name of Object.keys(process.env))
    if (name.startsWith("VITE_")) delete process.env[name];
  Object.assign(process.env, {
    VITE_SITE_URL: origin,
    VITE_SUPABASE_URL: endpoint.origin,
    VITE_SUPABASE_PUBLISHABLE_KEY: key,
    VITE_WHATSAPP_GROUP_URL: publicEnv.VITE_WHATSAPP_GROUP_URL ?? "",
    VITE_INSTAGRAM_URL: publicEnv.VITE_INSTAGRAM_URL ?? "",
    VITE_NEWSLETTER_ENABLED: publicEnv.VITE_NEWSLETTER_ENABLED ?? "",
  });
  const configPath = join(source, "vite.config.ts");
  const config = await readFile(configPath, "utf8");
  const standalone = config.replace(
    "...(isIsolatedVisualTestServer",
    '...(mode === "cpanel" || isIsolatedVisualTestServer',
  );
  assert.notEqual(standalone, config, "O build mudou. Revise o adaptador antes de publicar.");
  await writeFile(configPath, standalone);
  process.chdir(source);
  const builder = await createBuilder({
    root: source,
    mode: "cpanel",
    ssr: { noExternal: true },
    build: { sourcemap: false },
  });
  await builder.buildApp();
  process.chdir(repo);
  await mkdir(packageRoot);
  await cp(join(source, "dist"), join(packageRoot, "dist"), { recursive: true });
  const { build } = await load("esbuild");
  const launcher = resolve(dirname(fileURLToPath(import.meta.url)), "launcher.mjs");
  await copyFile(launcher, join(source, "launcher.mjs"));
  await build({
    entryPoints: [join(source, "launcher.mjs")],
    outfile: join(packageRoot, "app.cjs"),
    platform: "node",
    target: "node22",
    format: "cjs",
    bundle: true,
    external: ["./dist/server/server.js"],
  });
  await writeFile(
    join(packageRoot, "package.json"),
    JSON.stringify({
      name: "pescaoferta-ssr",
      private: true,
      type: "module",
      scripts: { start: "node app.cjs" },
    }),
  );
  await copyFile(
    join(source, "node_modules", "srvx", "LICENSE"),
    join(packageRoot, "THIRD-PARTY-SRVX-LICENSE.txt"),
  );

  const { ZipArchive } = await load("archiver");
  const zip = new ZipArchive({ zlib: { level: 6 } });
  const temporaryZip = join(temp, `${release}.zip`);
  const stream = createWriteStream(temporaryZip);
  const closed = once(stream, "close");
  zip.on("error", (error) => stream.destroy(error));
  zip.pipe(stream);
  const entries = await readdir(packageRoot, { recursive: true, withFileTypes: true });
  for (const entry of entries.filter((item) => item.isFile())) {
    const path = join(entry.parentPath, entry.name);
    zip.file(path, { name: path.slice(temp.length + 1).replaceAll("\\", "/"), mode: 0o644 });
  }
  await zip.finalize();
  await closed;
  const verificationRoot = join(temp, "verification");
  await mkdir(verificationRoot);
  run("tar", ["-xf", temporaryZip, "-C", verificationRoot], repo);
  await smoke(join(verificationRoot, release));
  await mkdir(output, { recursive: true });
  const target = join(output, `${release}.zip`);
  await copyFile(temporaryZip, target);
  console.log(
    `Revisão ${revision}\nNode ${process.version}\nSHA-256 ${createHash("sha256")
      .update(await readFile(target))
      .digest("hex")}\nZIP ${target}`,
  );
} finally {
  process.chdir(repo);
  const checkedTemp = resolve(temp);
  assert.equal(dirname(checkedTemp), resolve(tmpdir()));
  assert.ok(checkedTemp.slice(dirname(checkedTemp).length + 1).startsWith("pescaoferta-cpanel-"));
  await rm(checkedTemp, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
}
