#!/usr/bin/env python3
"""PreToolUse guard for shell commands (Claude Code and Codex hooks).

Reads the hook JSON on stdin ({"tool_name": "Bash", "tool_input": {"command": ...}, "cwd": ...}),
inspects every git / gh invocation in the command line and answers:
  - deny  : destructive or protected-branch operations (the agent gets the reason and an alternative)
  - ask   : operations that are legitimate only with the user's explicit consent
  - (no output) : everything else, so the normal permission flow continues

Output format (both tools): {"hookSpecificOutput": {"hookEventName": "PreToolUse",
"permissionDecision": "deny"|"ask", "permissionDecisionReason": "..."}} on stdout, exit 0.

Fail-open on parse errors (never break the user's tools because of this guard);
the real last line of defense is GitHub branch protection / rulesets.

Self-test:  python guard_git_command.py --check "git push --force origin main"
"""
from __future__ import annotations

import json
import os
import re
import shlex
import subprocess
import sys

PROTECTED = {"main", "master"}
APPROVAL = "aprovar"

DENY, ASK = "deny", "ask"


def split_segments(command: str):
    # Split on shell control operators. Good enough for agent-issued commands;
    # quoted operators are rare in git invocations.
    parts = re.split(r"\|\||&&|;|\||\n|\$\(|`", command)
    return [p.strip() for p in parts if p.strip()]


def tokens(segment: str):
    try:
        toks = shlex.split(segment, posix=True)
    except ValueError:
        toks = segment.split()
    # drop env assignments and common wrappers
    while toks and (re.match(r"^[A-Za-z_][A-Za-z0-9_]*=", toks[0]) or toks[0] in ("sudo", "command", "exec", "time", "nohup")):
        toks = toks[1:]
    return toks


def git_args(toks):
    """Return (subcommand, args, -C dir) for a git invocation, else None."""
    if not toks:
        return None
    exe = os.path.basename(toks[0]).lower()
    if exe not in ("git", "git.exe"):
        return None
    i, cdir = 1, None
    while i < len(toks) and toks[i].startswith("-"):
        if toks[i] in ("-C", "-c", "--git-dir", "--work-tree", "--namespace") and i + 1 < len(toks):
            if toks[i] == "-C":
                cdir = toks[i + 1]
            i += 2
            continue
        i += 1
    if i >= len(toks):
        return None
    return toks[i], toks[i + 1:], cdir


def current_branch(cwd, cdir):
    path = cdir if cdir and os.path.isabs(cdir) else os.path.join(cwd or ".", cdir or "")
    try:
        out = subprocess.run(["git", "symbolic-ref", "--quiet", "--short", "HEAD"], cwd=path or None,
                             stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=5, encoding="utf-8")
        return out.stdout.strip() or None
    except Exception:
        return None


def ref_dest(refspec: str) -> str:
    spec = refspec.lstrip("+")
    dest = spec.split(":", 1)[1] if ":" in spec else spec
    return dest[len("refs/heads/"):] if dest.startswith("refs/heads/") else dest


def check_push(args, cwd, cdir):
    flags = [a for a in args if a.startswith("-")]
    pos = [a for a in args if not a.startswith("-")]
    joined = " ".join(flags)
    if re.search(r"(^| )(--force|-f|--force-with-lease(=\S*)?|--force-if-includes|--mirror|--prune)( |$)", joined) or \
            any(re.fullmatch(r"-[a-zA-Z]*f[a-zA-Z]*", f) for f in flags):
        return DENY, "push forçado/espelhado reescreve ou apaga histórico publicado. Investigue por que o push foi rejeitado (git fetch + merge) em vez de forçar."
    if any(p.startswith("+") for p in pos):
        return DENY, "refspec com '+' força a atualização. Use push normal."
    if "--delete" in flags or "-d" in flags or any(p.startswith(":") for p in pos[1:]):
        return DENY, "apagar branch remota é decisão da usuária (modo cleanup, com verificação de que tudo foi integrado)."
    if "--all" in flags:
        return ASK, "push de todas as branches publica trabalhos de outras sessões; confirme."
    refspecs = pos[1:]
    dests = [ref_dest(r) for r in refspecs]
    if any(d in PROTECTED for d in dests):
        return DENY, "push direto na branch principal é proibido. Publique a branch da tarefa, integre na 'aprovar' e abra PR aprovar → main."
    if not refspecs:
        br = current_branch(cwd, cdir)
        if br in PROTECTED:
            return DENY, "você está na branch principal; 'git push' enviaria direto para ela. Crie a branch da tarefa antes (modo recover)."
    return None


