"""Shared helpers for the git-orchestrator scripts.

Design rules (apply to every script in this folder):
- Python standard library only, 3.9+, works on Windows, macOS and Linux.
- Git is always called with an argument list (never through a shell), with
  LC_ALL=C and structured formats (porcelain v2, -z) so parsing does not depend
  on the operating system language.
- Inspection is the default. Anything that changes the repository requires an
  explicit --execute flag in the calling script.
- Output is JSON on stdout (machine-readable). Human hints go in the JSON too,
  never as free text mixed into stdout.
"""
from __future__ import annotations

import datetime as _dt
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

APPROVAL_BRANCH = "aprovar"
DEFAULT_TIMEZONE = "America/Sao_Paulo"
CONFIG_FILE = ".git-orchestrator.json"
TASK_BRANCH_RE = re.compile(
    r"^(?P<objective>[a-z0-9]+(?:-[a-z0-9]+)*)/(?P<task>[a-z0-9]+(?:-[a-z0-9]+)*?)-(?P<date>\d{2}-\d{2}-\d{2})$"
)
RESERVED_NAMES = {"main", "master", APPROVAL_BRANCH, "head", "develop", "staging"}

DEFAULT_CONFIG: Dict[str, Any] = {
    "mainBranch": None,  # None = autodetect
    "remote": "origin",
    "timezone": DEFAULT_TIMEZONE,
    "worktreeRoot": "../{repo}-worktrees",
    "taxonomy": {},
    "qualityGates": {},
    "deploy": {},
    "mergeMethod": "merge",
}


class GitError(RuntimeError):
    pass


# ---------------------------------------------------------------------------
# Process helpers
# ---------------------------------------------------------------------------

def _env() -> Dict[str, str]:
    env = dict(os.environ)
    env["LC_ALL"] = "C"
    env["LANG"] = "C"
    env["GIT_TERMINAL_PROMPT"] = "0"
    env.setdefault("GIT_OPTIONAL_LOCKS", "0")
    return env


def run(cmd: List[str], cwd: Optional[str] = None, timeout: int = 120,
        env: Optional[Dict[str, str]] = None, input_text: Optional[str] = None) -> Tuple[int, str, str]:
    """Run a command without a shell. Returns (returncode, stdout, stderr)."""
    try:
        proc = subprocess.run(
            cmd, cwd=cwd, env=env or _env(), input=input_text,
            stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            timeout=timeout, encoding="utf-8", errors="replace",
        )
        return proc.returncode, proc.stdout, proc.stderr
    except FileNotFoundError as exc:
        return 127, "", str(exc)
    except subprocess.TimeoutExpired:
        return 124, "", "timeout after %ss" % timeout


def git(args: List[str], cwd: Optional[str] = None, timeout: int = 120,
        env: Optional[Dict[str, str]] = None, input_text: Optional[str] = None) -> Tuple[int, str, str]:
    base = ["git", "-c", "core.quotepath=off", "-c", "color.ui=never"]
    return run(base + list(args), cwd=cwd, timeout=timeout, env=env, input_text=input_text)


def git_ok(args: List[str], cwd: Optional[str] = None, **kw) -> str:
    rc, out, err = git(args, cwd=cwd, **kw)
    if rc != 0:
        raise GitError("git %s failed (%s): %s" % (" ".join(args), rc, err.strip()))
    return out


def git_line(args: List[str], cwd: Optional[str] = None) -> Optional[str]:
    rc, out, _ = git(args, cwd=cwd)
    if rc != 0:
        return None
    out = out.strip()
    return out or None


# ---------------------------------------------------------------------------
# Repository discovery
# ---------------------------------------------------------------------------

def repo_root(cwd: Optional[str] = None) -> Optional[str]:
    return git_line(["rev-parse", "--show-toplevel"], cwd)


def _abs_git_path(value: Optional[str], cwd: Optional[str]) -> Optional[str]:
    if not value:
        return None
    p = Path(value)
    if not p.is_absolute():
        p = Path(cwd or os.getcwd()) / p
    return str(p.resolve())


def git_dir(cwd: Optional[str] = None) -> Optional[str]:
    return _abs_git_path(git_line(["rev-parse", "--git-dir"], cwd), cwd)


def common_dir(cwd: Optional[str] = None) -> Optional[str]:
    return _abs_git_path(git_line(["rev-parse", "--git-common-dir"], cwd), cwd)


