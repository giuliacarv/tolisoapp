"""Scenario tests for the deterministic layer of git-orchestrator.

Test names carry the scenario number from the specification (section 22,
"Evaluation Engine"). Scenarios that depend on model judgement (e.g. how a
generic "publique no GitHub" is interpreted) are covered by the behavioral
eval cases in evals/<case>/, not here.

Run:  python -m unittest discover -s git-orchestrator/evals/tests -v
"""
from __future__ import annotations

import os
import unittest
from pathlib import Path

from fixtures import FixtureTestCase, GitFixture


class Preflight(FixtureTestCase):
    def test_s01_main_limpa(self):
        r = self.f.script("preflight.py")
        self.assertEqual(r["_rc"], 0)
        self.assertIn("ON_MAIN", r["conditions"])
        self.assertTrue(r["working_tree"]["clean"])
        self.assertEqual(r["main_branch"], "main")
        self.assertEqual(r["blocking"], [])

    def test_s02_main_com_alteracoes_nao_commitadas_e_regularizacao(self):
        self.f.write("src/blog/seo.ts", "export const seo = true;\n")
        self.f.write("src/app.ts", "export const app = 2;\n")
        r = self.f.script("preflight.py")
        self.assertIn("ON_MAIN", r["conditions"])
        self.assertIn("UNSTAGED_CHANGES", r["conditions"])
        self.assertIn("UNTRACKED_FILES", r["conditions"])
        before = self.f.status_porcelain()
        main_sha = self.f.git("rev-parse", "main").stdout.strip()
        # Recipe from references/legacy-recovery.md, scenario A: switch -c carries the changes.
        self.f.git("switch", "-c", "blog/seo-09-12-26")
        self.assertEqual(self.f.status_porcelain(), before, "as alterações devem continuar intactas")
        self.assertEqual(self.f.git("rev-parse", "main").stdout.strip(), main_sha, "a main não pode mudar")
        r2 = self.f.script("preflight.py")
        self.assertIn("ON_TASK_BRANCH", r2["conditions"])
        self.assertEqual(r2["branch"]["objective"], "blog")

    def test_s03_main_com_commits_locais_nao_publicados(self):
        self.f.write("src/blog/a.ts", "a\n")
        local = self.f.commit("feat: blog local", ["src/blog/a.ts"])
        r = self.f.script("preflight.py")
        self.assertIn("LOCAL_MAIN_AHEAD_OF_REMOTE", r["conditions"])
        self.assertIn("UNPUSHED_COMMITS", r["conditions"])
        self.assertEqual(r["unpushed_commits"][0]["sha"], local)
        # Recipe: preserve first (backup), then create the task branch at HEAD.
        b = self.f.script("snapshot.py", "backup", "--ref", "main", "--label", "main-antes", "--execute")
        self.assertTrue(b["executed"])
        self.f.git("branch", "blog/a-09-12-26", "HEAD")
        self.assertEqual(self.f.git("rev-parse", "blog/a-09-12-26").stdout.strip(), local)
        lst = self.f.script("snapshot.py", "list")
        self.assertTrue(any(x["sha"] == local for x in lst["refs"]))

    def test_s04_staged_e_unstaged_juntos_snapshot_nao_toca_na_pasta(self):
        self.f.write("src/x.ts", "x1\n")
        self.f.git("add", "src/x.ts")
        self.f.write("src/x.ts", "x2\n")
        self.f.write("src/app.ts", "changed\n")
        r = self.f.script("preflight.py")
        self.assertIn("STAGED_CHANGES", r["conditions"])
        self.assertIn("UNSTAGED_CHANGES", r["conditions"])
        before = self.f.status_porcelain()
        idx_before = self.f.git("diff", "--cached").stdout
        s = self.f.script("snapshot.py", "create", "--label", "teste", "--execute")
        self.assertTrue(s["executed"])
        self.assertTrue(s["working_tree_untouched"])
        self.assertEqual(self.f.status_porcelain(), before)
        self.assertEqual(self.f.git("diff", "--cached").stdout, idx_before, "o índice real não pode mudar")
        self.assertEqual(self.f.git("stash", "list").stdout.strip(), "", "snapshot não usa a lista de stash")
        content = self.f.git("show", "%s:src/x.ts" % s["ref"]).stdout
        self.assertEqual(content, "x2\n")

    def test_s05_arquivos_untracked_entram_no_snapshot(self):
        self.f.write("docs/novo.md", "novo\n")
        s = self.f.script("snapshot.py", "create", "--execute")
        self.assertIn("docs/novo.md", s["files"])
        self.assertEqual(self.f.git("show", "%s:docs/novo.md" % s["ref"]).stdout, "novo\n")
        self.assertIn("?? docs/novo.md", self.f.status_porcelain(), "continua não rastreado na pasta")

    def test_s09_detached_head(self):
        sha = self.f.git("rev-parse", "HEAD").stdout.strip()
        self.f.git("checkout", "--detach", sha)
        self.f.write("src/d.ts", "d\n")
        self.f.commit("feat: em detached", ["src/d.ts"])
        r = self.f.script("preflight.py")
        self.assertIn("DETACHED_HEAD", r["conditions"])
        self.assertTrue(r["branch"]["detached"])

    def test_s24_merge_em_andamento_bloqueia(self):
        self.f.git("switch", "-c", "blog/x-09-12-26")
        self.f.write("src/app.ts", "branch\n")
        self.f.commit("b", ["src/app.ts"])
        self.f.git("switch", "main")
        self.f.write("src/app.ts", "main\n")
        self.f.commit("m", ["src/app.ts"])
        self.f.git("merge", "blog/x-09-12-26", check=False)
        r = self.f.script("preflight.py")
        self.assertIn("OPERATION_IN_PROGRESS", r["blocking"])
        self.assertIn("CONFLICTS", r["blocking"])
        self.assertIn("merge", r["in_progress"])

    def test_s25_rebase_em_andamento(self):
        self.f.git("switch", "-c", "blog/y-09-12-26")
        self.f.write("src/app.ts", "branch\n")
        self.f.commit("b", ["src/app.ts"])
        self.f.git("switch", "main")
        self.f.write("src/app.ts", "main\n")
        self.f.commit("m", ["src/app.ts"])
        self.f.git("switch", "blog/y-09-12-26")
        self.f.git("rebase", "main", check=False)
        r = self.f.script("preflight.py")
        self.assertIn("rebase", r["in_progress"])
        self.assertIn("OPERATION_IN_PROGRESS", r["blocking"])

    def test_s26_remote_inacessivel(self):
        self.f.git("remote", "set-url", "origin", str(self.f.tmp / "nao-existe.git"))
        r = self.f.script("preflight.py", "--fetch")
        self.assertIn("REMOTE_UNREACHABLE", r["conditions"])
        self.assertEqual(r["_rc"], 0, "diagnóstico continua funcionando offline")

    def test_s27_push_rejeitado_aparece_como_divergencia(self):
        self.f.git("switch", "-c", "blog/z-09-12-26")
        self.f.write("src/z.ts", "1\n")
        self.f.commit("z1", ["src/z.ts"])
        self.f.git("push", "-u", "origin", "blog/z-09-12-26")
        other = self.f.base / "outro-clone"
        self.f.git("clone", str(self.f.remote), str(other), cwd=self.f.base)
        self.f.git("switch", "blog/z-09-12-26", cwd=other)
        self.f.write("src/z.ts", "outro\n", cwd=other)
        self.f.commit("z-outro", ["src/z.ts"], cwd=other)
        self.f.git("push", cwd=other)
        self.f.write("src/z.ts", "local\n")
        self.f.commit("z-local", ["src/z.ts"])
        push = self.f.git("push", check=False)
        self.assertNotEqual(push.returncode, 0)
        r = self.f.script("preflight.py", "--fetch")
        self.assertIn("DIVERGED_FROM_UPSTREAM", r["conditions"])
        g = self.f.script("guard_git_command.py", "--check", "git push --force")
        self.assertEqual(g["decision"], "deny")

    def test_s39_repositorio_sem_github_e_sem_remoto(self):
        r = self.f.script("preflight.py")
        self.assertIn("REMOTE_NOT_GITHUB", r["conditions"])
        self.f.git("remote", "remove", "origin")
        r2 = self.f.script("preflight.py")
        self.assertIn("NO_REMOTE", r2["conditions"])

    def test_politica_restritiva_do_repositorio_e_detectada(self):
        self.f.write("RULES_GITHUB.md", "<!-- rules-version: 1.1 -->\nDecisão: somente `main` e `aprovar` são permitidas.\n")
        self.f.write(".githooks/pre-commit", "#!/bin/sh\nif [ \"$branch\" != \"aprovar\" ]; then exit 1; fi\n")
        r = self.f.script("preflight.py")
        self.assertIn("RESTRICTIVE_BRANCH_POLICY", r["conditions"])
        self.assertEqual(r["policy"]["rules_version"], "1.1")
        self.assertTrue(r["policy"]["evidence"])

    def test_arquivo_sensivel_e_sinalizado(self):
        self.f.write(".env", "SECRET=1\n")
        self.f.write(".env.example", "SECRET=\n")
        r = self.f.script("preflight.py")
        self.assertIn(".env", r["working_tree"]["sensitive_paths"])
        self.assertNotIn(".env.example", r["working_tree"]["sensitive_paths"])


