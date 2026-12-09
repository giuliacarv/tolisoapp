import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { stderr, stdout } from "node:process";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceRoot = path.join(projectRoot, ".agents", "skills");
const claudeRoot = path.join(projectRoot, ".claude");
const mirrorRoot = path.join(claudeRoot, "skills");
const markerPath = path.join(mirrorRoot, ".pescaoferta-skill-sync.json");
const mode = process.argv[2];

function fail(message) {
  stderr.write(message + "\n");
  process.exitCode = 1;
}

function isWithin(parent, candidate) {
  const relative = path.relative(parent, candidate);
  return (
    relative !== "" &&
    relative !== ".." &&
    !relative.startsWith(".." + path.sep) &&
    !path.isAbsolute(relative)
  );
}

function assertDirectory(pathname, label) {
  if (!existsSync(pathname)) return;
  const info = lstatSync(pathname);
  if (info.isSymbolicLink() || !info.isDirectory()) {
    throw new Error(label + " precisa ser uma pasta real, sem symlink: " + pathname);
  }
}

function listSkills() {
  assertDirectory(sourceRoot, "A fonte de skills");
  return readdirSync(sourceRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^[a-z0-9-]+$/.test(entry.name))
    .filter((entry) => {
      const skillPath = path.join(sourceRoot, entry.name);
      assertDirectory(skillPath, "A skill " + entry.name);
      return existsSync(path.join(skillPath, "SKILL.md"));
    })
    .map((entry) => entry.name)
    .sort();
}

function listFiles(directory, relative = "") {
  const files = [];
  for (const entry of readdirSync(path.join(directory, relative), { withFileTypes: true })) {
    const childRelative = path.join(relative, entry.name);
    const childPath = path.join(directory, childRelative);
    if (entry.isSymbolicLink()) {
      throw new Error("Symlink não é permitido na árvore sincronizada: " + childPath);
    }
    if (entry.isDirectory()) files.push(...listFiles(directory, childRelative));
    else if (entry.isFile()) files.push(childRelative);
  }
  return files.sort();
}

function digest(filePath) {
  return createHash("sha256").update(readFileSync(filePath)).digest("hex");
}

function compareTrees(sourcePath, targetPath) {
  const sourceFiles = listFiles(sourcePath);
  const targetFiles = existsSync(targetPath) ? listFiles(targetPath) : [];
  const sourceSet = new Set(sourceFiles);
  const targetSet = new Set(targetFiles);
  const missing = sourceFiles.filter((file) => !targetSet.has(file));
  const extra = targetFiles.filter((file) => !sourceSet.has(file));
  const changed = sourceFiles.filter(
    (file) =>
      targetSet.has(file) &&
      digest(path.join(sourcePath, file)) !== digest(path.join(targetPath, file)),
  );
  return { missing, extra, changed };
}

function readManifest() {
  if (!existsSync(markerPath)) return null;
  if (lstatSync(markerPath).isSymbolicLink()) throw new Error("Manifesto não pode ser symlink.");
  const value = JSON.parse(readFileSync(markerPath, "utf8"));
  if (
    value.generator !== "pescaoferta-agent-skill-sync" ||
    !Array.isArray(value.managedSkills) ||
    value.managedSkills.some((name) => typeof name !== "string" || !/^[a-z0-9-]+$/.test(name))
  ) {
    throw new Error("Manifesto de sincronização inválido: " + markerPath);
  }
  return value;
}

function check(sourceSkills) {
  assertDirectory(claudeRoot, "A pasta .claude");
  assertDirectory(mirrorRoot, "A pasta .claude/skills");
  if (!existsSync(markerPath)) {
    fail("Espelho Claude ainda não foi configurado; execute bun run sync:agent-skills.");
    return;
  }

  const manifest = readManifest();
  const managed = new Set(manifest.managedSkills);
  const source = new Set(sourceSkills);
  const missingFromManifest = sourceSkills.filter((name) => !managed.has(name));
  const staleInManifest = manifest.managedSkills.filter((name) => !source.has(name));
  const drift = [];

  for (const name of sourceSkills) {
    const sourcePath = path.join(sourceRoot, name);
    const targetPath = path.join(mirrorRoot, name);
    assertDirectory(targetPath, "O espelho " + name);
    const difference = compareTrees(sourcePath, targetPath);
    if (difference.missing.length || difference.extra.length || difference.changed.length)
      drift.push(name);
  }

  if (missingFromManifest.length || staleInManifest.length || drift.length) {
    fail(
      "Espelho divergente. Novas skills: [" +
        missingFromManifest.join(", ") +
        "]; skills removidas da fonte: [" +
        staleInManifest.join(", ") +
        "]; conteúdo divergente: [" +
        drift.join(", ") +
        "].",
    );
    return;
  }

  stdout.write(
    "Espelho Claude consistente: " + sourceSkills.length + " skills, conteúdo SHA-256 idêntico.\n",
  );
}

function sync(sourceSkills) {
  assertDirectory(claudeRoot, "A pasta .claude");
  assertDirectory(mirrorRoot, "A pasta .claude/skills");
  if (!existsSync(mirrorRoot)) mkdirSync(mirrorRoot, { recursive: true });

  const manifest = readManifest();
  if (!manifest && readdirSync(mirrorRoot).length > 0) {
    throw new Error(
      "Não vou assumir pastas Claude existentes. Revise .claude/skills antes da primeira sincronização.",
    );
  }

  const previous = new Set(manifest?.managedSkills ?? []);
  const current = new Set(sourceSkills);

  for (const name of previous) {
    if (current.has(name)) continue;
    const targetPath = path.resolve(mirrorRoot, name);
    if (!isWithin(mirrorRoot, targetPath))
      throw new Error("Destino fora do espelho: " + targetPath);
    if (existsSync(targetPath)) {
      assertDirectory(targetPath, "O espelho obsoleto " + name);
      rmSync(targetPath, { recursive: true, force: true });
    }
  }

  for (const name of sourceSkills) {
    const sourcePath = path.join(sourceRoot, name);
    const targetPath = path.resolve(mirrorRoot, name);
    if (!isWithin(mirrorRoot, targetPath))
      throw new Error("Destino fora do espelho: " + targetPath);
    if (existsSync(targetPath) && !previous.has(name)) {
      throw new Error("A skill Claude já existe e não pertence ao sincronizador: " + targetPath);
    }
    if (existsSync(targetPath)) {
      assertDirectory(targetPath, "O espelho " + name);
      rmSync(targetPath, { recursive: true, force: true });
    }
    cpSync(sourcePath, targetPath, { recursive: true, errorOnExist: true });
  }

  writeFileSync(
    markerPath,
    JSON.stringify(
      {
        generator: "pescaoferta-agent-skill-sync",
        source: ".agents/skills",
        managedSkills: sourceSkills,
      },
      null,
      2,
    ) + "\n",
    "utf8",
  );
  stdout.write("Skills espelhadas para Claude Code: " + sourceSkills.length + ".\n");
}

if (mode !== "--check" && mode !== "--sync") {
  fail("Uso: node scripts/sync-agent-skills.mjs --check|--sync");
} else {
  try {
    const sourceSkills = listSkills();
    if (mode === "--check") check(sourceSkills);
    else sync(sourceSkills);
  } catch (error) {
    if (error instanceof Error) fail(error.message);
    else throw error;
  }
}
