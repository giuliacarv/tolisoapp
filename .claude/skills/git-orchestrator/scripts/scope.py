#!/usr/bin/env python3
"""Analyze the scope of pending work (read-only).

Usage:
  python scope.py [--repo DIR] [--base REF] [--no-content-scan]

Looks at: uncommitted changes (staged, unstaged, untracked) and the commits on
HEAD that are not in --base (default: origin/<main>).

Returns:
- `areas`: changed files grouped by module, so mixed tasks become visible
  (e.g. blog files + coupon files in the same folder = probably two tasks).
- `signals`: risky categories touched (migrations, dependencies, CI, auth, env).
- `secrets`: lines that look like credentials, reported as file:line + rule name.
  The matched value is NEVER printed.
- `hunks`: number of change blocks per file, to plan hunk-level separation.

The grouping is a hint for the agent's judgement, not a decision: shared files
(package.json, a design-system component) can legitimately belong to one task.
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import _gitlib as g  # noqa: E402

SIGNALS = {
    "migrations": re.compile(r"(^|/)(migrations?|supabase/migrations|db/migrate|prisma/migrations|alembic)(/|$)|\.sql$", re.I),
    "database-schema": re.compile(r"(schema\.(prisma|sql|ts)|(^|/)db/|database\.types\.ts|models?/)", re.I),
    "dependencies": re.compile(r"(^|/)(package\.json|bun\.lockb?|package-lock\.json|pnpm-lock\.yaml|yarn\.lock|requirements[^/]*\.txt|pyproject\.toml|poetry\.lock|Cargo\.(toml|lock)|go\.(mod|sum)|composer\.(json|lock)|Gemfile(\.lock)?)$", re.I),
    "ci-cd": re.compile(r"(^|/)(\.github/workflows/|\.gitlab-ci|netlify\.toml|vercel\.json|Dockerfile|docker-compose)", re.I),
    "auth-security": re.compile(r"(auth|session|permission|rls|policy|middleware|security)", re.I),
    "environment": re.compile(r"(^|/)\.env|config/.*(prod|production)", re.I),
    "agent-instructions": re.compile(r"(^|/)(AGENTS\.md|CLAUDE\.md|GEMINI\.md|RULES_GITHUB\.md|\.claude/|\.codex/|\.agents?/|\.githooks/)", re.I),
    "api-contracts": re.compile(r"(^|/)(api|routes?|endpoints?|openapi|graphql|types?)(/|\.)", re.I),
    "design-system": re.compile(r"(design-system|tokens?|theme|tailwind\.config|components/ui/)", re.I),
}

SECRET_RULES = [
    ("private-key", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
    ("aws-access-key", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("github-token", re.compile(r"\b(ghp|gho|ghu|ghs|ghr|github_pat)_[A-Za-z0-9_]{20,}\b")),
    ("openai-anthropic-key", re.compile(r"\bsk-(ant-|proj-)?[A-Za-z0-9_-]{20,}\b")),
    ("google-api-key", re.compile(r"\bAIza[0-9A-Za-z_-]{35}\b")),
    ("slack-token", re.compile(r"\bxox[baprs]-[A-Za-z0-9-]{10,}\b")),
    ("stripe-key", re.compile(r"\b(sk|rk)_(live|test)_[A-Za-z0-9]{16,}\b")),
    ("jwt", re.compile(r"\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b")),
    ("supabase-service-role", re.compile(r"SERVICE_ROLE(_KEY)?\s*[:=]\s*['\"]?[A-Za-z0-9._-]{20,}", re.I)),
    ("assigned-secret", re.compile(r"\b(password|passwd|secret|api[_-]?key|access[_-]?token|client[_-]?secret)\b\s*[:=]\s*['\"][^'\"\s]{8,}['\"]", re.I)),
]
PLACEHOLDER = re.compile(r"(xxx|your[_-]|example|changeme|placeholder|<|\$\{|process\.env|import\.meta\.env|os\.environ)", re.I)


def area_of(path: str) -> str:
    parts = path.replace("\\", "/").split("/")
    if len(parts) == 1:
        return "(raiz)"
    containers = {"src", "app", "apps", "packages", "lib", "pages", "components", "features", "modules",
                  "routes", "server", "client", "tests", "test", "docs", "supabase", "db", "scripts"}
    out = [parts[0]]
    i = 1
    while i < len(parts) - 1 and out[-1] in containers and len(out) < 3:
        out.append(parts[i])
        i += 1
    return "/".join(out)


def hunk_counts(diff_text: str) -> dict:
    counts, current = {}, None
    for line in diff_text.splitlines():
        if line.startswith("+++ "):
            p = line[4:]
            current = p[2:] if p.startswith("b/") else None
            if current:
                counts.setdefault(current, 0)
        elif line.startswith("@@") and current:
            counts[current] += 1
    return counts


def scan_added_lines(diff_text: str) -> list:
    hits, current, lineno = [], None, 0
    for line in diff_text.splitlines():
        if line.startswith("+++ "):
            p = line[4:]
            current = p[2:] if p.startswith("b/") else None
            continue
        if line.startswith("@@"):
            m = re.search(r"\+(\d+)", line)
            lineno = int(m.group(1)) - 1 if m else 0
            continue
        if current is None:
            continue
        if line.startswith("+") and not line.startswith("+++"):
            lineno += 1
            text = line[1:]
            for name, rx in SECRET_RULES:
                mm = rx.search(text)
                if mm and not PLACEHOLDER.search(mm.group(0)):
                    hits.append({"file": current, "line": lineno, "rule": name})
                    break
        elif not line.startswith("-"):
            lineno += 1
    return hits


def scan_untracked(root: str, files: list, limit_bytes: int = 512 * 1024) -> list:
    hits = []
    for rel in files:
        p = Path(root) / rel
        try:
            if not p.is_file() or p.stat().st_size > limit_bytes:
                continue
            text = p.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        for i, line in enumerate(text.splitlines(), 1):
            for name, rx in SECRET_RULES:
                mm = rx.search(line)
                if mm and not PLACEHOLDER.search(mm.group(0)):
                    hits.append({"file": rel, "line": i, "rule": name})
                    break
    return hits


def main():
    g.ensure_utf8_stdout()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--repo", default=".")
    ap.add_argument("--base")
    ap.add_argument("--no-content-scan", action="store_true")
    args = ap.parse_args()
    cwd = str(Path(args.repo).resolve())
    root = g.repo_root(cwd)
    if not root:
        g.emit({"ok": False, "error": "não é um repositório Git"}, 2)
    cfg = g.load_config(cwd)
    remote = cfg.get("remote") or "origin"
    main_branch = g.detect_main_branch(cwd, cfg)
    base = args.base or ("%s/%s" % (remote, main_branch) if main_branch else None)
    if base and not g.ref_exists(base, cwd):
        base = None

    st = g.status(cwd)
    committed = []
    committed_diff = ""
    if base and st["oid"]:
        rc, out, _ = g.git(["diff", "--name-only", "%s...HEAD" % base], cwd)
        committed = [x for x in out.splitlines() if x]
        if not args.no_content_scan:
            _, committed_diff, _ = g.git(["diff", "--unified=0", "%s...HEAD" % base], cwd, timeout=300)
    uncommitted_diff = ""
    if st["oid"]:
        _, uncommitted_diff, _ = g.git(["diff", "--unified=0", "HEAD"], cwd, timeout=300)
    files = {}
    for kind, paths in (("committed", committed), ("staged", st["staged"]), ("unstaged", st["unstaged"]),
                        ("untracked", st["untracked"])):
        for pth in paths:
            files.setdefault(pth, set()).add(kind)
    areas = {}
    for pth in sorted(files):
        areas.setdefault(area_of(pth), []).append(pth)
    signals = {}
    for pth in files:
        for name, rx in SIGNALS.items():
            if rx.search(pth):
                signals.setdefault(name, []).append(pth)
    secrets = []
    if not args.no_content_scan:
        secrets = scan_added_lines(uncommitted_diff) + scan_added_lines(committed_diff) + scan_untracked(root, st["untracked"])
    sensitive_names = sorted(p for p in files if g.is_sensitive_path(p))
    hunks = hunk_counts(uncommitted_diff)
    product_areas = [a for a in areas if a not in ("(raiz)",) and not a.startswith(("docs", "tests", "test"))]
    g.emit({
        "ok": True, "base": base, "head": st["oid"], "branch": st["head"],
        "files": {p: sorted(k) for p, k in sorted(files.items())},
        "file_count": len(files), "areas": areas, "area_count": len(areas),
        "possibly_mixed_tasks": len(product_areas) >= 3,
        "signals": signals, "hunks_uncommitted": hunks,
        "sensitive_paths": sensitive_names, "secrets": secrets,
        "secret_values_printed": False,
        "notes": ["Agrupamento é pista, não decisão. Leia os diffs antes de separar tarefas.",
                  "Nunca inclua em commit arquivo listado em sensitive_paths ou secrets sem revisão humana."],
    })


if __name__ == "__main__":
    main()
