# EconomizAI — contexto canônico do MVP

Este diretório é a única fonte de verdade para escopo, inventário, backlog, evidências e retomada do MVP. BMAD organiza produto e decisões; DZHNG orienta as especificações executáveis e a comprovação. As skills não mantêm outro PRD ou quadro de tarefas.

## Ordem de leitura

1. [Estado atual](current-state.md) para recuperar branch, evidências, bloqueios e próxima ação.
2. [PRD do MVP](prd-mvp.md) para produto, limites e requisitos identificados.
3. [Inventário funcional](feature-inventory.md) para estados comprovados por funcionalidade.
4. [Backlog](backlog.md) para prioridade e trabalho operacional; este é o único backlog.
5. [Matriz de testes](test-matrix.md), [arquitetura](architecture.md) e [checklist de lançamento](release-checklist.md) conforme a tarefa.
6. [Auditoria](audit-results.md), [decisões](decisions.md), [inventário de skills](skills-inventory.md), [validação do ecossistema](ecosystem-validation.md), [avisos de licenças](third-party-notices/README.md) e [spec ECO-P0-01](specs/ECO-P0-01-catalog/README.md) quando relevantes.
7. [Plano de cadastro, login e painel do usuário](plano-conta-usuario.md) para a proposta de Auth, homologação e persistência vinculada a ECO-P0-02, ECO-P0-03, ECO-P1-01 e ECO-P1-02.

## Fonte e atualização

- Produto: documentação e código existentes, com requisitos identificados como REQ-* no PRD.
- Código: branch e worktree reportados em current-state.md; alterações locais existentes são preservadas.
- Dados comerciais e segurança: evidências remotas de somente leitura; não presumir que contagem administrativa prove acesso público.
- Status: VALIDADA exige prova; IMPLEMENTADA significa código sem jornada suficiente; PARCIAL, SIMULADA, AUSENTE, COM DEFEITO, BLOQUEADA e FORA DO MVP seguem o vocabulário do inventário.
- Toda conclusão deve apontar o comando, consulta, teste ou documento que a sustenta. Datas e resultados antigos permanecem identificados como históricos.
- Ao fechar uma tarefa, atualize a linha correspondente do backlog, current-state.md e a evidência adequada. Não copie um backlog para outra ferramenta.

## Regra de retomada

Leia current-state.md, confirme Git sem limpar a árvore e siga a próxima tarefa desbloqueada. Se uma dependência externa bloquear um item, registre exatamente o que falta e continue apenas o trabalho independente que já está autorizado. Nenhum documento concede autorização para publicação, alteração de conta, migration ou escrita em produção.

## Estado desta consolidação

O projeto é brownfield: React 19, TanStack Start/Router/Query, Vite, Tailwind 4, Bun, Supabase independente, Netlify e Design System Solaris. A configuração e os gates de engenharia desta missão passaram nesta branch; o produto continua bloqueado por fonte comercial e aprovações externas. A árvore segue sem commit ou push.
