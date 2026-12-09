#!/usr/bin/env python3
"""Detect and run the project's own validation commands.

Subcommands:
  detect                                  list available gates (lint, typecheck, test, build, e2e...)
  run [--only lint build ...] [--timeout-seconds N] [--include-slow]

Sources, in priority order:
  1. .git-orchestrator.json  "qualityGates": {"lint": "bun run lint", ...}
  2. package.json scripts (package manager from the lockfile: bun, pnpm, yarn, npm)
  3. pyproject.toml / pytest / ruff / mypy, Makefile targets, Cargo, Go, composer

`run` records the result under <git-common-dir>/orchestrator/gates/ bound to
the exact commit (and to whether the tree had uncommitted changes), so a later
step can prove which commit was validated. Statuses: passed, failed, timeout,
not_available, skipped. Nothing is reported as passed unless it ran and exited 0.
"""
from __future__ import annotations

import argparse
import json
import re
import shlex
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import _gitlib as g  # noqa: E402

GATE_KEYS = {
    "lint": ["lint", "eslint", "lint:check"],
    "typecheck": ["typecheck", "type-check", "types", "tsc", "check:types", "check-types"],
    "test": ["test", "test:unit", "unit", "vitest", "jest"],
    "build": ["build"],
    "e2e": ["test:e2e", "e2e", "test:visual", "playwright"],
    "format-check": ["format:check", "prettier:check"],
}
SLOW = {"e2e"}


def package_manager(root: Path) -> str:
    if (root / "bun.lock").exists() or (root / "bun.lockb").exists():
        return "bun"
    if (root / "pnpm-lock.yaml").exists():
        return "pnpm"
    if (root / "yarn.lock").exists():
        return "yarn"
    return "npm"


def detect(root: Path, cfg: dict) -> dict:
    gates, origin = {}, {}
    for k, v in (cfg.get("qualityGates") or {}).items():
        gates[k] = v
        origin[k] = ".git-orchestrator.json"
    pkg = root / "package.json"
    if pkg.is_file():
        try:
            scripts = (json.loads(pkg.read_text(encoding="utf-8")).get("scripts") or {})
        except ValueError:
            scripts = {}
        pm = package_manager(root)
        for gate, names in GATE_KEYS.items():
            if gate in gates:
                continue
            for n in names:
                if n in scripts and "--update-snapshots" not in scripts[n] and "--write" not in scripts[n]:
                    gates[gate] = "%s run %s" % (pm, n)
                    origin[gate] = "package.json"
                    break
        runner = {"bun": "bunx", "pnpm": "pnpm exec", "yarn": "yarn", "npm": "npx"}[pm]
        if "test" not in gates:
            if any((root / f).exists() for f in ("vitest.config.ts", "vitest.config.js", "vitest.config.mts")):
                gates["test"], origin["test"] = "%s vitest run" % runner, "vitest.config (inferido)"
            elif any((root / f).exists() for f in ("jest.config.js", "jest.config.ts", "jest.config.cjs")):
                gates["test"], origin["test"] = "%s jest" % runner, "jest.config (inferido)"
        if "typecheck" not in gates and (root / "tsconfig.json").exists():
            gates["typecheck"] = {"bun": "bunx tsc --noEmit", "pnpm": "pnpm exec tsc --noEmit",
                                  "yarn": "yarn tsc --noEmit", "npm": "npx tsc --noEmit"}[pm]
            origin["typecheck"] = "tsconfig.json (inferido)"
    pyproject = root / "pyproject.toml"
    if pyproject.is_file() or (root / "pytest.ini").exists() or (root / "setup.cfg").exists():
        text = pyproject.read_text(encoding="utf-8", errors="ignore") if pyproject.is_file() else ""
        if "test" not in gates and ("pytest" in text or (root / "pytest.ini").exists() or (root / "tests").is_dir()):
            gates["test"], origin["test"] = "python -m pytest -q", "python"
        if "lint" not in gates and "ruff" in text:
            gates["lint"], origin["lint"] = "ruff check .", "pyproject.toml"
        if "typecheck" not in gates and "mypy" in text:
            gates["typecheck"], origin["typecheck"] = "mypy .", "pyproject.toml"
    mk = root / "Makefile"
    if mk.is_file():
        targets = set(re.findall(r"^([A-Za-z0-9_.-]+):", mk.read_text(encoding="utf-8", errors="ignore"), re.M))
        for gate, t in (("test", "test"), ("lint", "lint"), ("build", "build"), ("typecheck", "typecheck")):
            if gate not in gates and t in targets:
                gates[gate], origin[gate] = "make " + t, "Makefile"
    if (root / "Cargo.toml").is_file():
        for gate, cmd in (("build", "cargo build"), ("test", "cargo test"), ("lint", "cargo clippy")):
            gates.setdefault(gate, cmd)
            origin.setdefault(gate, "Cargo.toml")
    if (root / "go.mod").is_file():
        for gate, cmd in (("build", "go build ./..."), ("test", "go test ./..."), ("lint", "go vet ./...")):
            gates.setdefault(gate, cmd)
            origin.setdefault(gate, "go.mod")
    ci = sorted(str(p.relative_to(root)) for p in (root / ".github" / "workflows").glob("*.y*ml")) if (root / ".github" / "workflows").is_dir() else []
    missing = [k for k in ("lint", "typecheck", "test", "build") if k not in gates]
    return {"gates": gates, "origin": origin, "not_available": missing, "ci_workflows": ci,
            "dependencies_installed": (root / "node_modules").is_dir() if pkg.is_file() else None}