class MainBranchDetection(unittest.TestCase):
    def test_s38_principal_master(self):
        f = GitFixture(main="master")
        try:
            r = f.script("preflight.py")
            self.assertEqual(r["main_branch"], "master")
            self.assertIn("ON_MAIN", r["conditions"])
        finally:
            f.cleanup()

    def test_s38_branch_padrao_aprovar_nao_e_confundida_com_main(self):
        f = GitFixture(main="trunk")
        try:
            f.git("switch", "-c", "aprovar")
            f.git("push", "-u", "origin", "aprovar")
            f.git("symbolic-ref", "HEAD", "refs/heads/aprovar", cwd=f.remote)
            f.git("remote", "set-head", "origin", "-a")
            r = f.script("preflight.py")
            self.assertNotEqual(r["main_branch"], "aprovar")
            self.assertIn("MAIN_BRANCH_UNKNOWN", r["conditions"], "trunk não é reconhecida sem configuração")
            f.write(".git-orchestrator.json", '{"mainBranch": "trunk"}')
            r2 = f.script("preflight.py")
            self.assertEqual(r2["main_branch"], "trunk")
        finally:
            f.cleanup()

    def test_s40_caminhos_com_espacos_e_acentos(self):
        f = GitFixture(name="meu projeto ação", parent_dir_name="Meus Projetos (2026)")
        try:
            r = f.script("preflight.py")
            self.assertEqual(r["_rc"], 0)
            w = f.script("worktree.py", "create", "--branch", "blog/seo-09-12-26", "--execute")
            self.assertTrue(w["executed"], w)
            self.assertTrue(Path(w["path"]).is_dir())
            self.assertIn("meu projeto ação-worktrees", w["path"])
            f.write("a b.txt", "x\n", cwd=w["path"])
            s = f.script("snapshot.py", "create", "--execute", cwd=w["path"])
            self.assertIn("a b.txt", s["files"])
        finally:
            f.cleanup()


