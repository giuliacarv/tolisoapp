"""Disposable repositories for testing the git-orchestrator scripts.

Every fixture lives in its own temporary directory with:
  remote.git/   bare repository playing the role of GitHub
  <name>/       clone (the user's local folder)
A private global git config is used so the user's own settings never leak in.
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parents[2] / "scripts"


class GitFixture:
    def __init__(self, name: str = "projeto", main: str = "main", parent_dir_name: str = "Projetos"):
        self.tmp = Path(tempfile.mkdtemp(prefix="orch-test-"))
        self.base = self.tmp / parent_dir_name
        self.base.mkdir(parents=True)
        cfg = self.tmp / "gitconfig"
        cfg.write_text("[user]\n\tname = Teste\n\temail = teste@example.com\n[init]\n\tdefaultBranch = %s\n"
                       "[advice]\n\tdetachedHead = false\n[protocol \"file\"]\n\tallow = always\n" % main, encoding="utf-8")
        self.env = dict(os.environ)
        self.env.update({"GIT_CONFIG_GLOBAL": str(cfg), "GIT_CONFIG_NOSYSTEM": "1", "LC_ALL": "C",
                         "HOME": str(self.tmp)})
        self.remote = self.base / "remote.git"
        self.sh(["git", "init", "--bare", "-b", main, str(self.remote)], cwd=self.base)
        self.repo = self.base / name
        self.sh(["git", "clone", str(self.remote), str(self.repo)], cwd=self.base)
        self.main = main
        self.write("README.md", "# projeto\n")
        self.write("src/app.ts", "export const app = 1;\n")
        self.commit("chore: inicial", ["README.md", "src/app.ts"])
        self.git("push", "-u", "origin", main)

    # -- helpers -------------------------------------------------------------
    def sh(self, cmd, cwd=None, check=True):
        p = subprocess.run(cmd, cwd=str(cwd or self.repo), env=self.env, stdout=subprocess.PIPE,
                           stderr=subprocess.PIPE, encoding="utf-8")
        if check and p.returncode != 0:
            raise AssertionError("command failed: %s\n%s\n%s" % (cmd, p.stdout, p.stderr))
        return p

    def git(self, *args, cwd=None, check=True):
        return self.sh(["git"] + list(args), cwd=cwd, check=check)

    def write(self, rel, text, cwd=None):
        p = Path(cwd or self.repo) / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text, encoding="utf-8")
        return p

    def commit(self, msg, files=None, cwd=None):
        if files:
            self.git("add", "--", *files, cwd=cwd)
        else:
            self.git("add", "-A", cwd=cwd)
        self.git("commit", "-m", msg, cwd=cwd)
        return self.git("rev-parse", "HEAD", cwd=cwd).stdout.strip()

    def branch_with_commit(self, name, rel, text, base=None, push=True):
        self.git("switch", "-c", name, base or self.main)
        self.write(rel, text)
        sha = self.commit("feat: %s" % name, [rel])
        if push:
            self.git("push", "-u", "origin", name)
        self.git("switch", self.main)
        return sha

    def script(self, name, *args, cwd=None, stdin=None):
        p = subprocess.run([sys.executable, str(SCRIPTS / name)] + list(args), cwd=str(cwd or self.repo),
                           env=self.env, input=stdin, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                           encoding="utf-8")
        try:
            data = json.loads(p.stdout) if p.stdout.strip() else {}
        except ValueError:
            raise AssertionError("non-JSON output from %s %s:\n%s\n%s" % (name, args, p.stdout, p.stderr))
        data["_rc"] = p.returncode
        data["_stderr"] = p.stderr
        return data

    def status_porcelain(self, cwd=None):
        return self.git("status", "--porcelain=v1", "-uall", cwd=cwd).stdout

    def cleanup(self):
        shutil.rmtree(self.tmp, ignore_errors=True)


class FixtureTestCase(unittest.TestCase):
    fixture_kwargs: dict = {}

    def setUp(self):
        self.f = GitFixture(**self.fixture_kwargs)

    def tearDown(self):
        self.f.cleanup()