def check_git(sub, args, cwd, cdir):
    a = args
    flags = " ".join(x for x in a if x.startswith("-"))
    if sub == "push":
        return check_push(a, cwd, cdir)
    if sub == "reset" and "--hard" in a:
        return DENY, "git reset --hard descarta alterações sem volta. Preserve antes (scripts/snapshot.py create) e use uma alternativa não destrutiva."
    if sub == "reset" and ("--merge" in a or "--keep" in a):
        return ASK, "reset move a branch; confirme que nenhum commit ficará inacessível."
    if sub == "clean" and re.search(r"(^| )-[a-zA-Z]*f|--force", flags) and not re.search(r"(^| )-[a-zA-Z]*n|--dry-run", flags):
        return DENY, "git clean -f apaga arquivos não rastreados (podem ser trabalho de outra sessão). Use git clean -n para listar e decida com a usuária."
    if sub == "branch" and (re.search(r"(^| )-[a-zA-Z]*D", flags) or ("--delete" in a and ("--force" in a or "-f" in a))):
        return DENY, "git branch -D apaga commits não integrados. Use git branch -d (recusa se não integrado) após verificar."
    if sub == "branch" and re.search(r"(^| )-[a-zA-Z]*[mM]", flags):
        return ASK, "renomear branch muda a identidade da tarefa; confirme (nunca renomeie branch remota automaticamente)."
    if sub == "worktree" and a[:1] == ["remove"] and ("--force" in a or "-f" in a):
        return DENY, "git worktree remove --force destrói arquivos não salvos da worktree. Use scripts/worktree.py remove."
    if sub == "worktree" and a[:1] == ["prune"]:
        return ASK, "prune remove registros de worktrees ausentes (podem estar num disco desconectado); confirme."
    if sub in ("filter-branch", "filter-repo") or (sub == "reflog" and a[:1] == ["expire"]) or (sub == "gc" and "--prune=now" in a):
        return DENY, "reescrita de histórico/limpeza de objetos elimina a possibilidade de recuperação."
    if sub == "update-ref" and "-d" in a:
        return ASK, "apagar uma referência pode tornar commits inacessíveis; confirme."
    if sub == "stash" and a[:1] in (["drop"], ["clear"]):
        return DENY, "apagar stash descarta trabalho guardado. Liste com git stash list e decida com a usuária."
    if sub == "checkout" and ("--" in a and "." in a[a.index("--") + 1:] or a == ["."] or "-f" in a or "--force" in a):
        return ASK, "este checkout descarta alterações locais; confirme que elas são suas e podem ser perdidas."
    if sub == "restore" and "--staged" not in a and "-S" not in a and a:
        return ASK, "git restore sem --staged descarta alterações da pasta; confirme que elas são suas."
    if sub == "switch" and ("--discard-changes" in a or "-f" in a or "--force" in a):
        return ASK, "switch forçado descarta alterações locais; confirme."
    if sub == "rebase":
        return ASK, "rebase reescreve commits; só é seguro em commits nunca publicados. Prefira merge."
    if sub == "commit" and "--amend" in a:
        return ASK, "amend reescreve o último commit; se ele já foi publicado, não use."
    if sub == "add" and any(x in (".", "-A", "--all", ":/", "*") for x in a):
        return ASK, "git add em massa pode incluir arquivos de outras sessões ou segredos. Prefira listar os arquivos da tarefa."
    if sub == "commit" and re.search(r"(^| )-[a-zA-Z]*a", flags):
        return ASK, "commit -a inclui todas as alterações rastreadas, inclusive de outras sessões; confirme o escopo."
    if sub == "merge" and current_branch(cwd, cdir) in PROTECTED and "--abort" not in a:
        return DENY, "merge local na branch principal não é o fluxo. Integre na 'aprovar' e publique por PR."
    return None


def check_gh(toks):
    if len(toks) < 2:
        return None
    if toks[1] == "pr" and len(toks) > 2 and toks[2] == "merge":
        return ASK, "merge de PR publica na branch de destino. Exige verdict READY (release_check.py pre) e autorização explícita da usuária para este commit."
    if toks[1] == "api":
        rest = " ".join(toks[2:])
        if re.search(r"/pulls/\d+/merge", rest):
            return ASK, "merge de PR via API publica na branch de destino. Exige verdict READY e autorização explícita."
        if re.search(r"-X\s*DELETE|--method\s+DELETE", rest) and "git/refs" in rest:
            return DENY, "apagar referência remota via API é decisão da usuária."
        if re.search(r"/(rulesets|branches/[^/]+/protection)", rest) and re.search(r"-X\s*(PUT|POST|PATCH|DELETE)|--method", rest):
            return ASK, "alterar proteções do repositório muda a segurança de todos os agentes; confirme."
    if toks[1] == "repo" and len(toks) > 2 and toks[2] in ("delete", "archive"):
        return DENY, "apagar/arquivar repositório não é operação desta skill."
    return None


def decide(command: str, cwd: str = None):
    worst = None
    for seg in split_segments(command or ""):
        toks = tokens(seg)
        verdict = None
        ga = git_args(toks)
        if ga:
            verdict = check_git(ga[0], ga[1], cwd, ga[2])
        elif toks and os.path.basename(toks[0]).lower() in ("gh", "gh.exe"):
            verdict = check_gh(toks)
        if verdict and (worst is None or (verdict[0] == DENY and worst[0] != DENY)):
            worst = verdict
    return worst


def main():
    if len(sys.argv) >= 3 and sys.argv[1] == "--check":
        v = decide(sys.argv[2], os.getcwd())
        print(json.dumps({"decision": v[0] if v else "allow", "reason": v[1] if v else ""}, ensure_ascii=False))
        return
    try:
        payload = json.loads(sys.stdin.read() or "{}")
        ti = payload.get("tool_input") or {}
        cmd = ti.get("command") or ti.get("cmd") or ""
        if isinstance(cmd, list):
            cmd = " ".join(cmd)
        v = decide(cmd, payload.get("cwd") or os.getcwd())
    except Exception:
        return  # fail-open
    if v:
        sys.stdout.write(json.dumps({"hookSpecificOutput": {
            "hookEventName": "PreToolUse", "permissionDecision": v[0],
            "permissionDecisionReason": "[git-orchestrator] " + v[1]}}, ensure_ascii=False))


if __name__ == "__main__":
    main()
