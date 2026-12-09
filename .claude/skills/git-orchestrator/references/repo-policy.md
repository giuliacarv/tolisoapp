# Repositórios com política própria

## Regra
As regras do repositório (RULES_GITHUB.md, AGENTS.md, CLAUDE.md, hooks, rulesets) vencem os
padrões desta skill quando forem mais restritivas. A skill detecta e informa; não contorna.

## Detecção
`preflight.py` → `policy` e a condição `RESTRICTIVE_BRANCH_POLICY` quando encontra: padrões
restritivos de nome de branch em RULES_GITHUB/AGENTS/CLAUDE, hooks que só aceitam a `aprovar`,
rulesets que impedem criar branches fora de um padrão (`creation` + `~ALL`).

## Modo de compatibilidade
1. Mostre à usuária qual regra entra em conflito com `objetivo/tarefa-DD-MM-AA`.
2. Enquanto a regra vigorar: trabalhe com o que ela permite (ex.: só `aprovar` e branches
   `claude/*` designadas pela plataforma), mantenha o registro de tarefas local, e use
   mensagens de commit e notas de handoff para carregar o contexto da tarefa.
3. Nunca desative hook, ruleset ou proteção para criar a branch; proponha a migração.

## Plano de migração (v1.1 → v2)
Entregue como proposta, sem executar no repositório sem autorização:
1. Atualizar o texto de regras com `assets/adoption/RULES_GITHUB.v2.md` (e snippets de
   AGENTS/CLAUDE).
2. Ajustar o ruleset de criação de branch para permitir `refs/heads/*/*-[0-9][0-9]-[0-9][0-9]-[0-9][0-9]`,
   `aprovar` e as branches de plataforma (`claude/*`, `codex/*`) enquanto existirem
   (`assets/adoption/rulesets/`).
3. Instalar hooks Git (`assets/adoption/githooks/`: pre-commit e pre-push que bloqueiam a main,
   exclusão e não-fast-forward em main/aprovar) e o hook do agente (`integrations/`).
4. Regularizar o legado com `legacy-recovery.md` (snapshots, backups, classificação de branches).
5. Esvaziar a `aprovar` pendente pelo fluxo normal antes de mudar regras.
6. Rever a política de merge do PR: merge commit (ver `release.md`).