def orchestrator_dir(cwd: Optional[str] = None, create: bool = False) -> Path:
    """Machine-local state shared by every worktree of this clone.

    Lives inside the git common dir, so it is never committed, never pushed and
    is visible from the main checkout and from every linked worktree.
    """
    cd = common_dir(cwd)
    if not cd:
        raise GitError("not inside a git repository")
    path = Path(cd) / "orchestrator"
    if create:
        path.mkdir(parents=True, exist_ok=True)
    return path


def current_branch(cwd: Optional[str] = None) -> Optional[str]:
    return git_line(["symbolic-ref", "--quiet", "--short", "HEAD"], cwd)


def head_sha(cwd: Optional[str] = None) -> Optional[str]:
    return git_line(["rev-parse", "--verify", "--quiet", "HEAD"], cwd)


def ref_exists(ref: str, cwd: Optional[str] = None) -> bool:
    rc, _, _ = git(["rev-parse", "--verify", "--quiet", ref + "^{commit}"], cwd)
    return rc == 0


def rev(ref: str, cwd: Optional[str] = None) -> Optional[str]:
    return git_line(["rev-parse", "--verify", "--quiet", ref + "^{commit}"], cwd)


def is_ancestor(a: str, b: str, cwd: Optional[str] = None) -> bool:
    rc, _, _ = git(["merge-base", "--is-ancestor", a, b], cwd)
    return rc == 0


def count_range(spec: str, cwd: Optional[str] = None) -> Optional[int]:
    out = git_line(["rev-list", "--count", spec], cwd)
    return int(out) if out and out.isdigit() else None


def log_range(spec: str, cwd: Optional[str] = None, limit: int = 50) -> List[Dict[str, str]]:
    rc, out, _ = git(["log", "--format=%H%x1f%an%x1f%aI%x1f%s%x1e", "-n", str(limit), spec], cwd)
    if rc != 0:
        return []
    items = []
    for rec in out.split("\x1e"):
        rec = rec.strip("\n")
        if not rec:
            continue
        parts = rec.split("\x1f")
        if len(parts) == 4:
            items.append({"sha": parts[0], "author": parts[1], "date": parts[2], "subject": parts[3]})
    return items


def remotes(cwd: Optional[str] = None) -> List[Dict[str, str]]:
    rc, out, _ = git(["remote", "-v"], cwd)
    seen = {}
    if rc == 0:
        for line in out.splitlines():
            parts = line.split()
            if len(parts) >= 2 and parts[0] not in seen:
                seen[parts[0]] = parts[1]
    return [{"name": k, "url": _redact_url(v)} for k, v in seen.items()]


def _redact_url(url: str) -> str:
    # Never echo credentials embedded in remote URLs.
    return re.sub(r"//[^/@]+@", "//***@", url)


def parse_github(url: str) -> Optional[Dict[str, str]]:
    m = re.search(r"github\.com[:/]+([^/]+)/([^/]+?)(?:\.git)?/?$", url)
    if not m:
        return None
    return {"owner": m.group(1), "repo": m.group(2)}


# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

def load_config(cwd: Optional[str] = None) -> Dict[str, Any]:
    cfg = json.loads(json.dumps(DEFAULT_CONFIG))
    root = repo_root(cwd)
    sources = []
    if root:
        f = Path(root) / CONFIG_FILE
        if f.is_file():
            try:
                data = json.loads(f.read_text(encoding="utf-8"))
                if isinstance(data, dict):
                    cfg.update(data)
                    sources.append(str(f))
            except (ValueError, OSError) as exc:
                cfg["_config_error"] = "%s: %s" % (f, exc)
    cfg["_sources"] = sources
    return cfg


def detect_main_branch(cwd: Optional[str] = None, cfg: Optional[Dict[str, Any]] = None) -> Optional[str]:
    """Find the production branch.

    origin/HEAD is consulted last on purpose: some repositories use `aprovar`
    as the GitHub default branch, and that must never be mistaken for main.
    """
    cfg = cfg or load_config(cwd)
    remote = cfg.get("remote") or "origin"
    if cfg.get("mainBranch"):
        return cfg["mainBranch"]
    for name in ("main", "master"):
        if ref_exists("refs/heads/" + name, cwd) or ref_exists("refs/remotes/%s/%s" % (remote, name), cwd):
            return name
    head = git_line(["symbolic-ref", "--quiet", "--short", "refs/remotes/%s/HEAD" % remote], cwd)
    if head and "/" in head:
        name = head.split("/", 1)[1]
        if name != APPROVAL_BRANCH:
            return name
    return None


