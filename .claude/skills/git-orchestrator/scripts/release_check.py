#!/usr/bin/env python3
"""Gate before and after merging `aprovar` into main (read-only).

Subcommands:
  pre  [--sha SHA] [--pr N] [--no-github]   is the approved commit exactly what would be merged?
  post [--sha SHA]                          did main receive it? what must happen to aprovar now?

`pre` verdict is READY only when every check passes. Checks that cannot be
evaluated (no `gh`, no network) are reported as "unknown" and keep the verdict
at NOT_READY_UNVERIFIED: an unverifiable check is never treated as passed.

The suggested merge call pins the head commit (`sha` parameter of the GitHub
merge API), so GitHub itself refuses the merge if aprovar changed after the
approval.
"""
from __future__ import annotations

import argparse
import json
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import _gitlib as g  # noqa: E402

A = g.APPROVAL_BRANCH


def gh_api(path: str, cwd: str):
    if not shutil.which("gh"):
        return None, "gh não instalado"
    rc, out, err = g.run(["gh", "api", path], cwd=cwd, timeout=60)
    if rc != 0:
        return None, (err or out).strip()[:300]
    try:
        return json.loads(out), None
    except ValueError:
        return None, "resposta inválida"


def cmd_pre(a, cwd, cfg):
    remote = cfg.get("remote") or "origin"
    main = g.detect_main_branch(cwd, cfg)
    r_main, r_apr = "refs/remotes/%s/%s" % (remote, main), "refs/remotes/%s/%s" % (remote, A)
    record = g.read_json(g.orchestrator_dir(cwd) / "approval.json") or {}
    approved = a.sha or record.get("approved_sha")
    checks = []

    def add(name, status, detail=""):
        checks.append({"check": name, "status": status, "detail": detail})

    head = g.rev(r_apr, cwd)
    if not approved:
        add("aprovacao-registrada", "fail", "nenhum commit aprovado informado (--sha) ou registrado (integration.py confirm-approval)")
    else:
        add("aprovacao-registrada", "pass", approved[:12])
    if not head:
        add("aprovar-publicada", "fail", "origin/%s não existe" % A)
    elif approved and not head.startswith(approved[:12]):
        add("commit-aprovado-e-o-atual", "fail", "origin/%s está em %s, aprovado foi %s: peça nova aprovação" % (A, head[:12], approved[:12]))
    elif approved:
        add("commit-aprovado-e-o-atual", "pass", head[:12])
    if head and g.ref_exists(r_main, cwd):
        if g.is_ancestor(r_main, head, cwd):
            add("main-e-ancestral-de-aprovar", "pass", "merge sem conflito com a main atual")
        else:
            add("main-e-ancestral-de-aprovar", "fail", "a main andou: integre origin/%s na %s, valide e peça nova aprovação" % (main, A))
        n = g.count_range("%s..%s" % (r_main, head), cwd)
        add("ha-mudancas-para-publicar", "pass" if n else "fail", "%s commit(s)" % n)
    gates = g.read_json(g.orchestrator_dir(cwd) / "gates" / ("%s.json" % head)) if head else None
    if gates:
        ok = gates.get("all_selected_passed") and not gates.get("tree_dirty")
        add("quality-gates-do-commit-exato", "pass" if ok else "fail",
            "passaram: %s; falharam: %s" % (gates["summary"].get("passed"), gates["summary"].get("failed")))
    else:
        add("quality-gates-do-commit-exato", "unknown", "sem registro local de gates para %s (rode quality_gates.py run na worktree de aprovar)" % (head or "?")[:12])
    lock = g.read_json(g.orchestrator_dir(cwd) / "locks" / (A + ".lock"))
    add("sem-integracao-em-andamento", "pass" if not lock else "fail", "lock: %s" % (lock or "livre"))

    gh_info = {}
    repo = None
    for r in g.remotes(cwd):
        if r["name"] == remote:
            repo = g.parse_github(r["url"])
    if a.no_github or not repo:
        add("github-pr-e-checks", "unknown", "verificação do GitHub não executada")
    else:
        base = "repos/%s/%s" % (repo["owner"], repo["repo"])
        pr = None
        if a.pr:
            pr, err = gh_api("%s/pulls/%s" % (base, a.pr), cwd)
        else:
            lst, err = gh_api("%s/pulls?state=open&base=%s&head=%s:%s" % (base, main, repo["owner"], A), cwd)
            pr = lst[0] if lst else None
            if lst is not None and not lst:
                err = "nenhum PR aberto %s → %s" % (A, main)
        if not pr:
            add("pr-aberto", "unknown" if err and "gh" in err else "fail", err or "PR não encontrado")
        else:
            gh_info["pr"] = {"number": pr.get("number"), "url": pr.get("html_url"), "head_sha": pr["head"]["sha"],
                             "mergeable_state": pr.get("mergeable_state"), "draft": pr.get("draft")}
            add("pr-aberto", "pass", pr.get("html_url", ""))
            add("pr-head-igual-aprovado", "pass" if approved and pr["head"]["sha"].startswith(approved[:12]) else "fail",
                pr["head"]["sha"][:12])
            runs, err = gh_api("%s/commits/%s/check-runs" % (base, pr["head"]["sha"]), cwd)
            if runs is None:
                add("checks-do-github", "unknown", err)
            else:
                bad = [c["name"] for c in runs.get("check_runs", []) if c.get("conclusion") not in ("success", "skipped", "neutral")]
                add("checks-do-github", "pass" if not bad else "fail",
                    "%s checks; pendentes/falhos: %s" % (runs.get("total_count", 0), bad or "nenhum"))
            gh_info["merge_call"] = ["gh", "api", "-X", "PUT", "%s/pulls/%s/merge" % (base, pr.get("number")),
                                     "-f", "merge_method=merge", "-f", "sha=%s" % (approved or pr["head"]["sha"])]
    statuses = {c["status"] for c in checks}
    verdict = "READY" if statuses == {"pass"} else ("NOT_READY" if "fail" in statuses else "NOT_READY_UNVERIFIED")
    g.emit({"verdict": verdict, "approved_sha": approved, "approval_head": head, "checks": checks, "github": gh_info,
            "rule": "Merge na main só com verdict READY e autorização explícita da usuária para ESTE commit."},
           0 if verdict == "READY" else 1)


