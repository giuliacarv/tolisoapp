#!/usr/bin/env python3
"""Suggest, validate and de-duplicate task branch names.

Convention: <objetivo-macro>/<tarefa>-DD-MM-AA   e.g. blog/seo-09-12-26

Subcommands (all read-only):
  suggest  --objective TEXT --task TEXT [--variant TEXT] [--date DD-MM-AA]
  validate NAME
  taxonomy                      list objectives already used by branches + config aliases

`suggest` never creates anything. It returns the proposed name plus every
existing branch that may represent the same task, so the agent can reuse it
instead of creating a duplicate.
"""
from __future__ import annotations

import argparse
import difflib
import re
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import _gitlib as g  # noqa: E402

STOPWORDS = {"de", "da", "do", "das", "dos", "e", "o", "a", "os", "as", "para", "pra", "com",
             "em", "no", "na", "nos", "nas", "um", "uma", "the", "of", "and", "for", "to", "in"}
MAX_OBJECTIVE = 24
MAX_TASK = 36


def slugify(text: str, drop_stopwords: bool = False, max_len: int = 40) -> str:
    text = unicodedata.normalize("NFKD", text or "")
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    text = text.lower()
    words = [w for w in re.split(r"[^a-z0-9]+", text) if w]
    if drop_stopwords:
        kept = [w for w in words if w not in STOPWORDS]
        words = kept or words
    slug = "-".join(words)
    if len(slug) > max_len:
        cut = slug[:max_len]
        slug = cut.rsplit("-", 1)[0] if "-" in cut else cut
    return slug.strip("-")


def check_ref_format(name: str, cwd: str) -> bool:
    rc, _, _ = g.git(["check-ref-format", "--branch", name], cwd)
    return rc == 0


def all_branch_names(cwd: str, remote: str) -> dict:
    br = g.list_branches(cwd, remote)
    return {"local": [b["name"] for b in br["local"]], "remote": [b["name"] for b in br["remote"]]}


def df_conflicts(name: str, names: list) -> list:
    """Git cannot store `blog` and `blog/seo-...` at the same time (directory/file conflict)."""
    out = []
    parts = name.split("/")
    prefixes = {"/".join(parts[:i]) for i in range(1, len(parts))}
    for other in names:
        if other in prefixes:
            out.append({"ref": other, "reason": "já existe uma branch chamada '%s'; o Git não aceita '%s' ao mesmo tempo" % (other, name)})
        elif other.startswith(name + "/"):
            out.append({"ref": other, "reason": "'%s' existe e usa '%s' como pasta" % (other, name)})
    return out


def objective_aliases(cfg: dict) -> dict:
    """Map alias -> canonical objective from config taxonomy {canonical: [aliases]}."""
    out = {}
    for canon, aliases in (cfg.get("taxonomy") or {}).items():
        c = slugify(canon, max_len=MAX_OBJECTIVE)
        out[c] = c
        for a in aliases or []:
            out[slugify(a, max_len=MAX_OBJECTIVE)] = c
    return out


def similar_tasks(objective: str, task: str, names: list) -> list:
    hits = []
    for n in names:
        m = g.TASK_BRANCH_RE.match(n)
        if not m:
            continue
        o, t, d = m.group("objective"), m.group("task"), m.group("date")
        ratio = difflib.SequenceMatcher(None, t, task).ratio()
        if o == objective and t == task:
            hits.append({"branch": n, "match": "same-task", "date": d,
                         "advice": "mesma tarefa: reutilize esta branch (não crie outra com data nova)"})
        elif o == objective and (ratio >= 0.72 or t.startswith(task) or task.startswith(t)):
            hits.append({"branch": n, "match": "similar-task", "score": round(ratio, 2), "date": d,
                         "advice": "tarefa parecida no mesmo objetivo: confirme se é a mesma antes de criar"})
        elif o != objective and t == task:
            hits.append({"branch": n, "match": "same-task-other-objective", "date": d,
                         "advice": "mesmo nome de tarefa em outro objetivo: verifique se a taxonomia está duplicada"})
    return hits


