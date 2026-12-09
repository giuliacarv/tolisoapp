#!/usr/bin/env python3
"""Task registry, lifecycle state machine and locks.

Storage: <git-common-dir>/orchestrator/  (machine-local, shared by every worktree
of this clone, never committed). One JSON file per task, so parallel agents
never edit the same file. The shareable part of a task (decisions, pending
items, next step) is the handoff note committed in the task branch
(.orchestrator/handoff/<task-id>.md) and the Pull Request body.

Subcommands:
  upsert   --branch B [--objective O] [--task T] [--base REF] [--worktree DIR] [--agent NAME]
           [--scope TEXT] [--depends-on B2 ...] [--note TEXT]
  get      --branch B
  list     [--status S]
  transition --branch B --to STATE [--evidence TEXT] [--sha SHA] [--note TEXT]
  note     --branch B [--pending TEXT ...] [--decision TEXT ...] [--done TEXT ...] [--next TEXT]
  states   print the state machine
  lock acquire|release|status --name NAME [--owner TEXT] [--ttl-minutes N] [--break-stale]
"""
from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import _gitlib as g  # noqa: E402

STATES = {
    "DISCOVERED": ["CLASSIFIED", "RECOVERY_REQUIRED"],
    "CLASSIFIED": ["READY", "RECOVERY_REQUIRED"],
    "RECOVERY_REQUIRED": ["READY", "CLASSIFIED"],
    "READY": ["IN_PROGRESS"],
    "IN_PROGRESS": ["PAUSED", "HANDOFF_REQUIRED", "VALIDATING"],
    "HANDOFF_REQUIRED": ["IN_PROGRESS", "PAUSED"],
    "PAUSED": ["IN_PROGRESS", "HANDOFF_REQUIRED"],
    "VALIDATING": ["VALIDATION_FAILED", "COMMITTED"],
    "VALIDATION_FAILED": ["IN_PROGRESS", "VALIDATING"],
    "COMMITTED": ["PUSHED", "IN_PROGRESS", "VALIDATING"],
    "PUSHED": ["READY_FOR_INTEGRATION", "IN_PROGRESS"],
    "READY_FOR_INTEGRATION": ["INTEGRATING", "IN_PROGRESS"],
    "INTEGRATING": ["CONFLICT", "AWAITING_APPROVAL", "VALIDATION_FAILED", "READY_FOR_INTEGRATION"],
    "CONFLICT": ["INTEGRATING", "IN_PROGRESS"],
    "AWAITING_APPROVAL": ["APPROVED", "INTEGRATING", "IN_PROGRESS"],
    "APPROVED": ["MERGED", "AWAITING_APPROVAL"],
    "MERGED": ["DEPLOYED", "DEPLOY_FAILED", "CLEANUP_ELIGIBLE"],
    "DEPLOYED": ["CLEANUP_ELIGIBLE"],
    "DEPLOY_FAILED": ["DEPLOYED", "IN_PROGRESS"],
    "CLEANUP_ELIGIBLE": ["ARCHIVED"],
    "ARCHIVED": [],
    "BLOCKED": [],  # leaves only to the state it was blocked from, or IN_PROGRESS / RECOVERY_REQUIRED
}
# Evidence each target state requires (enforced).
REQUIRES = {
    "COMMITTED": "evidence",         # validation result (gates file or summary)
    "PUSHED": "sha",                 # the commit that is on the remote
    "AWAITING_APPROVAL": "sha",      # the exact commit submitted for approval
    "APPROVED": "sha",               # must equal the sha awaiting approval
    "MERGED": "sha",                 # merge commit on main
    "DEPLOYED": "evidence",          # deploy URL / status observed
    "VALIDATION_FAILED": "evidence",
    "BLOCKED": "evidence",
}


def task_id(branch: str) -> str:
    return branch.replace("/", "__")


def tasks_dir(cwd: str) -> Path:
    return g.orchestrator_dir(cwd, create=True) / "tasks"


def task_file(cwd: str, branch: str) -> Path:
    return tasks_dir(cwd) / (task_id(branch) + ".json")


def load(cwd: str, branch: str):
    return g.read_json(task_file(cwd, branch))


def save(cwd: str, rec: dict) -> None:
    g.write_json_atomic(task_file(cwd, rec["branch"]), rec)


def tz(cwd):
    return g.load_config(cwd).get("timezone") or g.DEFAULT_TIMEZONE


def event(rec: dict, cwd: str, kind: str, **data) -> None:
    rec.setdefault("history", []).append(dict({"at": g.iso_now(tz(cwd)), "event": kind}, **{k: v for k, v in data.items() if v}))
    rec["updated_at"] = g.iso_now(tz(cwd))