def cmd_post(a, cwd, cfg):
    remote = cfg.get("remote") or "origin"
    main = g.detect_main_branch(cwd, cfg)
    r_main, r_apr = "refs/remotes/%s/%s" % (remote, main), "refs/remotes/%s/%s" % (remote, A)
    record = g.read_json(g.orchestrator_dir(cwd) / "approval.json") or {}
    sha = a.sha or record.get("approved_sha")
    res = {"approved_sha": sha, "main_head": g.rev(r_main, cwd)}
    res["main_contains_approved"] = bool(sha and g.is_ancestor(sha, r_main, cwd))
    apr = g.rev(r_apr, cwd)
    res["approval_behind_main"] = g.count_range("%s..%s" % (r_apr, r_main), cwd) if apr else None
    res["approval_has_unmerged_work"] = g.count_range("%s..%s" % (r_main, r_apr), cwd) if apr else None
    steps = []
    if res["main_contains_approved"]:
        if res["approval_has_unmerged_work"]:
            steps.append("a %s recebeu commits novos depois da aprovação: preserve-os; integre origin/%s na %s por merge normal" % (A, main, A))
        elif res["approval_behind_main"]:
            steps.append("na worktree da %s: git fetch && git merge --ff-only %s/%s && git push %s %s" % (A, remote, main, remote, A))
        steps.append("verifique o deploy de produção (references/release.md) antes de declarar publicado")
        steps.append("marque as tarefas integradas como MERGED no registro e identifique o que pode ser limpo (modo cleanup)")
    else:
        steps.append("a main ainda não contém o commit aprovado: o merge não aconteceu ou foi feito de outro jeito; não declare publicado")
    res["next_steps"] = steps
    g.emit(res, 0 if res["main_contains_approved"] else 1)


def main():
    g.ensure_utf8_stdout()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--repo", default=".")
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("pre")
    p.add_argument("--sha")
    p.add_argument("--pr")
    p.add_argument("--no-github", action="store_true")
    q = sub.add_parser("post")
    q.add_argument("--sha")
    a = ap.parse_args()
    cwd = str(Path(a.repo).resolve())
    if not g.repo_root(cwd):
        g.emit({"ok": False, "error": "não é um repositório Git"}, 2)
    cfg = g.load_config(cwd)
    {"pre": cmd_pre, "post": cmd_post}[a.cmd](a, cwd, cfg)


if __name__ == "__main__":
    main()