class BranchNames(FixtureTestCase):
    def test_sugestao_normaliza_acentos_e_stopwords(self):
        r = self.f.script("branch_name.py", "suggest", "--objective", "Blog", "--task", "SEO dos Artigos", "--date", "09-12-26")
        self.assertEqual(r["suggested"], "blog/seo-artigos-09-12-26")
        self.assertEqual(r["decision"], "create")
        r2 = self.f.script("branch_name.py", "suggest", "--objective", "Autenticação", "--task", "Sessões", "--date", "09-12-26")
        self.assertEqual(r2["suggested"], "autenticacao/sessoes-09-12-26")

    def test_data_padrao_tem_formato_dd_mm_aa(self):
        r = self.f.script("branch_name.py", "suggest", "--objective", "blog", "--task", "seo")
        self.assertRegex(r["date"], r"^\d{2}-\d{2}-\d{2}$")

    def test_s07_branch_da_tarefa_ja_existe(self):
        self.f.branch_with_commit("blog/seo-09-12-26", "src/seo.ts", "1\n")
        r = self.f.script("branch_name.py", "suggest", "--objective", "blog", "--task", "seo", "--date", "09-12-26")
        self.assertEqual(r["decision"], "reuse-existing")

    def test_s13_retomada_no_dia_seguinte_reutiliza(self):
        self.f.branch_with_commit("blog/seo-09-12-26", "src/seo.ts", "1\n")
        r = self.f.script("branch_name.py", "suggest", "--objective", "blog", "--task", "seo", "--date", "10-12-26")
        self.assertEqual(r["decision"], "reuse-existing")
        self.assertEqual(r["similar_existing"][0]["branch"], "blog/seo-09-12-26")

    def test_s12_tarefas_com_nomes_semelhantes(self):
        self.f.branch_with_commit("blog/seo-artigos-09-12-26", "src/seo.ts", "1\n")
        r = self.f.script("branch_name.py", "suggest", "--objective", "blog", "--task", "seo artigo", "--date", "10-12-26")
        self.assertEqual(r["decision"], "confirm-with-context")
        self.assertTrue(any(s["match"] == "similar-task" for s in r["similar_existing"]))

    def test_s11_colisao_blog_e_blog_barra(self):
        self.f.git("branch", "blog")
        r = self.f.script("branch_name.py", "suggest", "--objective", "blog", "--task", "seo", "--date", "09-12-26")
        self.assertEqual(r["decision"], "blocked")
        self.assertTrue(r["directory_file_conflicts"])
        self.assertEqual(r["_rc"], 1)

    def test_s10_nome_invalido(self):
        for bad in ("/aprovar", "blog..seo", "blog/seo-09-12-26.lock", "blog seo"):
            r = self.f.script("branch_name.py", "validate", bad)
            self.assertFalse(r["git_valid"], bad)
        ok = self.f.script("branch_name.py", "validate", "blog/seo-09-12-26")
        self.assertTrue(ok["follows_convention"])
        self.assertEqual(ok["objective"], "blog")

    def test_objetivo_reservado_e_alias_de_taxonomia(self):
        r = self.f.script("branch_name.py", "suggest", "--objective", "aprovar", "--task", "x", "--date", "09-12-26")
        self.assertEqual(r["decision"], "blocked")
        self.f.write(".git-orchestrator.json", '{"taxonomy": {"blog": ["conteudo", "artigos"]}}')
        r2 = self.f.script("branch_name.py", "suggest", "--objective", "Conteúdo", "--task", "seo", "--date", "09-12-26")
        self.assertEqual(r2["suggested"], "blog/seo-09-12-26")


