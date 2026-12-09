#!/usr/bin/env python3
"""Non-destructive safety nets.

Subcommands:
  create [--label TEXT] [--execute]      snapshot of the whole working tree (tracked changes AND
                                         untracked, non-ignored files) as a commit stored under
                                         refs/orchestrator/snapshots/. The working tree, the real
                                         index and the stash list are NOT touched.
  backup --ref REF [--label TEXT] [--execute]
                                         pin a branch tip under refs/orchestrator/backups/ before a
                                         risky operation (merge, moving a branch pointer).
  list                                   every snapshot and backup ref.
  show REF                               files that differ between REF and the current HEAD.

How it works: a temporary index file (GIT_INDEX_FILE) receives `git add -A`, then
`git write-tree` + `git commit-tree`. Nothing visible changes for the user or for
other agents. refs/orchestrator/* are never pushed by `git push` defaults, so a
snapshot stays on this machine. It can still contain secrets that are not
gitignored, so never push these refs.

Restore guidance (manual, after confirmation): `git restore --source=<ref> -- <path>`
for specific files, or `git switch -c <new-branch> <ref>` to inspect it.
"""
from __future__ import annotations

import argparse
import os
import re
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import _gitlib as g  # noqa: E402

SNAP_NS = "refs/orchestrator/snapshots/"
BACKUP_NS = "refs/orchestrator/backups/"


def stamp(cfg) -> str:
    return g.now_local(cfg.get("timezone") or g.DEFAULT_TIMEZONE).strftime("%Y%m%d-%H%M%S")


def safe_label(label: str) -> str:
    s = re.sub(r"[^A-Za-z0-9._-]+", "-", label or "").strip("-.")
    return s[:40] or "snapshot"


def cmd_create(args, cwd, cfg):
    root = g.repo_root(cwd)
    st = g.status(cwd)
    head = st["oid"]
    if st["conflicted"]:
        g.emit({"ok": False, "reason": "há conflitos não resolvidos; snapshot de arquivos em conflito não é confiável",
                "conflicted": st["conflicted"]}, 1)
    changed = sorted(set(st["staged"] + st["unstaged"] + st["untracked"]))
    sensitive = [p for p in changed if g.is_sensitive_path(p)]
    ref = SNAP_NS + "%s-%s" % (stamp(cfg), safe_label(args.label))
    plan = {"ref": ref, "files": changed, "file_count": len(changed), "base": head,
            "sensitive_included": sensitive, "executed": False}
    if not changed:
        plan["ok"] = True
        plan["note"] = "nada para preservar: a pasta está limpa"
        g.emit(plan)
    if not args.execute:
        plan["ok"] = True
        g.emit(plan)
    fd, idx = tempfile.mkstemp(prefix="orch-index-")
    os.close(fd)
    os.unlink(idx)  # git creates it
    env = g._env()
    env["GIT_INDEX_FILE"] = idx
    try:
        if head:
            rc, _, err = g.git(["read-tree", head], cwd=root, env=env)
            if rc != 0:
                g.emit({"ok": False, "error": err.strip()}, 1)
        rc, _, err = g.git(["add", "-A", "--", "."], cwd=root, env=env, timeout=600)
        if rc != 0:
            g.emit({"ok": False, "error": err.strip()}, 1)
        rc, tree, err = g.git(["write-tree"], cwd=root, env=env)
        if rc != 0:
            g.emit({"ok": False, "error": err.strip()}, 1)
        msg = "orchestrator snapshot: %s\n\nbranch: %s\nfiles: %d" % (args.label or "-", st["head"] or "(detached)", len(changed))
        ct = ["commit-tree", tree.strip(), "-m", msg]
        if head:
            ct[2:2] = ["-p", head]
        rc, commit, err = g.git(ct, cwd=root, env=env)
        if rc != 0:
            g.emit({"ok": False, "error": err.strip()}, 1)
        commit = commit.strip()
        rc, _, err = g.git(["update-ref", ref, commit], cwd=root)
        if rc != 0:
            g.emit({"ok": False, "error": err.strip()}, 1)
    finally:
        try:
            os.unlink(idx)
        except OSError:
            pass
    after = g.status(cwd)
    untouched = (after["staged"] == st["staged"] and after["unstaged"] == st["unstaged"]
                 and after["untracked"] == st["untracked"])
    plan.update({"ok": True, "executed": True, "commit": commit, "working_tree_untouched": untouched,
                 "restore_hint": "git restore --source=%s -- <arquivo>" % ref})
    g.emit(plan)


def cmd_backup(args, cwd, cfg):
    sha = g.rev(args.ref, cwd)
    if not sha:
        g.emit({"ok": False, "reason": "referência não encontrada: %s" % args.ref}, 1)
    name = BACKUP_NS + "%s-%s" % (stamp(cfg), safe_label(args.label or args.ref.replace("/", "-")))
    res = {"ref": name, "points_to": sha, "source": args.ref, "executed": False}
    if args.execute:
        rc, _, err = g.git(["update-ref", name, sha], cwd)
        res["executed"] = rc == 0
        if rc:
            res["error"] = err.strip()
    res["ok"] = True if not args.execute else res["executed"]
    g.emit(res, 0 if res["ok"] else 1)


def cmd_list(args, cwd, cfg):
    rc, out, _ = g.git(["for-each-ref", "--format=%(refname)%00%(objectname)%00%(creatordate:iso-strict)%00%(subject)",
                        "refs/orchestrator/"], cwd)
    items = []
    for line in out.splitlines():
        p = line.split("\0")
        if len(p) == 4:
            items.append({"ref": p[0], "sha": p[1], "date": p[2], "subject": p[3]})
    g.emit({"refs": items})


def cmd_show(args, cwd, cfg):
    rc, out, err = g.git(["diff", "--name-status", "HEAD", args.ref], cwd)
    if rc != 0:
        g.emit({"ok": False, "error": err.strip()}, 1)
    g.emit({"ok": True, "ref": args.ref, "differences_vs_HEAD": out.splitlines()})


def main():
    g.ensure_utf8_stdout()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--repo", default=".")
    sub = ap.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("create")
    c.add_argument("--label", default="")
    c.add_argument("--execute", action="store_true")
    b = sub.add_parser("backup")
    b.add_argument("--ref", required=True)
    b.add_argument("--label")
    b.add_argument("--execute", action="store_true")
    sub.add_parser("list")
    s = sub.add_parser("show")
    s.add_argument("ref")
    args = ap.parse_args()
    cwd = str(Path(args.repo).resolve())
    if not g.repo_root(cwd):
        g.emit({"ok": False, "error": "não é um repositório Git"}, 2)
    cfg = g.load_config(cwd)
    {"create": cmd_create, "backup": cmd_backup, "list": cmd_list, "show": cmd_show}[args.cmd](args, cwd, cfg)


if __name__ == "__main__":
    main()