def cmd_suggest(args, cwd: str) -> None:
    cfg = g.load_config(cwd)
    remote = cfg.get("remote") or "origin"
    aliases = objective_aliases(cfg)
    obj_raw = slugify(args.objective, max_len=MAX_OBJECTIVE)
    objective = aliases.get(obj_raw, obj_raw)
    task = slugify(args.task, drop_stopwords=True, max_len=MAX_TASK)
    if args.variant:
        task = (task + "-" + slugify(args.variant, drop_stopwords=True, max_len=16)).strip("-")
    problems = []
    if not objective:
        problems.append("objetivo vazio depois da normalização")
    if not task:
        problems.append("tarefa vazia depois da normalização")
    if objective in g.RESERVED_NAMES:
        problems.append("'%s' é nome reservado e não pode ser objetivo" % objective)
    date = args.date or g.date_tag(cfg.get("timezone") or g.DEFAULT_TIMEZONE)
    if not re.fullmatch(r"\d{2}-\d{2}-\d{2}", date):
        problems.append("data deve estar no formato DD-MM-AA")
    name = "%s/%s-%s" % (objective, task, date)
    names = all_branch_names(cwd, remote)
    every = sorted(set(names["local"] + names["remote"]))
    exists_local = name in names["local"]
    exists_remote = name in names["remote"]
    df = df_conflicts(name, every)
    if not check_ref_format(name, cwd):
        problems.append("nome rejeitado por git check-ref-format")
    known_objectives = sorted({m.group("objective") for n in every for m in [g.TASK_BRANCH_RE.match(n)] if m})
    near_objectives = [o for o in known_objectives if o != objective and difflib.SequenceMatcher(None, o, objective).ratio() >= 0.75]
    sim = similar_tasks(objective, task, every)
    same = [s for s in sim if s["match"] == "same-task"]
    decision = "create"
    if exists_local or exists_remote:
        decision = "reuse-existing"
    elif same:
        decision = "reuse-existing"
    elif sim or near_objectives:
        decision = "confirm-with-context"
    if problems or df:
        decision = "blocked"
    g.emit({
        "ok": not problems and not df,
        "suggested": name, "objective": objective, "task": task, "date": date,
        "objective_normalized_from": obj_raw if obj_raw != objective else None,
        "exists_local": exists_local, "exists_remote": exists_remote,
        "directory_file_conflicts": df, "similar_existing": sim,
        "known_objectives": known_objectives, "near_objectives": near_objectives,
        "problems": problems, "decision": decision,
        "notes": ["A data registra a criação. Ao retomar a tarefa em outro dia, reutilize a branch existente."],
    }, 0 if not problems and not df else 1)


def cmd_validate(args, cwd: str) -> None:
    name = args.name
    cfg = g.load_config(cwd)
    names = all_branch_names(cwd, cfg.get("remote") or "origin")
    every = sorted(set(names["local"] + names["remote"]))
    m = g.TASK_BRANCH_RE.match(name)
    res = {
        "name": name,
        "git_valid": check_ref_format(name, cwd),
        "follows_convention": bool(m),
        "reserved": name in g.RESERVED_NAMES,
        "is_approval_branch": name == g.APPROVAL_BRANCH,
        "exists_local": name in names["local"], "exists_remote": name in names["remote"],
        "directory_file_conflicts": df_conflicts(name, [n for n in every if n != name]),
    }
    if m:
        res.update({"objective": m.group("objective"), "task": m.group("task"), "date": m.group("date")})
        d, mo, _y = (int(x) for x in m.group("date").split("-"))
        if not (1 <= d <= 31 and 1 <= mo <= 12):
            res["follows_convention"] = False
            res["date_invalid"] = True
    elif name.startswith("/"):
        res["hint"] = "branches não podem começar com '/'"
    ok = res["git_valid"] and not res["directory_file_conflicts"]
    g.emit(res, 0 if ok else 1)


def cmd_taxonomy(args, cwd: str) -> None:
    cfg = g.load_config(cwd)
    names = all_branch_names(cwd, cfg.get("remote") or "origin")
    every = sorted(set(names["local"] + names["remote"]))
    tax = {}
    for n in every:
        m = g.TASK_BRANCH_RE.match(n)
        if m:
            tax.setdefault(m.group("objective"), []).append(n)
    g.emit({"objectives": tax, "config_taxonomy": cfg.get("taxonomy") or {},
            "nonconforming": [n for n in every if not g.TASK_BRANCH_RE.match(n)
                              and n not in ("main", "master", g.APPROVAL_BRANCH)]})


def main() -> None:
    g.ensure_utf8_stdout()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--repo", default=".", help="pasta do repositório (padrão: atual)")
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("suggest")
    s.add_argument("--objective", required=True)
    s.add_argument("--task", required=True)
    s.add_argument("--variant")
    s.add_argument("--date")
    v = sub.add_parser("validate")
    v.add_argument("name")
    sub.add_parser("taxonomy")
    args = ap.parse_args()
    cwd = str(Path(args.repo).resolve())
    if not g.repo_root(cwd):
        g.emit({"ok": False, "error": "não é um repositório Git"}, 2)
    {"suggest": cmd_suggest, "validate": cmd_validate, "taxonomy": cmd_taxonomy}[args.cmd](args, cwd)


if __name__ == "__main__":
    main()
