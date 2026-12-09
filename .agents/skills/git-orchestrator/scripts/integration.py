#!/usr/bin/env python3
"""Coordinate the `aprovar` integration branch.

Subcommands:
  status                          state of aprovar vs main, pending batch, candidates, lock, where it is checked out
  predict --branches B1 B2 ...    simulate merging the branches in this order on top of aprovar (or main)
                                  using `git merge-tree` -- no worktree, index or ref is touched
  order   --branches B1 B2 ...    suggested integration order with the reason for each position
  merge   --branch B [--execute]  merge ONE task branch into aprovar (must run inside the aprovar worktree),
                                  with a backup ref first; never fast-forward, never force
  request-approval [--pr N]       record the exact aprovar commit submitted for approval
  confirm-approval --sha SHA      validate that an approval refers to the commit currently awaiting approval

Run `git fetch` first (or preflight.py --fetch) so remote-tracking refs are current.
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import _gitlib as g  # noqa: E402
import scope as scope_mod  # noqa: E402

A = g.APPROVAL_BRANCH


def refs(cwd, cfg):
    remote = cfg.get("remote") or "origin"
    main = g.detect_main_branch(cwd, cfg)
    r_main = "refs/remotes/%s/%s" % (remote, main) if main else None
    r_apr = "refs/remotes/%s/%s" % (remote, A)
    l_apr = "refs/heads/" + A
    return remote, main, r_main, r_apr, l_apr


def best(cwd, *candidates):
    for c in candidates:
        if c and g.ref_exists(c, cwd):
            return c
    return None


def branch_ref(cwd, remote, name):
    return best(cwd, "refs/heads/" + name, "refs/remotes/%s/%s" % (remote, name))


def approval_file(cwd):
    return g.orchestrator_dir(cwd, create=True) / "approval.json"


def changed_files(cwd, base, ref):
    rc, out, _ = g.git(["diff", "--name-only", "%s...%s" % (base, ref)], cwd)
    return [x for x in out.splitlines() if x] if rc == 0 else []


def cmd_status(a, cwd, cfg):
    remote, main, r_main, r_apr, l_apr = refs(cwd, cfg)
    res = {"main_branch": main, "approval_branch": A}
    if not r_main or not g.ref_exists(r_main, cwd):
        g.emit(dict(res, ok=False, reason="não encontrei %s; rode git fetch" % (r_main or "a branch principal")), 1)
    apr = best(cwd, r_apr, l_apr)
    res["approval_exists"] = {"remote": g.ref_exists(r_apr, cwd), "local": g.ref_exists(l_apr, cwd)}
    if g.ref_exists(r_apr, cwd) and g.ref_exists(l_apr, cwd):
        res["approval_local_vs_remote"] = {"local_ahead": g.count_range("%s..%s" % (r_apr, l_apr), cwd),
                                           "local_behind": g.count_range("%s..%s" % (l_apr, r_apr), cwd)}
    if apr:
        res["approval_ref"] = apr
        res["approval_sha"] = g.rev(apr, cwd)
        res["main_is_ancestor_of_approval"] = g.is_ancestor(r_main, apr, cwd)
        res["approval_fully_in_main"] = g.is_ancestor(apr, r_main, cwd)
        res["pending_batch"] = g.log_range("%s..%s" % (r_main, apr), cwd, limit=100)
        res["approval_behind_main"] = g.count_range("%s..%s" % (apr, r_main), cwd)
        if res["approval_fully_in_main"]:
            res["approval_state"] = "free-in-sync" if not res["approval_behind_main"] else "free-needs-fast-forward"
        elif res["main_is_ancestor_of_approval"]:
            res["approval_state"] = "batch-pending"
        else:
            res["approval_state"] = "diverged-needs-main-merge"
    else:
        res["approval_state"] = "absent"
    wt = next((w for w in g.worktrees(cwd) if w.get("branch") == A), None)
    res["approval_checked_out_at"] = wt["path"] if wt else None
    res["lock"] = g.read_json(g.orchestrator_dir(cwd) / "locks" / (A + ".lock"))
    res["approval_record"] = g.read_json(approval_file(cwd))
    br = g.list_branches(cwd, remote)
    names = sorted({b["name"] for b in br["local"] + br["remote"]})
    tasks_dir = g.orchestrator_dir(cwd) / "tasks"
    cands = []
    for n in names:
        if n in (main, A) or n == "HEAD":
            continue
        ref = branch_ref(cwd, remote, n)
        ahead = g.count_range("%s..%s" % (r_main, ref), cwd) or 0
        if ahead == 0:
            continue
        rec = g.read_json(tasks_dir / (n.replace("/", "__") + ".json")) or {}
        local_ahead = None
        if g.ref_exists("refs/heads/" + n, cwd) and g.ref_exists("refs/remotes/%s/%s" % (remote, n), cwd):
            local_ahead = g.count_range("refs/remotes/%s/%s..refs/heads/%s" % (remote, n, n), cwd)
        cands.append({
            "branch": n, "follows_convention": bool(g.TASK_BRANCH_RE.match(n)),
            "commits_not_in_main": ahead,
            "in_approval": bool(apr and g.is_ancestor(ref, apr, cwd)),
            "on_remote": g.ref_exists("refs/remotes/%s/%s" % (remote, n), cwd),
            "local_commits_not_pushed": local_ahead,
            "registry_status": rec.get("status"), "depends_on": rec.get("depends_on") or [],
            "last_commit": (g.log_range(ref, cwd, limit=1) or [{}])[0],
        })
    res["candidates"] = cands
    res["ok"] = True
    g.emit(res)


def simulate(cwd, start_ref, branches, remote):
    """Chain `git merge-tree --write-tree` without touching any worktree."""
    rc, _, _ = g.git(["merge-tree", "--write-tree", "HEAD", "HEAD"], cwd)
    if rc not in (0, 1):
        return {"supported": False, "reason": "git >= 2.38 é necessário para merge-tree --write-tree"}
    current = g.rev(start_ref, cwd)
    steps = []
    for b in branches:
        ref = branch_ref(cwd, remote, b)
        if not ref:
            steps.append({"branch": b, "result": "missing"})
            break
        if g.is_ancestor(ref, current, cwd):
            steps.append({"branch": b, "result": "already-included"})
            continue
        rc, out, err = g.git(["merge-tree", "--write-tree", "--name-only", "--no-messages", current, ref], cwd)
        lines = [x for x in out.splitlines() if x]
        if rc == 0 and lines:
            tree = lines[0]
            rc2, commit, _ = g.git(["commit-tree", tree, "-p", current, "-p", g.rev(ref, cwd), "-m", "simulated merge " + b], cwd)
            current = commit.strip()
            steps.append({"branch": b, "result": "clean"})
        elif rc == 1:
            steps.append({"branch": b, "result": "conflict", "files": lines[1:]})
            break
        else:
            steps.append({"branch": b, "result": "error", "error": err.strip()[:300]})
            break
    return {"supported": True, "start": start_ref, "steps": steps,
            "all_clean": all(s["result"] in ("clean", "already-included") for s in steps) and len(steps) == len(branches)}


def overlaps(cwd, base, branches, remote):
    files = {}
    for b in branches:
        ref = branch_ref(cwd, remote, b)
        if ref:
            files[b] = set(changed_files(cwd, base, ref))
    shared = {}
    names = list(files)
    for i, x in enumerate(names):
        for y in names[i + 1:]:
            common = sorted(files[x] & files[y])
            if common:
                shared["%s + %s" % (x, y)] = common
    risk = {}
    for b, fs in files.items():
        for name, rx in scope_mod.SIGNALS.items():
            hit = [f for f in fs if rx.search(f)]
            if hit:
                risk.setdefault(name, {})[b] = hit
    semantic = {k: v for k, v in risk.items() if len(v) > 1}
    return {"files_touched_by_more_than_one": shared,
            "risk_categories_touched_by_more_than_one": semantic,
            "note": "Sem conflito textual não significa compatível: revise contratos, schema, tipos e regras de negócio quando houver sobreposição."}


def cmd_predict(a, cwd, cfg):
    remote, main, r_main, r_apr, l_apr = refs(cwd, cfg)
    start = a.onto or best(cwd, r_apr, l_apr, r_main)
    if not start:
        g.emit({"ok": False, "reason": "nenhuma base encontrada"}, 1)
    res = {"ok": True, "onto": start, "simulation": simulate(cwd, start, a.branches, remote),
           "overlaps": overlaps(cwd, r_main or start, a.branches, remote)}
    g.emit(res)


def cmd_order(a, cwd, cfg):
    remote, main, r_main, r_apr, l_apr = refs(cwd, cfg)
    tasks_dir = g.orchestrator_dir(cwd) / "tasks"
    info = {}
    for b in a.branches:
        ref = branch_ref(cwd, remote, b)
        rec = g.read_json(tasks_dir / (b.replace("/", "__") + ".json")) or {}
        fs = changed_files(cwd, r_main, ref) if ref and r_main else []
        weight = 0
        reasons = []
        if any(scope_mod.SIGNALS["migrations"].search(f) or scope_mod.SIGNALS["database-schema"].search(f) for f in fs):
            weight -= 30
            reasons.append("altera banco/schema: entra antes de quem consome")
        if any(scope_mod.SIGNALS["api-contracts"].search(f) for f in fs):
            weight -= 15
            reasons.append("altera contratos/tipos/API")
        if any(scope_mod.SIGNALS["design-system"].search(f) for f in fs):
            weight -= 10
            reasons.append("altera design system compartilhado")
        if any(scope_mod.SIGNALS["dependencies"].search(f) for f in fs):
            weight -= 5
            reasons.append("altera dependências")
        rc, out, _ = g.git(["log", "--reverse", "--format=%cI", "%s..%s" % (r_main, ref)], cwd) if ref and r_main else (1, "", "")
        oldest = out.splitlines()[0] if rc == 0 and out.strip() else ""
        info[b] = {"ref": ref, "weight": weight, "oldest_commit": oldest, "reasons": reasons,
                   "depends_on": [d for d in rec.get("depends_on") or [] if d in a.branches]}
    # stacked branches: if all commits of X are inside Y, X must go first
    for x in a.branches:
        for y in a.branches:
            if x != y and info[x]["ref"] and info[y]["ref"] and g.is_ancestor(info[x]["ref"], info[y]["ref"], cwd):
                if x not in info[y]["depends_on"]:
                    info[y]["depends_on"].append(x)
                    info[y]["reasons"].append("contém os commits de %s (empilhada)" % x)
    ordered, remaining = [], list(a.branches)
    while remaining:
        ready = [b for b in remaining if all(d in ordered for d in info[b]["depends_on"])]
        if not ready:
            g.emit({"ok": False, "reason": "dependência circular entre: %s" % remaining, "info": info}, 1)
        ready.sort(key=lambda b: (info[b]["weight"], info[b]["oldest_commit"]))
        ordered.append(ready[0])
        remaining.remove(ready[0])
    g.emit({"ok": True, "order": ordered, "details": info,
            "note": "Sugestão determinística. Ajuste se houver dependência de negócio que os arquivos não revelam."})


def cmd_merge(a, cwd, cfg):
    remote, main, r_main, r_apr, l_apr = refs(cwd, cfg)
    cur = g.current_branch(cwd)
    if cur != A:
        g.emit({"ok": False, "refused": True, "reason": "rode dentro da worktree da branch %s (atual: %s)" % (A, cur)}, 1)
    st = g.status(cwd)
    if not st["clean"] or g.in_progress_operations(cwd):
        g.emit({"ok": False, "refused": True, "reason": "a worktree de aprovar precisa estar limpa e sem operação em andamento",
                "status": {k: st[k] for k in ("staged", "unstaged", "untracked", "conflicted")}}, 1)
    if g.ref_exists(r_apr, cwd) and g.count_range("HEAD..%s" % r_apr, cwd):
        g.emit({"ok": False, "refused": True,
                "reason": "origin/%s tem commits que a cópia local não tem; atualize com git merge --ff-only %s/%s antes" % (A, remote, A)}, 1)
    ref = branch_ref(cwd, remote, a.branch)
    if not ref:
        g.emit({"ok": False, "reason": "branch não encontrada: %s" % a.branch}, 1)
    if g.is_ancestor(ref, "HEAD", cwd):
        g.emit({"ok": True, "executed": False, "already_included": True})
    lock = g.read_json(g.orchestrator_dir(cwd) / "locks" / (A + ".lock"))
    plan = {"branch": a.branch, "ref": ref, "into": A, "head_before": g.head_sha(cwd), "lock": lock,
            "git_args": ["merge", "--no-ff", "--no-edit", "-m", "🔀 merge(%s): integra %s" % (A, a.branch), ref]}
    if not lock:
        plan["warning"] = "nenhum lock adquirido; rode registry.py lock acquire --name aprovar antes de integrar"
    if not a.execute:
        plan["executed"] = False
        g.emit(dict(plan, ok=True))
    backup = "refs/orchestrator/backups/%s-aprovar-antes-de-%s" % (
        g.now_local(cfg.get("timezone") or g.DEFAULT_TIMEZONE).strftime("%Y%m%d-%H%M%S"), re.sub(r"[^A-Za-z0-9._-]", "-", a.branch))
    g.git(["update-ref", backup, plan["head_before"]], cwd)
    plan["backup_ref"] = backup
    rc, out, err = g.git(plan["git_args"], cwd, timeout=600)
    plan["executed"] = True
    if rc == 0:
        plan.update({"ok": True, "result": "merged", "head_after": g.head_sha(cwd)})
        g.emit(plan)
    st = g.status(cwd)
    plan.update({"ok": False, "result": "conflict" if st["conflicted"] else "error",
                 "conflicted": st["conflicted"], "output": (out + err).strip()[-800:],
                 "next": "Resolva preservando as duas intenções (references/integration.md) ou desista com git merge --abort; o backup está em " + backup})
    g.emit(plan, 1)


def cmd_request(a, cwd, cfg):
    remote, main, r_main, r_apr, l_apr = refs(cwd, cfg)
    sha = g.rev(r_apr, cwd)
    if not sha:
        g.emit({"ok": False, "reason": "origin/%s não existe; publique a branch antes de pedir aprovação" % A}, 1)
    local = g.rev(l_apr, cwd)
    if local and local != sha:
        g.emit({"ok": False, "reason": "a %s local (%s) difere da publicada (%s); publique ou sincronize antes" % (A, local[:10], sha[:10])}, 1)
    rec = {"status": "AWAITING_APPROVAL", "sha": sha, "pr": a.pr, "main_at_request": g.rev(r_main, cwd),
           "batch": g.log_range("%s..%s" % (r_main, r_apr), cwd, limit=200),
           "branches": a.branches or [], "requested_at": g.iso_now(cfg.get("timezone") or g.DEFAULT_TIMEZONE)}
    g.write_json_atomic(approval_file(cwd), rec)
    g.emit({"ok": True, "approval": rec})


def options_file(cwd):
    return g.orchestrator_dir(cwd, create=True) / "options.json"


def cmd_options(a, cwd, cfg):
    """Lista numerada de commits da aprovar à frente da main (o topo é a opção 1).
    A usuária responde com o número; `confirm-approval --choice N` resolve o SHA."""
    remote, main, r_main, r_apr, l_apr = refs(cwd, cfg)
    if not g.rev(r_apr, cwd):
        g.emit({"ok": False, "reason": "origin/%s não existe" % A}, 1)
    commits = g.log_range("%s..%s" % (r_main, r_apr), cwd, limit=a.limit)
    opts = []
    for i, c in enumerate(commits, 1):
        item = {"n": i, "sha": c.get("sha") or c.get("hash") or "", "subject": c.get("subject", ""),
                "date": c.get("date", ""), "author": c.get("author", "")}
        item["short"] = item["sha"][:7]
        item["is_tip"] = i == 1
        opts.append(item)
    g.write_json_atomic(options_file(cwd), {"approval_branch": r_apr, "options": opts})
    g.emit({"ok": True, "count": len(opts), "options": opts,
            "how_to_present": "Mostre a lista numerada (n, short, subject, date). A opção 1 é o topo da %s e é "
                              "a única publicável como está; escolher outra exige explicar o que fica de fora. "
                              "Inclua '0 = ainda não aprovar'." % A})


def cmd_confirm(a, cwd, cfg):
    remote, main, r_main, r_apr, l_apr = refs(cwd, cfg)
    if a.choice is not None:
        saved = g.read_json(options_file(cwd)) or {}
        match = [o for o in saved.get("options", []) if o["n"] == a.choice]
        if not match:
            g.emit({"ok": False, "valid": False, "reason": "opção %s não existe; rode 'options' de novo" % a.choice}, 1)
        a.sha = match[0]["sha"]
    if not a.sha:
        g.emit({"ok": False, "valid": False, "reason": "informe --sha ou --choice"}, 1)
    rec = g.read_json(approval_file(cwd))
    if not rec:
        g.emit({"ok": False, "valid": False, "reason": "não há pedido de aprovação registrado"}, 1)
    current = g.rev(r_apr, cwd)
    problems = []
    if not a.sha.startswith(rec["sha"][:len(a.sha)]) or len(a.sha) < 7:
        problems.append("a aprovação cita %s, mas o pedido registrado é %s" % (a.sha[:10], rec["sha"][:10]))
    if current != rec["sha"]:
        problems.append("a %s mudou depois do pedido (%s → %s): é preciso nova aprovação" % (A, rec["sha"][:10], (current or "?")[:10]))
    valid = not problems
    if valid:
        rec["status"] = "APPROVED"
        rec["approved_sha"] = rec["sha"]
        rec["approved_at"] = g.iso_now(cfg.get("timezone") or g.DEFAULT_TIMEZONE)
        g.write_json_atomic(approval_file(cwd), rec)
    g.emit({"ok": valid, "valid": valid, "problems": problems, "approval": rec}, 0 if valid else 1)


def main():
    g.ensure_utf8_stdout()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--repo", default=".")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("status")
    op = sub.add_parser("options")
    op.add_argument("--limit", type=int, default=9)
    p = sub.add_parser("predict")
    p.add_argument("--branches", nargs="+", required=True)
    p.add_argument("--onto")
    o = sub.add_parser("order")
    o.add_argument("--branches", nargs="+", required=True)
    m = sub.add_parser("merge")
    m.add_argument("--branch", required=True)
    m.add_argument("--execute", action="store_true")
    r = sub.add_parser("request-approval")
    r.add_argument("--pr")
    r.add_argument("--branches", nargs="*")
    c = sub.add_parser("confirm-approval")
    c.add_argument("--sha")
    c.add_argument("--choice", type=int, help="número da opção mostrada por 'options'")
    a = ap.parse_args()
    cwd = str(Path(a.repo).resolve())
    if not g.repo_root(cwd):
        g.emit({"ok": False, "error": "não é um repositório Git"}, 2)
    cfg = g.load_config(cwd)
    {"status": cmd_status, "predict": cmd_predict, "order": cmd_order, "merge": cmd_merge,
     "request-approval": cmd_request, "options": cmd_options, "confirm-approval": cmd_confirm}[a.cmd](a, cwd, cfg)


if __name__ == "__main__":
    main()