def cmd_upsert(a, cwd):
    rec = load(cwd, a.branch)
    created = rec is None
    if created:
        m = g.TASK_BRANCH_RE.match(a.branch)
        rec = {"id": task_id(a.branch), "branch": a.branch, "status": "DISCOVERED",
               "objective": m.group("objective") if m else None, "task": m.group("task") if m else None,
               "created_at": g.iso_now(tz(cwd)), "repo_root": g.repo_root(cwd),
               "agents": [], "depends_on": [], "pending": [], "decisions": [], "done": [], "history": []}
    for field in ("objective", "task", "scope"):
        val = getattr(a, field, None)
        if val:
            rec[field] = val
    if a.base:
        rec["base_ref"] = a.base
        rec["base_sha"] = g.rev(a.base, cwd)
    if a.worktree:
        rec["worktree"] = str(Path(a.worktree).resolve())
    if a.agent:
        rec["current_agent"] = a.agent
        if a.agent not in rec["agents"]:
            rec["agents"].append(a.agent)
    for dep in a.depends_on or []:
        if dep not in rec["depends_on"]:
            rec["depends_on"].append(dep)
    sha = g.rev(a.branch, cwd)
    if sha:
        rec["last_commit"] = sha
    event(rec, cwd, "created" if created else "updated", agent=a.agent, note=a.note)
    save(cwd, rec)
    g.emit({"ok": True, "created": created, "task": rec, "file": str(task_file(cwd, a.branch))})


def cmd_get(a, cwd):
    rec = load(cwd, a.branch)
    g.emit({"ok": rec is not None, "task": rec}, 0 if rec else 1)


def cmd_list(a, cwd):
    out = []
    d = tasks_dir(cwd)
    for f in sorted(d.glob("*.json")):
        rec = g.read_json(f)
        if rec and (not a.status or rec.get("status") == a.status):
            out.append({k: rec.get(k) for k in ("branch", "status", "objective", "task", "current_agent",
                                                  "worktree", "updated_at", "depends_on", "last_commit")})
    g.emit({"ok": True, "tasks": out, "count": len(out)})


def allowed_next(rec: dict) -> list:
    cur = rec.get("status", "DISCOVERED")
    if cur == "BLOCKED":
        back = rec.get("blocked_from")
        return sorted({x for x in [back, "IN_PROGRESS", "RECOVERY_REQUIRED"] if x})
    return STATES.get(cur, []) + (["BLOCKED"] if cur not in ("ARCHIVED", "BLOCKED") else [])


def cmd_transition(a, cwd):
    rec = load(cwd, a.branch)
    if not rec:
        g.emit({"ok": False, "reason": "tarefa não registrada; use upsert primeiro"}, 1)
    cur, to = rec.get("status"), a.to
    if to not in STATES:
        g.emit({"ok": False, "reason": "estado desconhecido: %s" % to, "states": list(STATES)}, 2)
    allowed = allowed_next(rec)
    if to != cur and to not in allowed:
        g.emit({"ok": False, "refused": True, "from": cur, "to": to, "allowed": allowed,
                "reason": "transição inválida pela máquina de estados"}, 1)
    need = REQUIRES.get(to)
    if need == "evidence" and not a.evidence:
        g.emit({"ok": False, "refused": True, "reason": "%s exige --evidence" % to}, 1)
    if need == "sha" and not a.sha:
        g.emit({"ok": False, "refused": True, "reason": "%s exige --sha" % to}, 1)
    if to == "APPROVED" and rec.get("awaiting_sha") and a.sha != rec.get("awaiting_sha"):
        g.emit({"ok": False, "refused": True,
                "reason": "o commit aprovado (%s) difere do commit enviado para aprovação (%s); peça nova aprovação"
                          % (a.sha, rec.get("awaiting_sha"))}, 1)
    if to == "BLOCKED":
        rec["blocked_from"] = cur
    if to == "PUSHED":
        rec["pushed_sha"] = a.sha
    if to == "AWAITING_APPROVAL":
        rec["awaiting_sha"] = a.sha
    if to == "APPROVED":
        rec["approved_sha"] = a.sha
    if to == "MERGED":
        rec["merge_sha"] = a.sha
    rec["status"] = to
    event(rec, cwd, "transition", **{"from": cur, "to": to, "evidence": a.evidence, "sha": a.sha, "note": a.note})
    save(cwd, rec)
    g.emit({"ok": True, "from": cur, "to": to, "task": rec})


def cmd_note(a, cwd):
    rec = load(cwd, a.branch)
    if not rec:
        g.emit({"ok": False, "reason": "tarefa não registrada"}, 1)
    for key, vals in (("pending", a.pending), ("decisions", a.decision), ("done", a.done)):
        for v in vals or []:
            if v not in rec.setdefault(key, []):
                rec[key].append(v)
    for v in a.resolve or []:
        rec["pending"] = [p for p in rec.get("pending", []) if p != v]
    if a.next:
        rec["next_action"] = a.next
    event(rec, cwd, "note")
    save(cwd, rec)
    g.emit({"ok": True, "task": rec})


