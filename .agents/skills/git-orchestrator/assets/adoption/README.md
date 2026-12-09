# Kit de adoção

Nada aqui é aplicado automaticamente. Copie o que a responsável aprovar.

- `RULES_GITHUB.v2.md`, `AGENTS.snippet.md`, `CLAUDE.snippet.md`: texto de regras.
- `githooks/`: `git config core.hooksPath .githooks` (copie a pasta para o repositório).
- `rulesets/`: JSON para importar em Settings → Rules → Rulesets (revise antes).
- `claude-settings.snippet.json` / `codex-hooks.snippet.json`: hook que bloqueia comandos destrutivos; mescle ao settings, sem substituir hooks existentes.
