# Claude Code

## Instalação
Global (todas as pastas): copie a pasta `git-orchestrator/` para `~/.claude/skills/git-orchestrator/`
(Windows: `%USERPROFILE%\.claude\skills\git-orchestrator\`). Por projeto: `.claude/skills/git-orchestrator/`.
Os scripts exigem Python 3.8+ (só biblioteca padrão). No Windows use `python` ou `py -3`.

## Hook de segurança (opcional, recomendado)
Mescle `assets/adoption/claude-settings.snippet.json` ao `~/.claude/settings.json` (ou ao
`.claude/settings.json` do projeto). Teste: `python scripts/guard_git_command.py --check "git push --force"`.
A skill nunca altera settings por conta própria.

## Worktrees
Claude Code pode criar worktrees em `.claude/worktrees/`. Trate-as como de outra ferramenta:
reutilize, não remova (o `worktree.py` recusa sem `--allow-foreign`). Em sessão na nuvem, a
branch `claude/...` designada é o ponto de trabalho (references/legacy-recovery.md, cenário G).
