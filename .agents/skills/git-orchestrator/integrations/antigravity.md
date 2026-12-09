# Antigravity

## Instalação
Global: `~/.gemini/config/skills/git-orchestrator/` (ou `~/.gemini/antigravity/skills/`,
conforme a versão). Por projeto: `.agents/skills/git-orchestrator/`. Confirme o caminho na
documentação da sua versão; o formato SKILL.md é o mesmo.

## Instruções
Use `assets/adoption/AGENTS.snippet.md` no arquivo de regras do projeto (AGENTS.md/GEMINI.md).

## Limites
Sem hook de PreToolUse garantido, a proteção vem de: instruções + hooks Git + rulesets do
GitHub. A skill continua rodando o preflight e recusando operações proibidas por conta própria.
