# Quality gates

## Princípio
Validação proporcional ao risco, com evidência registrada por commit. Nunca invente resultado:
se não rodou, diga "não executado" e por quê. Não edite teste, desative regra de lint nem
reduza cobertura para "passar".

## Como rodar
- `quality_gates.py detect`: lista o que o projeto oferece (config `.git-orchestrator.json` →
  scripts do `package.json` com o gerenciador do lockfile → vitest/jest → tsc → pytest/ruff/mypy →
  Makefile → Cargo → Go) e os workflows de CI. O que não existe aparece em `not_available`.
- `quality_gates.py run [--only lint,typecheck,test,build] [--include-slow]`: executa com
  timeout (900 s por gate), grava `<git-common-dir>/orchestrator/gates/<sha>.json` com
  `tree_dirty`. Código de saída 1 se algum não passou.
- Estados: `passed`, `failed`, `timeout`, `not_available`, `skipped`.

## Proporcionalidade
| Mudança | Mínimo |
|---|---|
| Docs, comentários | nenhum (conferir links/markdown) |
| Texto/CSS/layout simples | lint + build |
| Lógica, componentes, rotas | lint + typecheck + testes + build |
| Auth, pagamentos, dados, migrations, CI, dependências, contratos | tudo acima + e2e (se houver) + revisão manual dos arquivos de risco |
| Integração na `aprovar` | tudo, no resultado do merge, mais regressão de funcionalidades anteriores |

`scope.py` → `signals` indica as categorias de risco do diff.

## Evidência
Uma validação vale para o commit exato (`gates/<sha>.json`). Commit novo invalida. Em
`COMMITTED`/`VALIDATION_FAILED` registre `--evidence "<comando → resultado>"`. Árvore suja
(`tree_dirty: true`) não vale como evidência do commit.

## Falhas
1. Leia o erro inteiro; classifique: causada pela mudança, pré-existente (confirme rodando na
   base numa worktree limpa da main) ou ambiente (dependência, variável).
2. Corrija a causa. Pré-existente: documente, não esconda, e pergunte se bloqueia.
3. Sem como validar (sem testes, sem credenciais): diga explicitamente e indique a conferência
   manual necessária. O relatório deve separar "passou", "falhou", "não executado".
4. Nunca rode migrations ou testes que toquem produção para "validar".