# ---------------------------------------------------------------------------
# Parsers for structured git output
# ---------------------------------------------------------------------------

def status(cwd: Optional[str] = None, untracked: str = "all") -> Dict[str, Any]:
    """Parse `git status --porcelain=v2 -z --branch --show-stash`."""
    rc, out, err = git(["status", "--porcelain=v2", "-z", "--branch", "--show-stash",
                        "--untracked-files=" + untracked], cwd)
    if rc != 0:
        raise GitError("git status failed: " + err.strip())
    res: Dict[str, Any] = {
        "oid": None, "head": None, "upstream": None, "ahead": None, "behind": None,
        "stash": 0, "staged": [], "unstaged": [], "untracked": [], "conflicted": [],
        "renamed": [],
    }
    fields = out.split("\0")
    i = 0
    while i < len(fields):
        f = fields[i]
        i += 1
        if not f:
            continue
        if f.startswith("# "):
            parts = f[2:].split(" ")
            key = parts[0]
            if key == "branch.oid":
                res["oid"] = None if parts[1] == "(initial)" else parts[1]
            elif key == "branch.head":
                res["head"] = None if parts[1] == "(detached)" else parts[1]
            elif key == "branch.upstream":
                res["upstream"] = parts[1]
            elif key == "branch.ab":
                res["ahead"] = int(parts[1].lstrip("+"))
                res["behind"] = int(parts[2].lstrip("-"))
            elif key == "stash":
                res["stash"] = int(parts[1])
            continue
        kind = f[0]
        if kind == "1":
            parts = f.split(" ", 8)
            xy, path = parts[1], parts[8]
            _classify(res, xy, path)
        elif kind == "2":
            parts = f.split(" ", 9)
            xy, path = parts[1], parts[9]
            orig = fields[i] if i < len(fields) else ""
            i += 1
            res["renamed"].append({"from": orig, "to": path})
            _classify(res, xy, path)
        elif kind == "u":
            parts = f.split(" ", 10)
            res["conflicted"].append(parts[10])
        elif kind == "?":
            res["untracked"].append(f[2:])
    res["clean"] = not (res["staged"] or res["unstaged"] or res["untracked"] or res["conflicted"])
    return res


def _classify(res: Dict[str, Any], xy: str, path: str) -> None:
    if xy[0] != ".":
        res["staged"].append(path)
    if xy[1] != ".":
        res["unstaged"].append(path)


def worktrees(cwd: Optional[str] = None) -> List[Dict[str, Any]]:
    """Parse `git worktree list --porcelain -z`."""
    rc, out, err = git(["worktree", "list", "--porcelain", "-z"], cwd)
    if rc != 0:
        raise GitError("git worktree list failed: " + err.strip())
    items: List[Dict[str, Any]] = []
    cur: Dict[str, Any] = {}
    for field in out.split("\0"):
        if field == "":
            if cur:
                items.append(cur)
                cur = {}
            continue
        key, _, value = field.partition(" ")
        if key == "worktree":
            cur = {"path": value, "head": None, "branch": None, "detached": False,
                   "bare": False, "locked": None, "prunable": None}
        elif key == "HEAD":
            cur["head"] = value
        elif key == "branch":
            cur["branch"] = value[len("refs/heads/"):] if value.startswith("refs/heads/") else value
        elif key == "detached":
            cur["detached"] = True
        elif key == "bare":
            cur["bare"] = True
        elif key == "locked":
            cur["locked"] = value or "locked"
        elif key == "prunable":
            cur["prunable"] = value or "prunable"
    if cur:
        items.append(cur)
    for idx, wt in enumerate(items):
        wt["primary"] = idx == 0
        wt["managed_by"] = guess_manager(wt["path"], primary=idx == 0)
    return items


def guess_manager(path: str, primary: bool = False) -> str:
    """Best-effort guess of which tool created a worktree, from its path."""
    if primary:
        return "primary-checkout"
    p = path.replace("\\", "/").lower()
    if "/.claude/worktrees/" in p or "/.claude-worktrees/" in p:
        return "claude-code"
    if "/.codex/" in p or "/codex/worktrees" in p or "codex_home" in p:
        return "codex"
    if "/.gemini/" in p or "antigravity" in p or "/.agy/" in p:
        return "antigravity"
    if "-worktrees/" in p:
        return "git-orchestrator"
    if "/.worktrees/" in p or "/worktrees/" in p:
        return "superpowers-or-manual"
    return "unknown"


