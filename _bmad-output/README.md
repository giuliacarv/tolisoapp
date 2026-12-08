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
8. [Especificação da exclusão autogerenciada de conta](specs/ECO-P0-02-account-deletion.md) para o OTP de confirmação, retenção e verificação.
9. [Minuta interna de retenção e exclusão](../docs/legal/politica-retencao-e-exclusao-minuta.md), material de apoio não aprovado para publicação; reconciliar com ECO-P0-04.

## Fonte e atualização

Planejamento em 07/12/2026: [cinco métodos de cadastro afiliado pelo /admin](specs/ECO-P1-04-admin/product-intake/README.md), extensão de ECO-P1-04 com oito fatias: fontes, base/manual, URL, CSV, execução durável, feed, API e homologação. Awin e Mercado Livre são candidatos prioritários à prova de acesso, conforme pedido de menor barreira; aprovação e capacidades ainda não comprovadas. Um registro preparatório local de evidências foi adicionado a Configurações; não testa conexão nem executa operação remota.

Rechecagem de 07/12: a equipe Netlify autorizada contém `toliso-economizai` com deploy pronto, mas sem branch/commit de origem; a migration de leitura usada pelo bootstrap do `/admin` também consta como aplicada no Supabase. A sessão autenticada do owner, a jornada manual remota, a fonte comercial e a revisão jurídica continuam pendentes; veja `current-state.md` e o backlog.

Rechecagem local de `/admin/ia` em 07/12/2026: provedor cloud sem modo/tarifa verificados é tratado como pago pendente; o modo automático prioriza local, faixa gratuita declarada e pago com preço configurado. Chamadas sem tarifa falham antes de reservar ou chamar o provedor. TypeScript, lint, Vitest 41/252 e build passaram; os cenários focados da versão final passaram 4/4 em desktop/mobile. A tentativa ampla, iniciada antes do ajuste fail-closed, ficou inconclusiva porque o Vite de teste encerrou com `ERR_CONNECTION_REFUSED`; preço vigente, cota, cobrança final e conexão real continuam sem homologação. Detalhes em `specs/ECO-P1-04-admin/verification.md`.

Na consolidação local das sessões, o runtime OpenAI mantém GPT-6.2 Sol como default e escolhe os parâmetros de saída conforme a família do modelo; a chave `AI_MODEL` não sobrepõe os modelos dos provedores cloud. A compatibilidade foi ampliada para preservar configurações legadas de GPT-4o mini sem rebaixar o default atual. A integração permanece sem chamada real ao provedor.

Após a resolução do merge local, a nova validação de `/admin/ia` passou: TypeScript, lint, Vitest (41 arquivos/256 testes), build client/SSR Netlify e 8/8 testes Playwright focados em desktop/mobile na porta 8106 (chave, tarifas, teclado e contraste). Uma execução ampla anterior durante a conciliação terminou 195/204; o caso mobile de chave passou na bateria focalizada posterior, e as oito falhas restantes pertencem a outras jornadas. A suíte global ainda precisa ser repetida no checkout conciliado.

Execução local do plano de qualidade em 07/12/2026: [testes e correções para cadastro de produtos e cupons](specs/ECO-P1-04-admin/registration-quality-plan.md). P0 corrigido; cobertura local de cadastro manual e CRUD/idempotência de cupons ampliada; a identidade comercial evita salvar a mesma campanha duas vezes; a auditoria registra retries e conflitos sem conteúdo comercial; a barra fixa reserva espaço conforme a altura medida. Uma rodada ampla anterior concluiu 194/194 em desktop, mobile, 280 px e 1920 px na porta isolada 8085. Após a conciliação, TypeScript, lint, build e Vitest (41 arquivos/256 testes) passaram; os fluxos visuais focados passaram 16/16 desktop/mobile. No teste de extremos, 16/18 passaram: os checks de overflow passaram, mas as duas capturas da home divergiram das baselines depois de aguardar o carregamento das imagens. Nenhum snapshot foi atualizado; a suíte visual global não foi repetida. O gate do método 1 ainda NÃO PASSOU sem homologação Supabase/owner e comprovação da jornada real; métodos 2–5 seguem pausados.

Planejamento de 03/12/2026: [painel administrativo próprio — ECO-P1-04](specs/ECO-P1-04-admin/README.md), com fatias executáveis e [prévia conceitual navegável](specs/ECO-P1-04-admin/visualizations/painel.html). Status: PARCIAL no checkout local; persistência, autorização e homologação de produção seguem pendentes.

- Produto: documentação e código existentes, com requisitos identificados como REQ-* no PRD.
- Código: branch e worktree reportados em current-state.md; alterações locais existentes são preservadas.
- Dados comerciais e segurança: evidências remotas de somente leitura; não presumir que contagem administrativa prove acesso público.
- Status: VALIDADA exige prova; IMPLEMENTADA significa código sem jornada suficiente; PARCIAL, SIMULADA, AUSENTE, COM DEFEITO, BLOQUEADA e FORA DO MVP seguem o vocabulário do inventário.
- Toda conclusão deve apontar o comando, consulta, teste ou documento que a sustenta. Datas e resultados antigos permanecem identificados como históricos.
- Ao fechar uma tarefa, atualize a linha correspondente do backlog, current-state.md e a evidência adequada. Não copie um backlog para outra ferramenta.

## Regra de retomada

Leia current-state.md, confirme Git sem limpar a árvore e siga a próxima tarefa desbloqueada. Se uma dependência externa bloquear um item, registre exatamente o que falta e continue apenas o trabalho independente que já está autorizado. Nenhum documento concede autorização para publicação, alteração de conta, migration ou escrita em produção.

## Estado desta consolidação

O projeto é brownfield: React 19, TanStack Start/Router/Query, Vite, Tailwind 4, Bun, Supabase independente, Netlify e Design System Solaris. A configuração de engenharia, o fluxo de confirmação por código e o planejamento do painel administrativo foram publicados na `main`; o produto continua bloqueado por fonte comercial, homologação autenticada e aprovações externas.
