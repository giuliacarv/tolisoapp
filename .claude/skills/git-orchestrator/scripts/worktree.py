#!/usr/bin/env python3
"""Inspect and manage worktrees safely.

Subcommands:
  list                              every worktree, its branch, dirty state, unpushed commits, probable owner tool
  find   --branch NAME              where NAME is checked out (if anywhere)
  plan   --branch NAME [--base REF] what `create` would do, without doing it
  create --branch NAME [--base REF] [--execute]
  remove --path DIR [--execute] [--allow-foreign]

`create` and `remove` are dry-run unless --execute is given.
`remove` never uses --force: it refuses when the worktree has uncommitted or
untracked files, unpushed commits, is locked, is the primary checkout, or was
probably created by another tool (unless --allow-foreign).
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import _gitlib as g  # noqa: E402


def primary_root(cwd: str) -> Path:
    wts = g.worktrees(cwd)
    return Path(wts[0]["path"]) if wts else Path(g.repo_root(cwd) or cwd)


def worktree_root(cwd: str, cfg: dict) -> Path:
    prim = primary_root(cwd)
    pattern = cfg.get("worktreeRoot") or "../{repo}-worktrees"
    rel = pattern.replace("{repo}", prim.name)
    p = Path(rel)
    return (p if p.is_absolute() else (prim / p)).resolve()


def dir_name_for(branch: str) -> str:
    return branch.replace("/", "-")


def enrich(wt: dict, cfg: dict, cwd: str) -> dict:
    path = wt["path"]
    wt["exists"] = Path(path).exists()
    if not wt["exists"] or wt["bare"]:
        return wt
    try:
        st = g.status(path)
        wt["dirty"] = not st["clean"]
        wt["changes"] = {k: len(st[k]) for k in ("staged", "unstaged", "untracked", "conflicted")}
        wt["upstream"] = st["upstream"]
        wt["ahead"], wt["behind"] = st["ahead"], st["behind"]
    except g.GitError as exc:
        wt["error"] = str(exc)
        return wt
    remote = cfg.get("remote") or "origin"
    main = g.detect_main_branch(cwd, cfg)
    if wt.get("upstream"):
        wt["unpushed"] = g.count_range("%s..HEAD" % wt["upstream"], path) or 0
    elif main and g.ref_exists("refs/remotes/%s/%s" % (remote, main), path):
        wt["unpushed"] = g.count_range("refs/remotes/%s/%s..HEAD" % (remote, main), path) or 0
    wt["in_progress"] = g.in_progress_operations(path)
    return wt


def cmd_list(args, cwd, cfg):
    wts = [enrich(w, cfg, cwd) for w in g.worktrees(cwd)]
    g.emit({"worktrees": wts, "central_root": str(worktree_root(cwd, cfg))})


def find_branch(cwd: str, branch: str):
    for w in g.worktrees(cwd):
        if w.get("branch") == branch:
            return w
    return None


def cmd_find(args, cwd, cfg):
    w = find_branch(cwd, args.branch)
    g.emit({"branch": args.branch, "checked_out": bool(w), "worktree": w})


def build_plan(args, cwd, cfg) -> dict:
    remote = cfg.get("remote") or "origin"
    branch = args.branch
    existing = find_branch(cwd, branch)
    if existing:
        return {"action": "reuse", "path": existing["path"], "worktree": existing,
                "message": "A branch já está aberta nesta worktree. Reutilize-a (abra esta pasta no app)."}
    rc, _, _ = g.git(["check-ref-format", "--branch", branch], cwd)
    if rc != 0:
        return {"action": "blocked", "message": "nome de branch inválido"}
    target = worktree_root(cwd, cfg) / dir_name_for(branch)
    local = g.ref_exists("refs/heads/" + branch, cwd)
    remote_ref = "refs/remotes/%s/%s" % (remote, branch)
    on_remote = g.ref_exists(remote_ref, cwd)
    if target.exists() and any(target.iterdir()):
        return {"action": "blocked", "path": str(target),
                "message": "a pasta de destino já existe e não está vazia; não será sobrescrita"}
    if local:
        cmd = ["worktree", "add", str(target), branch]
        how = "branch local existente"
    elif on_remote:
        cmd = ["worktree", "add", "--track", "-b", branch, str(target), "%s/%s" % (remote, branch)]
        how = "branch existente só no GitHub (cria cópia local rastreando a remota)"
    else:
        main = g.detect_main_branch(cwd, cfg)
        base = args.base or ("%s/%s" % (remote, main) if main else None)
        if not base or not g.ref_exists(base, cwd):
            return {"action": "blocked", "message": "base '%s' não encontrada; rode git fetch ou informe --base" % base}
        cmd = ["worktree", "add", "--no-track", "-b", branch, str(target), base]
        how = "branch nova a partir de %s" % base
    return {"action": "create", "path": str(target), "how": how, "git_args": cmd,
            "notes": ["Arquivos ignorados (.env, node_modules) não são copiados. Instale dependências na nova pasta;"
                      " copie .env somente com autorização e nunca para dentro de commits.",
                      "Abra a pasta indicada no app (Claude Code, Codex ou Antigravity) em modo Local."]}


def cmd_plan(args, cwd, cfg):
    g.emit(build_plan(args, cwd, cfg))


def cmd_create(args, cwd, cfg):
    plan = build_plan(args, cwd, cfg)
    if plan["action"] != "create" or not args.execute:
        plan["executed"] = False
        g.emit(plan, 0 if plan["action"] in ("create", "reuse") else 1)
    Path(plan["path"]).parent.mkdir(parents=True, exist_ok=True)
    rc, out, err = g.git(plan["git_args"], cwd)
    plan["executed"] = rc == 0
    plan["git_output"] = (out + err).strip()[-800:]
    if rc == 0:
        plan["head"] = g.head_sha(plan["path"])
        plan["branch_now"] = g.current_branch(plan["path"])
    g.emit(plan, 0 if rc == 0 else 1)


def cmd_remove(args, cwd, cfg):
    target = str(Path(args.path).resolve())
    wt = next((w for w in g.worktrees(cwd) if str(Path(w["path"]).resolve()) == target), None)
    if not wt:
        g.emit({"ok": False, "reason": "não é uma worktree registrada deste repositório"}, 1)
    wt = enrich(wt, cfg, cwd)
    reasons = []
    if wt.get("primary"):
        reasons.append("é o checkout principal")
    if wt.get("locked"):
        reasons.append("worktree bloqueada (locked): %s" % wt["locked"])
    if wt.get("dirty"):
        reasons.append("tem alterações não commitadas ou arquivos não rastreados: %s" % wt.get("changes"))
    if wt.get("unpushed"):
        reasons.append("tem %s commit(s) que não estão no GitHub" % wt["unpushed"])
    if wt.get("in_progress"):
        reasons.append("operação em andamento: %s" % wt["in_progress"])
    if wt.get("detached"):
        reasons.append("está em detached HEAD (commits podem ficar inacessíveis)")
    if wt.get("managed_by") not in ("git-orchestrator", "superpowers-or-manual") and not args.allow_foreign:
        reasons.append("provavelmente criada por outra ferramenta (%s); use a própria ferramenta ou --allow-foreign com autorização" % wt.get("managed_by"))
    if Path(cwd).resolve() == Path(target) or str(Path(cwd).resolve()).startswith(target + "/"):
        reasons.append("o comando está rodando de dentro da própria worktree")
    if reasons:
        g.emit({"ok": False, "refused": True, "reasons": reasons, "worktree": wt}, 1)
    if not args.execute:
        g.emit({"ok": True, "executed": False, "would_run": ["git", "worktree", "remove", target], "worktree": wt})
    rc, out, err = g.git(["worktree", "remove", target], cwd)
    g.emit({"ok": rc == 0, "executed": rc == 0, "output": (out + err).strip()[-500:],
            "note": "A branch foi mantida. Apagar a branch é outra decisão (modo cleanup)."}, 0 if rc == 0 else 1)


def main():
    g.ensure_utf8_stdout()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--repo", default=".", help="pasta do repositório (padrão: atual)")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("list")
    f = sub.add_parser("find")
    f.add_argument("--branch", required=True)
    for name in ("plan", "create"):
        p = sub.add_parser(name)
        p.add_argument("--branch", required=True)
        p.add_argument("--base")
        if name == "create":
            p.add_argument("--execute", action="store_true")
    r = sub.add_parser("remove")
    r.add_argument("--path", dest="path", required=True)
    r.add_argument("--execute", action="store_true")
    r.add_argument("--allow-foreign", action="store_true")
    args = ap.parse_args()
    cwd = str(Path(args.repo).resolve())
    if not g.repo_root(cwd):
        g.emit({"ok": False, "error": "não é um repositório Git"}, 2)
    cfg = g.load_config(cwd)
    {"list": cmd_list, "find": cmd_find, "plan": cmd_plan, "create": cmd_create, "remove": cmd_remove}[args.cmd](args, cwd, cfg)


if __name__ == "__main__":
    main()
