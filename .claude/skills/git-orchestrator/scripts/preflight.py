#!/usr/bin/env python3
"""Read-only diagnosis of the repository and its parallel-work state.

Usage:
  python preflight.py [--repo DIR] [--fetch] [--no-worktree-status]

Never modifies files, the index or refs. `--fetch` only updates remote-tracking
refs (git fetch --prune), which is safe; it is opt-in because it needs network.

Output: one JSON object. The key fields for the agent are `conditions`
(machine-readable codes, see references/state-machine.md), `blocking` (codes
that must be handled before any write operation) and `policy` (repository rules
that may restrict what the skill is allowed to do).
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import _gitlib as g  # noqa: E402

POLICY_FILES = ["RULES_GITHUB.md", "AGENTS.md", "CLAUDE.md", "GEMINI.md", "CONTRIBUTING.md",
                ".github/pull_request_template.md"]
RESTRICTIVE_PATTERNS = [
    r"somente\s+`?main`?\s+e\s+`?aprovar`?\s+s[aã]o\s+permitidas",
    r"proibido\s+criar\s+(qualquer\s+)?outra[s]?\s+branch",
    r"only\s+`?main`?\s+and\s+`?\w+`?\s+(branches\s+)?are\s+allowed",
    r"trabalhe\s+exclusivamente\s+na\s+`?aprovar`?",
    r"n[aã]o\s+criar\s+branches\s+para\s+trabalho\s+paralelo",
]


def detect_policy(root: str, cwd: str) -> dict:
    found, evidence = [], []
    restrictive = False
    rules_version = None
    for rel in POLICY_FILES:
        f = Path(root) / rel
        if not f.is_file():
            continue
        found.append(rel)
        try:
            text = f.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        m = re.search(r"rules-version:\s*([0-9.]+)", text)
        if m and rel == "RULES_GITHUB.md":
            rules_version = m.group(1)
        for pat in RESTRICTIVE_PATTERNS:
            mm = re.search(pat, text, re.IGNORECASE)
            if mm:
                restrictive = True
                evidence.append("%s: \"%s\"" % (rel, mm.group(0)[:90]))
    hooks_path = g.git_line(["config", "--get", "core.hooksPath"], cwd)
    hooks = {}
    hook_dir = Path(root) / (hooks_path or ".githooks")
    for name in ("pre-commit", "pre-push"):
        hf = hook_dir / name
        if hf.is_file():
            txt = hf.read_text(encoding="utf-8", errors="replace")
            hooks[name] = {"path": str(hf.relative_to(root)) if str(hf).startswith(root) else str(hf),
                           "active": bool(hooks_path),
                           "mentions_aprovar_only": bool(re.search(r"!=\s*\"?(refs/heads/)?aprovar", txt))}
            if hooks[name]["mentions_aprovar_only"]:
                restrictive = True
                evidence.append("%s bloqueia tudo que não for aprovar (%s)" % (name, "ativo" if hooks_path else "inativo neste clone"))
    rulesets = []
    rs_dir = Path(root) / ".github" / "rulesets"
    if rs_dir.is_dir():
        for rf in sorted(rs_dir.glob("*.json")):
            data = g.read_json(rf, {}) or {}
            rules = [r.get("type") for r in data.get("rules", []) if isinstance(r, dict)]
            cond = (data.get("conditions") or {}).get("ref_name") or {}
            entry = {"file": str(rf.relative_to(root)), "name": data.get("name"), "rules": rules,
                     "include": cond.get("include"), "exclude": cond.get("exclude")}
            rulesets.append(entry)
            if "creation" in rules and "~ALL" in (cond.get("include") or []):
                excl = cond.get("exclude") or []
                if not any("*" in e for e in excl):
                    restrictive = True
                    evidence.append("ruleset %s bloqueia criação de branches fora de %s" % (rf.name, excl))
    return {"files": found, "rules_version": rules_version, "hooks_path": hooks_path, "hooks": hooks,
            "rulesets_in_repo": rulesets, "restrictive_branch_policy": restrictive, "evidence": evidence,
            "note": "Rulesets versionados no repositório são intenção; o que vale é o que está ativo no GitHub."}


def worktree_status(path: str) -> dict:
    rc, out, err = g.git(["status", "--porcelain=v2", "-z", "--untracked-files=normal"], cwd=path)
    if rc != 0:
        return {"error": err.strip()[:200]}
    entries = [e for e in out.split("\0") if e and not e.startswith("#")]
    return {"changes": len(entries), "dirty": bool(entries)}


def main() -> None:
    g.ensure_utf8_stdout()
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--repo", default=".", help="pasta do repositório (padrão: atual)")
    ap.add_argument("--fetch", action="store_true", help="git fetch --prune before inspecting (network)")
    ap.add_argument("--no-worktree-status", action="store_true")
    args = ap.parse_args()
    cwd = str(Path(args.repo).resolve())

    root = g.repo_root(cwd)
    if not root:
        g.emit({"ok": False, "conditions": ["NOT_A_REPO"], "blocking": ["NOT_A_REPO"], "cwd": cwd,
                "hint": "Esta pasta não é um repositório Git."}, 1)

    cfg = g.load_config(cwd)
    remote = cfg.get("remote") or "origin"
    result = {"ok": True, "cwd": cwd, "repo_root": root, "warnings": []}
    if cfg.get("_config_error"):
        result["warnings"].append("config inválida: " + cfg["_config_error"])

    fetch = {"attempted": False}
    if args.fetch:
        rc, _, err = g.git(["fetch", "--prune", remote], cwd=cwd, timeout=180)
        fetch = {"attempted": True, "ok": rc == 0, "error": err.strip()[-300:] if rc else None}
    result["fetch"] = fetch

    gd, cd = g.git_dir(cwd), g.common_dir(cwd)
    superproject = g.git_line(["rev-parse", "--show-superproject-working-tree"], cwd)
    result.update({"git_dir": gd, "common_dir": cd, "is_submodule": bool(superproject),
                   "is_linked_worktree": bool(gd and cd and gd != cd and not superproject)})

    rems = g.remotes(cwd)
    result["remotes"] = rems
    origin = next((r for r in rems if r["name"] == remote), None)
    result["github"] = g.parse_github(origin["url"]) if origin else None

    st = g.status(cwd)
    main_branch = g.detect_main_branch(cwd, cfg)
    branch = st["head"]
    result["branch"] = {"name": branch, "detached": branch is None and st["oid"] is not None,
                        "unborn": st["oid"] is None, "oid": st["oid"], "upstream": st["upstream"],
                        "ahead": st["ahead"], "behind": st["behind"]}
    m = g.TASK_BRANCH_RE.match(branch or "")
    result["branch"]["follows_convention"] = bool(m)
    if m:
        result["branch"]["objective"], result["branch"]["task"], result["branch"]["date"] = m.group("objective"), m.group("task"), m.group("date")
    result["main_branch"] = main_branch
    result["approval_branch"] = g.APPROVAL_BRANCH
    result["approval"] = {
        "local": g.ref_exists("refs/heads/" + g.APPROVAL_BRANCH, cwd),
        "remote": g.ref_exists("refs/remotes/%s/%s" % (remote, g.APPROVAL_BRANCH), cwd),
    }
    sensitive = [p for p in st["staged"] + st["unstaged"] + st["untracked"] if g.is_sensitive_path(p)]
    result["working_tree"] = {
        "clean": st["clean"], "staged": st["staged"], "unstaged": st["unstaged"],
        "untracked": st["untracked"], "conflicted": st["conflicted"], "renamed": st["renamed"],
        "counts": {k: len(st[k]) for k in ("staged", "unstaged", "untracked", "conflicted")},
        "sensitive_paths": sensitive,
    }
    result["stashes"] = st["stash"]
    result["in_progress"] = g.in_progress_operations(cwd)

    # Commits that exist only locally on the current branch.
    unpushed = []
    remote_main = "refs/remotes/%s/%s" % (remote, main_branch) if main_branch else None
    if st["oid"]:
        if st["upstream"]:
            unpushed = g.log_range("%s..HEAD" % st["upstream"], cwd)
        elif remote_main and g.ref_exists(remote_main, cwd):
            unpushed = g.log_range("%s..HEAD" % remote_main, cwd)
    result["unpushed_commits"] = unpushed

    main_info = {}
    if main_branch:
        lm = "refs/heads/" + main_branch
        if g.ref_exists(lm, cwd) and remote_main and g.ref_exists(remote_main, cwd):
            main_info["local_ahead_of_remote"] = g.count_range("%s..%s" % (remote_main, lm), cwd)
            main_info["local_behind_remote"] = g.count_range("%s..%s" % (lm, remote_main), cwd)
        main_info["remote_exists"] = bool(remote_main and g.ref_exists(remote_main, cwd))
    result["main"] = main_info

    wts = []
    try:
        wts = g.worktrees(cwd)
    except g.GitError as exc:
        result["warnings"].append(str(exc))
    here = str(Path(root).resolve())
    for wt in wts:
        wt["is_current"] = str(Path(wt["path"]).resolve()) == here if Path(wt["path"]).exists() else False
        if not args.no_worktree_status and not wt["bare"] and Path(wt["path"]).exists() and not wt["is_current"]:
            wt["status"] = worktree_status(wt["path"])
    result["worktrees"] = wts

    br = g.list_branches(cwd, remote)
    task_like = sorted({b["name"] for b in br["local"] + br["remote"] if g.TASK_BRANCH_RE.match(b["name"])})
    tool_like = sorted({b["name"] for b in br["local"] + br["remote"]
                        if re.match(r"^(claude|codex|cursor|copilot|agy|antigravity|claude-local)[/-]", b["name"])})
    result["branches"] = {"local_count": len(br["local"]), "remote_count": len(br["remote"]),
                          "task_branches": task_like, "tool_generated": tool_like,
                          "local": [b["name"] for b in br["local"]], "remote": [b["name"] for b in br["remote"]]}
    result["policy"] = detect_policy(root, cwd)

    lock = g.read_json(g.orchestrator_dir(cwd) / "locks" / (g.APPROVAL_BRANCH + ".lock"))
    result["approval_lock"] = lock

    # ---- Conditions -------------------------------------------------------
    c = []
    if result["branch"]["unborn"]:
        c.append("NO_COMMITS")
    if result["branch"]["detached"]:
        c.append("DETACHED_HEAD")
    if branch and branch == main_branch:
        c.append("ON_MAIN")
    elif branch == g.APPROVAL_BRANCH:
        c.append("ON_APPROVAL_BRANCH")
    elif branch and m:
        c.append("ON_TASK_BRANCH")
    elif branch:
        c.append("ON_NONCONFORMING_BRANCH")
    if st["staged"]:
        c.append("STAGED_CHANGES")
    if st["unstaged"]:
        c.append("UNSTAGED_CHANGES")
    if st["untracked"]:
        c.append("UNTRACKED_FILES")
    if st["conflicted"]:
        c.append("CONFLICTS")
    if result["in_progress"]:
        c.append("OPERATION_IN_PROGRESS")
    if unpushed:
        c.append("UNPUSHED_COMMITS")
    if st["oid"] and branch and not st["upstream"]:
        c.append("NO_UPSTREAM")
    if st["behind"]:
        c.append("BEHIND_UPSTREAM")
    if st["ahead"] and st["behind"]:
        c.append("DIVERGED_FROM_UPSTREAM")
    if main_info.get("local_ahead_of_remote"):
        c.append("LOCAL_MAIN_AHEAD_OF_REMOTE")
    if result["is_linked_worktree"]:
        c.append("LINKED_WORKTREE")
    if sensitive:
        c.append("SENSITIVE_FILES_CHANGED")
    if st["stash"]:
        c.append("STASHES_PRESENT")
    if not rems:
        c.append("NO_REMOTE")
    elif not result["github"]:
        c.append("REMOTE_NOT_GITHUB")
    if not main_branch:
        c.append("MAIN_BRANCH_UNKNOWN")
    if any(w.get("status", {}).get("dirty") for w in wts):
        c.append("OTHER_WORKTREES_DIRTY")
    if result["policy"]["restrictive_branch_policy"]:
        c.append("RESTRICTIVE_BRANCH_POLICY")
    if lock:
        c.append("APPROVAL_LOCKED")
    if fetch.get("attempted") and not fetch.get("ok"):
        c.append("REMOTE_UNREACHABLE")
    result["conditions"] = c

    blocking = [x for x in c if x in ("OPERATION_IN_PROGRESS", "CONFLICTS", "NO_COMMITS", "MAIN_BRANCH_UNKNOWN")]
    result["blocking"] = blocking
    hints = []
    if "OPERATION_IN_PROGRESS" in c:
        hints.append("Há %s em andamento: termine ou analise antes de qualquer outra operação (references/troubleshooting.md)." % ", ".join(result["in_progress"]))
    if "ON_MAIN" in c and (st["staged"] or st["unstaged"] or st["untracked"] or unpushed):
        hints.append("Trabalho na branch principal: regularize com o modo recover (references/legacy-recovery.md).")
    if "DETACHED_HEAD" in c:
        hints.append("Detached HEAD: preserve os commits criando uma branch antes de qualquer troca (references/legacy-recovery.md, cenário E).")
    if "RESTRICTIVE_BRANCH_POLICY" in c:
        hints.append("O repositório tem regra própria que restringe branches. Siga-a e proponha a migração (references/repo-policy.md); não a viole.")
    if "SENSITIVE_FILES_CHANGED" in c:
        hints.append("Arquivos possivelmente sensíveis alterados: nunca inclua em commit sem revisão (references/security.md).")
    if "OTHER_WORKTREES_DIRTY" in c:
        hints.append("Outras worktrees têm alterações não salvas: podem pertencer a sessões ativas; não mexa nelas.")
    result["hints"] = hints
    g.emit(result, 0)


if __name__ == "__main__":
    main()