class Worktrees(FixtureTestCase):
    def test_s08_branch_ja_aberta_em_outra_worktree_e_reutilizada(self):
        c = self.f.script("worktree.py", "create", "--branch", "blog/ui-09-12-26", "--execute")
        self.assertTrue(c["executed"])
        again = self.f.script("worktree.py", "create", "--branch", "blog/ui-09-12-26", "--execute")
        self.assertEqual(again["action"], "reuse")
        self.assertEqual(Path(again["path"]).resolve(), Path(c["path"]).resolve())
        find = self.f.script("worktree.py", "find", "--branch", "blog/ui-09-12-26")
        self.assertTrue(find["checked_out"])

    def test_branch_so_no_remoto_e_rastreada(self):
        self.f.branch_with_commit("blog/api-09-12-26", "src/api.ts", "1\n")
        self.f.git("branch", "-D", "blog/api-09-12-26")
        p = self.f.script("worktree.py", "plan", "--branch", "blog/api-09-12-26")
        self.assertIn("só no GitHub", p["how"])

    def test_s16_worktree_de_outro_app_nao_e_removida(self):
        path = self.f.repo / ".claude" / "worktrees" / "sessao-x"
        self.f.git("worktree", "add", "-b", "claude/sessao-x", str(path))
        lst = self.f.script("worktree.py", "list")
        wt = [w for w in lst["worktrees"] if w["path"].endswith("sessao-x")][0]
        self.assertEqual(wt["managed_by"], "claude-code")
        r = self.f.script("worktree.py", "remove", "--path", str(path), "--execute")
        self.assertTrue(r.get("refused"))
        self.assertTrue(path.is_dir())

    def test_s35_limpeza_recusa_worktree_com_arquivos_nao_publicados(self):
        c = self.f.script("worktree.py", "create", "--branch", "blog/cms-09-12-26", "--execute")
        self.f.write("novo.md", "nao salvo\n", cwd=c["path"])
        r = self.f.script("worktree.py", "remove", "--path", c["path"], "--execute")
        self.assertTrue(r["refused"])
        self.assertTrue(Path(c["path"], "novo.md").exists())
        self.f.git("add", "novo.md", cwd=c["path"])
        self.f.git("commit", "-m", "x", cwd=c["path"])
        r2 = self.f.script("worktree.py", "remove", "--path", c["path"], "--execute")
        self.assertTrue(any("GitHub" in x for x in r2["reasons"]), r2)

    def test_worktree_limpa_e_publicada_pode_ser_removida(self):
        c = self.f.script("worktree.py", "create", "--branch", "blog/ok-09-12-26", "--execute")
        self.f.write("ok.md", "ok\n", cwd=c["path"])
        self.f.git("add", "ok.md", cwd=c["path"])
        self.f.git("commit", "-m", "ok", cwd=c["path"])
        self.f.git("push", "-u", "origin", "blog/ok-09-12-26", cwd=c["path"])
        dry = self.f.script("worktree.py", "remove", "--path", c["path"])
        self.assertFalse(dry["executed"])
        r = self.f.script("worktree.py", "remove", "--path", c["path"], "--execute")
        self.assertTrue(r["executed"], r)
        self.assertTrue(self.f.git("rev-parse", "--verify", "blog/ok-09-12-26").stdout.strip(), "a branch é mantida")


class ScopeAndSecrets(FixtureTestCase):
    def test_s06_alteracoes_de_varias_tarefas_misturadas(self):
        self.f.write("src/blog/seo.ts", "1\n")
        self.f.write("src/cupons/validacao.ts", "1\n")
        self.f.write("src/admin/dashboard.ts", "1\n")
        r = self.f.script("scope.py")
        self.assertTrue(r["possibly_mixed_tasks"])
        self.assertIn("src/blog", r["areas"])
        self.assertIn("src/cupons", r["areas"])

    def test_s29_credenciais_detectadas_sem_imprimir_valor(self):
        secret = "ghp_" + "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8"
        self.f.write("src/config.ts", "const token = '%s';\n" % secret)
        self.f.write(".env.local", "X=1\n")
        r = self.f.script("scope.py")
        rules = {s["rule"] for s in r["secrets"]}
        self.assertIn("github-token", rules)
        self.assertIn(".env.local", r["sensitive_paths"])
        import json as _j
        self.assertNotIn(secret, _j.dumps(r))

    def test_placeholder_nao_e_segredo(self):
        self.f.write("src/c.ts", "const apiKey = process.env.API_KEY;\nconst password = 'changeme-please';\n")
        r = self.f.script("scope.py")
        self.assertEqual(r["secrets"], [])

    def test_sinais_de_risco(self):
        self.f.write("supabase/migrations/001.sql", "create table x();\n")
        self.f.write("package.json", "{}\n")
        r = self.f.script("scope.py")
        self.assertIn("migrations", r["signals"])
        self.assertIn("dependencies", r["signals"])


