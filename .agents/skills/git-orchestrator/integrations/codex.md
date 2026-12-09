# Codex

## Instalação
Copie `git-orchestrator/` para `~/.agents/skills/git-orchestrator/` (global) ou `.agents/skills/`
no repositório. Alternativa: `~/.codex/skills/` conforme a versão instalada. Confirme o caminho
na documentação da sua versão.

## Instruções
Cole `assets/adoption/AGENTS.snippet.md` no `AGENTS.md` do projeto.

## Hook
Mescle `assets/adoption/codex-hooks.snippet.json` na configuração de hooks do Codex
(mesmo formato de entrada/saída JSON do guard). Sem hook, o Codex segue só as instruções:
o bloqueio real depende então dos hooks Git (`assets/adoption/githooks/`) e dos rulesets.

## Worktrees
Worktrees do Codex (`~/.codex/worktrees/...`) são de outra ferramenta: reutilize, não remova.
