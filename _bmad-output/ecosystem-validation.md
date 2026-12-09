# Validação do ecossistema de engenharia

Atualizado em 02/12/2026. Este documento separa descoberta configurada de execução real de cada harness; não afirma compatibilidade runtime sem iniciar a sessão correspondente.

## Matriz de 10 cenários

| # | Cenário | Evidência e resultado | Limite |
| --- | --- | --- | --- |
| 1 | Recuperar o contexto após nova sessão | `AGENTS.md` direciona para `_bmad-output/README.md` e `current-state.md`; backlog é único e tem próximo passo identificado. | Ainda não foi feito um handoff em sessão nova. |
| 2 | BMAD reconhecer o monorepo brownfield e Solaris | Usuário confirmou `repo_topology=monorepo` e `design_system=src/styles.css`; `setup.py --status` retorna `current=true`, versões Core Tools/Method 7.1.0 e sem questões/duplicatas. | A checagem remota de atualização do módulo Method foi interrompida por WinError 10054; a cópia instalada está current no setup local. |
| 3 | Roteamento local por tipo de tarefa | `$pescaoferta-engineering` define rotas para audit, plano, build, fix, test, review, release, retomada e handoff; `quick_validate.py` reportou `Skill is valid!`. | A rota não foi invocada em uma nova sessão agente. |
| 4 | Descobrir skills compartilhadas no Claude Code | `bun run sync:agent-skills` foi executado duas vezes e reportou 57 skills em cada execução; `.claude/skills` é pasta real no Windows. | Cópia completa, não symlink; editar somente `.agents/skills/`. |
| 5 | Detectar deriva entre a fonte e o espelho Claude | `bun run check:agent-skills` passou: 57 skills, SHA-256 idêntico em todos os arquivos. | Prova conteúdo local, não runtime de uma sessão Claude. |
| 6 | Descoberta pelo Codex | `.agents/skills/` e `AGENTS.md` são os caminhos documentados; versões locais observadas: Codex CLI 0.167.2 e Bun 1.4.5. | Nenhuma sessão nova foi aberta para testar ativação por prompt. |
| 7 | Descoberta pelo Antigravity | Caminho `.agents/skills/` está documentado; CLI `agy` 1.2.14 foi detectada. | Nenhuma sessão UI/browser do Antigravity foi aberta; compatibilidade runtime segue não testada. |
| 8 | Continuar uma feature sem inventar dados ou duplicar planejamento | `_bmad-output/specs/ECO-P0-01-catalog/` consome o PRD e backlog existentes, cita o contrato real do manifesto e está bloqueada por decisões de conteúdo. | Nenhum item real foi fornecido; não se gerou SQL comercial. |
| 9 | Auditar segurança sem tocar produção | Advisor Supabase e consultas SQL read-only mostraram RLS, grants extras do catálogo, funções `SECURITY DEFINER` e configuração de senha vazada; migration local foi preparada. | Nenhuma escrita, migration, teste transacional, chamada REST autenticada ou exploração foi executada. |
| 10 | Respeitar os limites de execução e handoff | Regras em `AGENTS.md`, `CLAUDE.md` e skill central proíbem auto-commit/push/deploy/migration sem autorização; não houve alteração de credencial nem conta externa. | Sem publicação nem sessão externa real. |

## Validação executada

- `python C:\Users\Usuário\.codex\skills\.system\skill-creator\scripts\quick_validate.py .agents/skills/pescaoferta-engineering` — passou.
- BMAD `setup.py --status` — `current=true`, sem problemas nem perguntas pendentes; consulta de atualização do Method não respondeu na rede.
- `bun run sync:agent-skills` — executado duas vezes; 57 bundles espelhados nas duas.
- `bun run check:agent-skills` — passou, hashes SHA-256 idênticos.
- `graphify update .` — passou após as mudanças em código; grafo com 7.011 nós e 16.875 relações, sem etapa de modelo.
- Links locais em Markdown — passou: 22 arquivos Markdown, nenhum destino local ausente.
- `bunx tsc --noEmit` — passou após instalar dependências do lockfile congelado; o lockfile permaneceu intacto.
- `bun run lint` — passou após ignorar `.claude/**`, espelho gerado; `.agents/**` já era ignorado.
- `bunx vitest run` — 14 arquivos, 75 testes passaram.
- `bun run build` — client e SSR Netlify passaram novamente depois do ajuste de `loading`.
- `bun run test:visual` — rodada completa 94/94; depois do ajuste no hero, 34 testes direcionados passaram em desktop, mobile e extremos.
- `bun run catalog:check` — bloqueado: `Catálogo não configurado`; faltam `VITE_SUPABASE_URL` e uma chave pública neste processo. Nenhum segredo foi procurado ou copiado.

## Versões observadas

- Bun 1.4.5; Node.js v24.18.0; uv 0.13.9.
- Codex CLI 0.167.2; Claude Code 2.1.332; Antigravity CLI `agy` 1.2.14; Graphify 0.9.125.
- Playwright e Vitest estão nas versões do `bun.lock`; nenhuma dependência de projeto foi atualizada nesta missão.

## Interpretação

Os arquivos ficam disponíveis para os três harnesses documentados, mas apenas o espelho e a skill central foram verificados estruturalmente nesta sessão. A ativação em uma nova sessão Claude, Codex ou Antigravity e a jornada browser real exigem uma execução do próprio harness. Um check local verde não muda os bloqueios P0 do MVP.