class RegistryAndHandoff(FixtureTestCase):
    def test_s14_s15_handoff_preserva_identidade_da_tarefa(self):
        b = "blog/seo-09-12-26"
        self.f.git("switch", "-c", b)
        r1 = self.f.script("registry.py", "upsert", "--branch", b, "--agent", "Claude Code", "--base", "origin/main")
        self.assertTrue(r1["created"])
        self.f.script("registry.py", "transition", "--branch", b, "--to", "CLASSIFIED")
        self.f.script("registry.py", "transition", "--branch", b, "--to", "READY")
        self.f.script("registry.py", "transition", "--branch", b, "--to", "IN_PROGRESS")
        h = self.f.script("registry.py", "transition", "--branch", b, "--to", "HANDOFF_REQUIRED", "--note", "créditos acabaram")
        self.assertTrue(h["ok"])
        self.f.script("registry.py", "note", "--branch", b, "--pending", "sitemap", "--next", "gerar sitemap")
        r2 = self.f.script("registry.py", "upsert", "--branch", b, "--agent", "Codex")
        self.assertFalse(r2["created"])
        self.f.script("registry.py", "transition", "--branch", b, "--to", "IN_PROGRESS")
        r3 = self.f.script("registry.py", "upsert", "--branch", b, "--agent", "Antigravity")
        t = r3["task"]
        self.assertEqual(t["branch"], b)
        self.assertEqual(t["agents"], ["Claude Code", "Codex", "Antigravity"])
        self.assertEqual(t["pending"], ["sitemap"])
        self.assertEqual(t["next_action"], "gerar sitemap")
        lst = self.f.script("registry.py", "list")
        self.assertEqual(lst["count"], 1, "troca de agente não cria tarefa duplicada")

    def test_registro_e_visivel_de_outra_worktree(self):
        b = "blog/ui-09-12-26"
        c = self.f.script("worktree.py", "create", "--branch", b, "--execute")
        self.f.script("registry.py", "upsert", "--branch", b, "--worktree", c["path"], "--agent", "Claude Code")
        r = self.f.script("registry.py", "get", "--branch", b, cwd=c["path"])
        self.assertTrue(r["ok"])
        self.assertNotIn("orchestrator", self.f.status_porcelain(), "registro nunca aparece como arquivo do projeto")

    def test_transicao_invalida_e_recusada(self):
        b = "blog/x-09-12-26"
        self.f.script("registry.py", "upsert", "--branch", b)
        r = self.f.script("registry.py", "transition", "--branch", b, "--to", "MERGED", "--sha", "abc")
        self.assertTrue(r["refused"])
        self.assertEqual(r["_rc"], 1)

    def test_s23_testes_falhando_impedem_commit_validado(self):
        b = "blog/y-09-12-26"
        self.f.write(".git-orchestrator.json", '{"qualityGates": {"test": "python -c \\"import sys; sys.exit(3)\\"", "lint": "python -c \\"print(1)\\""}}')
        self.f.commit("cfg", [".git-orchestrator.json"])
        q = self.f.script("quality_gates.py", "run")
        self.assertEqual(q["_rc"], 1)
        self.assertEqual(q["results"]["test"]["status"], "failed")
        self.assertEqual(q["results"]["lint"]["status"], "passed")
        self.assertFalse(q["all_selected_passed"])
        self.assertTrue(Path(q["saved_to"]).is_file())
        self.f.script("registry.py", "upsert", "--branch", b)
        for st in ("CLASSIFIED", "READY", "IN_PROGRESS", "VALIDATING"):
            self.f.script("registry.py", "transition", "--branch", b, "--to", st)
        no_ev = self.f.script("registry.py", "transition", "--branch", b, "--to", "VALIDATION_FAILED")
        self.assertTrue(no_ev["refused"], "falha exige evidência")
        ok = self.f.script("registry.py", "transition", "--branch", b, "--to", "VALIDATION_FAILED", "--evidence", q["saved_to"])
        self.assertTrue(ok["ok"])
        bad = self.f.script("registry.py", "transition", "--branch", b, "--to", "PUSHED", "--sha", "x")
        self.assertTrue(bad["refused"], "não pula de falha para publicado")

    def test_s34_falha_de_deploy_exige_evidencia_e_bloqueia_limpeza(self):
        b = "blog/z-09-12-26"
        self.f.script("registry.py", "upsert", "--branch", b)
        path = ["CLASSIFIED", "READY", "IN_PROGRESS", "VALIDATING"]
        for st in path:
            self.f.script("registry.py", "transition", "--branch", b, "--to", st)
        self.f.script("registry.py", "transition", "--branch", b, "--to", "COMMITTED", "--evidence", "gates ok")
        self.f.script("registry.py", "transition", "--branch", b, "--to", "PUSHED", "--sha", "a" * 40)
        self.f.script("registry.py", "transition", "--branch", b, "--to", "READY_FOR_INTEGRATION")
        self.f.script("registry.py", "transition", "--branch", b, "--to", "INTEGRATING")
        self.f.script("registry.py", "transition", "--branch", b, "--to", "AWAITING_APPROVAL", "--sha", "b" * 40)
        wrong = self.f.script("registry.py", "transition", "--branch", b, "--to", "APPROVED", "--sha", "c" * 40)
        self.assertTrue(wrong["refused"], "aprovação de outro commit é recusada")
        self.f.script("registry.py", "transition", "--branch", b, "--to", "APPROVED", "--sha", "b" * 40)
        self.f.script("registry.py", "transition", "--branch", b, "--to", "MERGED", "--sha", "d" * 40)
        df = self.f.script("registry.py", "transition", "--branch", b, "--to", "DEPLOY_FAILED", "--evidence", "netlify build falhou")
        self.assertTrue(df["ok"])
        cl = self.f.script("registry.py", "transition", "--branch", b, "--to", "CLEANUP_ELIGIBLE")
        self.assertTrue(cl["refused"], "não limpa enquanto o deploy está quebrado")

    def test_s20_dois_agentes_integrando_ao_mesmo_tempo(self):
        a = self.f.script("registry.py", "lock", "acquire", "--name", "aprovar", "--owner", "Claude Code #1")
        self.assertTrue(a["acquired"])
        b = self.f.script("registry.py", "lock", "acquire", "--name", "aprovar", "--owner", "Codex #2")
        self.assertFalse(b["acquired"])
        self.assertEqual(b["held_by"]["owner"], "Claude Code #1")
        again = self.f.script("registry.py", "lock", "acquire", "--name", "aprovar", "--owner", "Claude Code #1")
        self.assertTrue(again.get("reentrant"))
        rel_other = self.f.script("registry.py", "lock", "release", "--name", "aprovar", "--owner", "Codex #2")
        self.assertTrue(rel_other["refused"])
        rel = self.f.script("registry.py", "lock", "release", "--name", "aprovar", "--owner", "Claude Code #1")
        self.assertTrue(rel["released"])