def cmd_states(a, cwd):
    g.emit({"states": STATES, "requires": REQUIRES,
            "notes": ["Qualquer estado (exceto ARCHIVED) pode ir para BLOCKED com --evidence.",
                      "BLOCKED volta para o estado anterior, IN_PROGRESS ou RECOVERY_REQUIRED."]})


def lock_path(cwd: str, name: str) -> Path:
    safe = "".join(ch if ch.isalnum() or ch in "-_." else "-" for ch in name)
    return g.orchestrator_dir(cwd, create=True) / "locks" / (safe + ".lock")


def cmd_lock(a, cwd):
    p = lock_path(cwd, a.name)
    p.parent.mkdir(parents=True, exist_ok=True)
    current = g.read_json(p)
    now = g.now_local(tz(cwd))
    stale = False
    if current and current.get("expires_at"):
        try:
            import datetime as dt
            stale = dt.datetime.fromisoformat(current["expires_at"]) < now
        except ValueError:
            stale = False
    if a.action == "status":
        g.emit({"name": a.name, "held": bool(current), "stale": stale, "lock": current,
                "scope_note": "lock local: coordena sessões deste computador/clone; não enxerga outros computadores"})
    if a.action == "release":
        if not current:
            g.emit({"ok": True, "released": False, "note": "não havia lock"})
        if a.owner and current.get("owner") != a.owner:
            g.emit({"ok": False, "refused": True, "reason": "lock pertence a outro dono", "lock": current}, 1)
        p.unlink()
        g.emit({"ok": True, "released": True, "previous": current})
    # acquire
    if current and not (stale and a.break_stale):
        if current.get("owner") == a.owner:
            g.emit({"ok": True, "acquired": True, "reentrant": True, "lock": current})
        g.emit({"ok": False, "acquired": False, "held_by": current, "stale": stale,
                "reason": "recurso em uso por outra sessão" + (" (lock vencido: pode ser quebrado com --break-stale após confirmar que a sessão parou)" if stale else "")}, 1)
    if current and stale and a.break_stale:
        p.unlink()
    import datetime as dt
    data = {"name": a.name, "owner": a.owner or "desconhecido", "pid": os.getpid(),
            "acquired_at": now.replace(microsecond=0).isoformat(),
            "expires_at": (now + dt.timedelta(minutes=a.ttl_minutes)).replace(microsecond=0).isoformat()}
    try:
        fd = os.open(str(p), os.O_CREAT | os.O_EXCL | os.O_WRONLY)
    except FileExistsError:
        g.emit({"ok": False, "acquired": False, "reason": "outra sessão adquiriu o lock agora mesmo",
                "held_by": g.read_json(p)}, 1)
    with os.fdopen(fd, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)
    g.emit({"ok": True, "acquired": True, "lock": data})


def main():
    g.ensure_utf8_stdout()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--repo", default=".")
    sub = ap.add_subparsers(dest="cmd", required=True)
    u = sub.add_parser("upsert")
    u.add_argument("--branch", required=True)
    for f in ("--objective", "--task", "--base", "--worktree", "--agent", "--scope", "--note"):
        u.add_argument(f)
    u.add_argument("--depends-on", nargs="*")
    gg = sub.add_parser("get")
    gg.add_argument("--branch", required=True)
    ls = sub.add_parser("list")
    ls.add_argument("--status")
    t = sub.add_parser("transition")
    t.add_argument("--branch", required=True)
    t.add_argument("--to", required=True)
    t.add_argument("--evidence")
    t.add_argument("--sha")
    t.add_argument("--note")
    n = sub.add_parser("note")
    n.add_argument("--branch", required=True)
    n.add_argument("--pending", nargs="*")
    n.add_argument("--resolve", nargs="*")
    n.add_argument("--decision", nargs="*")
    n.add_argument("--done", nargs="*")
    n.add_argument("--next")
    sub.add_parser("states")
    lk = sub.add_parser("lock")
    lk.add_argument("action", choices=["acquire", "release", "status"])
    lk.add_argument("--name", default=g.APPROVAL_BRANCH)
    lk.add_argument("--owner")
    lk.add_argument("--ttl-minutes", type=int, default=120)
    lk.add_argument("--break-stale", action="store_true")
    a = ap.parse_args()
    cwd = str(Path(a.repo).resolve())
    if not g.repo_root(cwd):
        g.emit({"ok": False, "error": "não é um repositório Git"}, 2)
    {"upsert": cmd_upsert, "get": cmd_get, "list": cmd_list, "transition": cmd_transition,
     "note": cmd_note, "states": cmd_states, "lock": cmd_lock}[a.cmd](a, cwd)


if __name__ == "__main__":
    main()
