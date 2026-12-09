# Fontes e decisões de adaptação

## Fontes
- Anthropic: skill-creator e documentação de Agent Skills (frontmatter, progressive disclosure,
  scripts/references/assets, avaliações com e sem a skill).
- Agent Skills (agentskills.io): formato aberto de skills, usado por Claude Code, Codex e Antigravity.
- Superpowers (MIT): ideias sobre git worktrees isoladas, verificação antes de concluir, planos.
- gstack (MIT): ideias de checklists e gates por tipo de mudança.
- Documentação do Git (worktree, merge-tree, update-ref, check-ref-format, status porcelain v2)
  e do GitHub (REST API de pulls/merge com `sha`, rulesets, branch protection).
- Documentação de hooks do Claude Code e do Codex (PreToolUse).

Nenhum trecho foi copiado: as ideias foram reescritas para este fluxo.

## Decisões de adaptação
- Nome `aprovar` fixo e `main` só por PR com aprovação vinculada ao SHA.
- Merge commit (não squash) para a `aprovar` continuar ancestral da main.
- Estado local em `<git-common-dir>/orchestrator/` (não vai para o repositório, vale para todas
  as worktrees); contexto compartilhado entre máquinas via nota `.orchestrator/handoff/`.
- Scripts em Python stdlib, para rodar no Windows sem dependências.
- Hook fail-open (nunca trava o agente por defeito do próprio hook) com deny/ask.
- Sem `--force` em nenhum script; exclusões só por lista autorizada.