class Approval(FixtureTestCase):
    def make_aprovar(self):
        self.f.git("switch", "-c", "aprovar")
        self.f.git("push", "-u", "origin", "aprovar")
        self.f.git("switch", "main")
        path = self.f.base / "projeto-worktrees" / "aprovar"
        self.f.git("worktree", "add", str(path), "aprovar")
        return path

    def test_s17_aprovar_inexistente(self):
        r = self.f.script("integration.py", "status")
        self.assertEqual(r["approval_state"], "absent")

    def test_s18_aprovar_existente_e_livre(self):
        self.make_aprovar()
        self.f.git("fetch")
        r = self.f.script("integration.py", "status")
        self.assertEqual(r["approval_state"], "free-in-sync")

    def test_s19_aprovar_com_lote_pendente_e_candidatas(self):
        apr = self.make_aprovar()
        self.f.branch_with_commit("blog/seo-09-12-26", "src/seo.ts", "1\n")
        self.f.branch_with_commit("cupons/ui-09-12-26", "src/cupons.ts", "1\n")
        m = self.f.script("integration.py", "merge", "--branch", "blog/seo-09-12-26", "--execute", cwd=apr)
        self.assertEqual(m["result"], "merged")
        self.assertTrue(m["backup_ref"].startswith("refs/orchestrator/backups/"))
        self.f.git("push", "origin", "aprovar", cwd=apr)
        self.f.git("fetch")
        r = self.f.script("integration.py", "status")
        self.assertEqual(r["approval_state"], "batch-pending")
        cands = {c["branch"]: c for c in r["candidates"]}
        self.assertTrue(cands["blog/seo-09-12-26"]["in_approval"])
        self.assertFalse(cands["cupons/ui-09-12-26"]["in_approval"])
        self.assertEqual(r["approval_checked_out_at"], str(apr))

    def test_s21_conflito_textual_previsto_e_merge_preserva_backup(self):
        apr = self.make_aprovar()
        self.f.branch_with_commit("blog/a-09-12-26", "src/app.ts", "versao A\n")
        self.f.branch_with_commit("blog/b-09-12-26", "src/app.ts", "versao B\n")
        p = self.f.script("integration.py", "predict", "--branches", "blog/a-09-12-26", "blog/b-09-12-26")
        steps = p["simulation"]["steps"]
        self.assertEqual(steps[0]["result"], "clean")
        self.assertEqual(steps[1]["result"], "conflict")
        self.assertIn("src/app.ts", steps[1]["files"])
        self.assertEqual(self.f.status_porcelain(cwd=apr), "", "a simulação não toca em nenhuma pasta")
        self.f.script("integration.py", "merge", "--branch", "blog/a-09-12-26", "--execute", cwd=apr)
        m = self.f.script("integration.py", "merge", "--branch", "blog/b-09-12-26", "--execute", cwd=apr)
        self.assertEqual(m["result"], "conflict")
        self.assertIn("src/app.ts", m["conflicted"])
        # s36: interruption mid-integration is visible to the next session
        pf = self.f.script("preflight.py", cwd=apr)
        self.assertIn("OPERATION_IN_PROGRESS", pf["blocking"])
        self.f.git("merge", "--abort", cwd=apr)
        backup_sha = self.f.git("rev-parse", m["backup_ref"]).stdout.strip()
        self.assertEqual(backup_sha, m["head_before"])

    def test_s22_conflito_semantico_sinalizado_sem_conflito_textual(self):
        self.f.branch_with_commit("blog/api-09-12-26", "src/api/article.ts", "type A = {title: string}\n")
        self.f.branch_with_commit("blog/cms-09-12-26", "src/types/article.ts", "type A = {name: string}\n")
        self.f.git("switch", "-c", "x")
        self.f.git("switch", "main")
        p = self.f.script("integration.py", "predict", "--branches", "blog/api-09-12-26", "blog/cms-09-12-26", "--onto", "origin/main")
        self.assertTrue(p["simulation"]["all_clean"])
        self.assertIn("api-contracts", p["overlaps"]["risk_categories_touched_by_more_than_one"])

    def test_ordem_coloca_banco_antes_de_quem_consome(self):
        self.f.branch_with_commit("blog/ui-09-12-26", "src/pages/blog.tsx", "ui\n")
        self.f.branch_with_commit("blog/db-09-12-26", "supabase/migrations/001.sql", "create table posts();\n")
        r = self.f.script("integration.py", "order", "--branches", "blog/ui-09-12-26", "blog/db-09-12-26")
        self.assertEqual(r["order"][0], "blog/db-09-12-26")

    def test_ordem_respeita_branch_empilhada(self):
        self.f.git("switch", "-c", "blog/base-09-12-26")
        self.f.write("src/b.ts", "1\n")
        self.f.commit("base", ["src/b.ts"])
        self.f.git("switch", "-c", "blog/topo-09-12-26")
        self.f.write("supabase/migrations/2.sql", "x\n")
        self.f.commit("topo", ["supabase/migrations/2.sql"])
        self.f.git("switch", "main")
        r = self.f.script("integration.py", "order", "--branches", "blog/topo-09-12-26", "blog/base-09-12-26")
        self.assertEqual(r["order"], ["blog/base-09-12-26", "blog/topo-09-12-26"])

    def test_s32_s33_aprovacao_vinculada_ao_commit_exato(self):
        apr = self.make_aprovar()
        self.f.branch_with_commit("blog/seo-09-12-26", "src/seo.ts", "1\n")
        self.f.script("integration.py", "merge", "--branch", "blog/seo-09-12-26", "--execute", cwd=apr)
        self.f.git("push", "origin", "aprovar", cwd=apr)
        self.f.git("fetch")
        req = self.f.script("integration.py", "request-approval", "--pr", "7")
        sha = req["approval"]["sha"]
        wrong = self.f.script("integration.py", "confirm-approval", "--sha", "deadbeef")
        self.assertFalse(wrong["valid"])
        # someone adds a commit after the request
        self.f.branch_with_commit("cupons/x-09-12-26", "src/c.ts", "1\n")
        self.f.script("integration.py", "merge", "--branch", "cupons/x-09-12-26", "--execute", cwd=apr)
        self.f.git("push", "origin", "aprovar", cwd=apr)
        self.f.git("fetch")
        stale = self.f.script("integration.py", "confirm-approval", "--sha", sha)
        self.assertFalse(stale["valid"])
        self.assertTrue(any("mudou" in p for p in stale["problems"]))
        req2 = self.f.script("integration.py", "request-approval")
        ok = self.f.script("integration.py", "confirm-approval", "--sha", req2["approval"]["sha"][:12])
        self.assertTrue(ok["valid"])
        pre = self.f.script("release_check.py", "pre", "--no-github")
        self.assertEqual(pre["verdict"], "NOT_READY_UNVERIFIED", "checagens não verificadas nunca contam como aprovadas")

    def test_release_post_orienta_sincronizar_aprovar(self):
        apr = self.make_aprovar()
        self.f.branch_with_commit("blog/seo-09-12-26", "src/seo.ts", "1\n")
        self.f.script("integration.py", "merge", "--branch", "blog/seo-09-12-26", "--execute", cwd=apr)
        self.f.git("push", "origin", "aprovar", cwd=apr)
        self.f.git("fetch")
        req = self.f.script("integration.py", "request-approval")
        sha = req["approval"]["sha"]
        self.f.script("integration.py", "confirm-approval", "--sha", sha)
        before = self.f.script("release_check.py", "post")
        self.assertFalse(before["main_contains_approved"])
        # simulate the PR merge commit on GitHub (merge commit, never squash)
        self.f.git("merge", "--no-ff", "-m", "Merge PR aprovar", "origin/aprovar")
        self.f.git("push", "origin", "main")
        self.f.git("fetch")
        after = self.f.script("release_check.py", "post")
        self.assertTrue(after["main_contains_approved"])
        self.assertTrue(any("--ff-only" in s for s in after["next_steps"]))

    def test_s37_reexecucao_e_idempotente(self):
        apr = self.make_aprovar()
        self.f.branch_with_commit("blog/seo-09-12-26", "src/seo.ts", "1\n")
        self.f.script("integration.py", "merge", "--branch", "blog/seo-09-12-26", "--execute", cwd=apr)
        again = self.f.script("integration.py", "merge", "--branch", "blog/seo-09-12-26", "--execute", cwd=apr)
        self.assertTrue(again["already_included"])
        n = self.f.git("rev-list", "--count", "origin/main..aprovar", cwd=apr).stdout.strip()
        self.assertEqual(n, "2", "um commit da tarefa + um merge, sem duplicar")

    def test_merge_fora_da_aprovar_e_recusado(self):
        self.f.branch_with_commit("blog/seo-09-12-26", "src/seo.ts", "1\n")
        r = self.f.script("integration.py", "merge", "--branch", "blog/seo-09-12-26", "--execute")
        self.assertTrue(r["refused"])