def run_gate(cmd: str, root: Path, timeout: int) -> dict:
    argv = shlex.split(cmd, posix=(sys.platform != "win32"))
    if sys.platform == "win32" and argv and argv[0] in ("npm", "npx", "pnpm", "yarn"):
        argv[0] += ".cmd"  # Windows shims
    start = time.time()
    rc, out, err = g.run(argv, cwd=str(root), timeout=timeout, env=None)
    dur = round(time.time() - start, 1)
    tail = (out + "\n" + err).strip().splitlines()[-40:]
    if rc == 124:
        status = "timeout"
    elif rc == 127:
        status = "not_available"
    else:
        status = "passed" if rc == 0 else "failed"
    return {"command": cmd, "status": status, "exit_code": rc, "seconds": dur, "output_tail": tail}


def main():
    g.ensure_utf8_stdout()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--repo", default=".")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("detect")
    r = sub.add_parser("run")
    r.add_argument("--only", nargs="*")
    r.add_argument("--timeout-seconds", type=int, default=900)
    r.add_argument("--include-slow", action="store_true", help="also run e2e/visual gates")
    a = ap.parse_args()
    cwd = str(Path(a.repo).resolve())
    root = g.repo_root(cwd)
    if not root:
        g.emit({"ok": False, "error": "não é um repositório Git"}, 2)
    cfg = g.load_config(cwd)
    info = detect(Path(root), cfg)
    if a.cmd == "detect":
        g.emit(dict(info, ok=True))
    selected = a.only or [k for k in info["gates"] if a.include_slow or k not in SLOW]
    results = {}
    for k in selected:
        if k not in info["gates"]:
            results[k] = {"status": "not_available"}
            continue
        results[k] = run_gate(info["gates"][k], Path(root), a.timeout_seconds)
    for k in info["gates"]:
        if k not in results:
            results[k] = {"status": "skipped", "command": info["gates"][k]}
    st = g.status(cwd)
    sha = st["oid"]
    record = {"commit": sha, "branch": st["head"], "tree_dirty": not st["clean"],
              "ran_at": g.iso_now(cfg.get("timezone") or g.DEFAULT_TIMEZONE), "results": results,
              "summary": {s: sorted(k for k, v in results.items() if v["status"] == s)
                          for s in ("passed", "failed", "timeout", "not_available", "skipped")}}
    record["all_selected_passed"] = all(results[k]["status"] == "passed" for k in selected if k in info["gates"]) and any(
        k in info["gates"] for k in selected)
    if sha:
        out = g.orchestrator_dir(cwd, create=True) / "gates" / ("%s.json" % sha)
        g.write_json_atomic(out, record)
        record["saved_to"] = str(out)
    if record["tree_dirty"]:
        record["warning"] = "a pasta tinha alterações não commitadas: o resultado não prova o commit %s" % (sha or "?")
    g.emit(record, 0 if record["all_selected_passed"] else 1)


if __name__ == "__main__":
    main()