def in_progress_operations(cwd: Optional[str] = None) -> List[str]:
    gd = git_dir(cwd)
    if not gd:
        return []
    g = Path(gd)
    ops = []
    checks = [
        ("merge", "MERGE_HEAD"), ("cherry-pick", "CHERRY_PICK_HEAD"),
        ("revert", "REVERT_HEAD"), ("bisect", "BISECT_LOG"),
        ("rebase", "rebase-merge"), ("rebase", "rebase-apply"),
    ]
    for name, marker in checks:
        if (g / marker).exists() and name not in ops:
            ops.append(name)
    return ops


def list_branches(cwd: Optional[str] = None, remote: str = "origin") -> Dict[str, List[Dict[str, Any]]]:
    fmt = "%(refname)%00%(objectname)%00%(committerdate:iso-strict)%00%(upstream:short)%00%(upstream:track)"
    rc, out, _ = git(["for-each-ref", "--format=" + fmt, "refs/heads", "refs/remotes/" + remote], cwd)
    local, rem = [], []
    if rc == 0:
        for line in out.splitlines():
            parts = line.split("\0")
            if len(parts) < 5:
                continue
            ref, sha, date, upstream, track = parts[:5]
            if ref.startswith("refs/heads/"):
                local.append({"name": ref[11:], "sha": sha, "date": date,
                              "upstream": upstream or None, "track": track or None})
            else:
                name = ref[len("refs/remotes/%s/" % remote):]
                if name == "HEAD":
                    continue
                rem.append({"name": name, "sha": sha, "date": date})
    return {"local": local, "remote": rem}


# ---------------------------------------------------------------------------
# Time, slugs, persistence
# ---------------------------------------------------------------------------

def now_local(tz_name: str = DEFAULT_TIMEZONE) -> _dt.datetime:
    """Current time in the configured zone.

    Windows Python often lacks the IANA database (no `tzdata` package). Brazil
    has had no daylight saving time since 2019, so a fixed UTC-03:00 offset is
    an exact fallback for America/Sao_Paulo.
    """
    try:
        from zoneinfo import ZoneInfo  # type: ignore
        return _dt.datetime.now(ZoneInfo(tz_name))
    except Exception:
        if tz_name in ("America/Sao_Paulo", "Brazil/East"):
            return _dt.datetime.now(_dt.timezone(_dt.timedelta(hours=-3)))
        return _dt.datetime.now().astimezone()


def date_tag(tz_name: str = DEFAULT_TIMEZONE) -> str:
    return now_local(tz_name).strftime("%d-%m-%y")


def iso_now(tz_name: str = DEFAULT_TIMEZONE) -> str:
    return now_local(tz_name).replace(microsecond=0).isoformat()


def write_json_atomic(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix=".tmp-", dir=str(path.parent))
    with os.fdopen(fd, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    os.replace(tmp, str(path))


def read_json(path: Path, default: Any = None) -> Any:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def emit(obj: Any, code: int = 0) -> None:
    """Print JSON and exit. Exit code 0 = ok, 1 = check failed / refused, 2 = usage or environment error."""
    sys.stdout.write(json.dumps(obj, ensure_ascii=False, indent=2) + "\n")
    sys.stdout.flush()
    sys.exit(code)


def ensure_utf8_stdout() -> None:
    try:
        sys.stdout.reconfigure(encoding="utf-8")  # type: ignore[attr-defined]
    except Exception:
        pass


SENSITIVE_NAME_RE = re.compile(
    r"(^|/)(\.env(\.[^/]*)?|.*\.pem|.*\.key|.*\.p12|.*\.pfx|id_rsa[^/]*|id_ed25519[^/]*|"
    r"credentials(\.json)?|service[-_]account[^/]*\.json|.*\.keystore|secrets?\.(json|ya?ml|toml))$",
    re.IGNORECASE,
)
SAFE_ENV_EXAMPLE_RE = re.compile(r"(^|/)\.env\.(example|sample|template|dist)$", re.IGNORECASE)


def is_sensitive_path(path: str) -> bool:
    p = path.replace("\\", "/")
    if SAFE_ENV_EXAMPLE_RE.search(p):
        return False
    return bool(SENSITIVE_NAME_RE.search(p))