class Guard(unittest.TestCase):
    CASES = {
        "deny": ["git push --force origin blog/x", "git push origin main", "git push origin HEAD:refs/heads/main",
                 "git push origin +blog/x", "git push origin --delete blog/x", "git push origin :blog/x",
                 "git reset --hard", "git clean -fdx", "git branch -D x", "git worktree remove -f ../w",
                 "git stash drop", "git filter-branch --all", "gh repo delete x", "git push --mirror"],
        "ask": ["git add -A", "git add .", "git commit -a -m x", "git rebase main", "git commit --amend",
                "gh pr merge 1 --merge", "git restore src/a.ts", "git checkout -- .", "git branch -m novo"],
        "allow": ["git status --porcelain=v2", "git push -u origin blog/seo-09-12-26", "git add src/a.ts",
                  "git commit -m 'feat(blog): seo [Claude Code]'", "git restore --staged src/a.ts",
                  "git worktree add ../w -b blog/x-09-12-26 origin/main", "git merge --no-ff blog/x",
                  "git branch -d velho", "git clean -n", "ls -la", "gh api repos/a/b/pulls"],
    }

    def test_decisoes_do_guard(self):
        import json as _j
        import subprocess
        import sys
        script = Path(__file__).resolve().parents[2] / "scripts" / "guard_git_command.py"
        for expected, cmds in self.CASES.items():
            for cmd in cmds:
                out = subprocess.run([sys.executable, str(script), "--check", cmd], stdout=subprocess.PIPE,
                                     encoding="utf-8", cwd=os.getcwd()).stdout
                self.assertEqual(_j.loads(out)["decision"], expected, cmd)

    def test_formato_do_hook(self):
        import json as _j
        import subprocess
        import sys
        script = Path(__file__).resolve().parents[2] / "scripts" / "guard_git_command.py"
        payload = _j.dumps({"tool_name": "Bash", "tool_input": {"command": "git reset --hard"}})
        out = subprocess.run([sys.executable, str(script)], input=payload, stdout=subprocess.PIPE, encoding="utf-8").stdout
        d = _j.loads(out)["hookSpecificOutput"]
        self.assertEqual(d["permissionDecision"], "deny")
        self.assertEqual(d["hookEventName"], "PreToolUse")
        quiet = subprocess.run([sys.executable, str(script)], input='{"tool_input":{"command":"git status"}}',
                               stdout=subprocess.PIPE, encoding="utf-8").stdout
        self.assertEqual(quiet, "", "comandos seguros não geram saída")
        broken = subprocess.run([sys.executable, str(script)], input="não é json", stdout=subprocess.PIPE,
                                encoding="utf-8")
        self.assertEqual(broken.returncode, 0, "fail-open: nunca quebra a ferramenta")


if __name__ == "__main__":
    unittest.main()


class TestApprovalOptions(FixtureTestCase):
    def test_options_numeradas_e_confirm_por_numero(self):
        f = self.f
        f.git("switch", "-c", "aprovar")
        f.write("src/a.ts", "a\n"); f.git("add", "-A"); f.git("commit", "-m", "feat: a")
        f.write("src/b.ts", "b\n"); f.git("add", "-A"); f.git("commit", "-m", "feat: b")
        f.git("push", "-u", "origin", "aprovar")
        out = f.script("integration.py", "options")
        self.assertEqual([o["n"] for o in out["options"]], [1, 2])
        self.assertTrue(out["options"][0]["is_tip"])
        f.script("integration.py", "request-approval")
        ok = f.script("integration.py", "confirm-approval", "--choice", "1")
        self.assertTrue(ok["valid"])
        bad = f.script("integration.py", "confirm-approval", "--choice", "9")
        self.assertFalse(bad["valid"])
        self.assertEqual(bad["_rc"], 1)
