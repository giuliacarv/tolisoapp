# Estado atual e retomada

## Consolidação das sessões locais — 07/12/2026

- As atualizações das branches `codex/publish-project-20261207` e `codex/registration-validation` foram preservadas em commits separados e conciliadas na branch local. As branches antigas restantes apontam para ancestrais dessa linha. Nenhum push ou deploy foi feito.
- `/ofertas` mantém o retorno de foco do diálogo ao acionador e o teste de teclado da sessão principal, junto ao refinamento da grade/cartões e à rolagem focável do painel de resultados da outra sessão.
- `/admin/ia` conserva a resolução de modelo coerente entre painel e runtime. GPT-6.2 Sol é o padrão OpenAI atual; a compatibilidade de payload diferencia modelos de raciocínio e modelos legados. Gemini 3.5 Flash-Lite permanece como default configurado; alterações de modelo continuam sujeitas à verificação da documentação do provedor.
- Para Auth em dados de conta, a evidência operacional canônica continua conservadora: RLS foi exercitada no projeto isolado com claims SQL simuladas, mas sessões Auth assinadas e a jornada autenticada do app ainda precisam de homologação.
- Validação desta árvore combinada: TypeScript, lint, build Netlify e Vitest completo (41 arquivos/256 testes) passaram. A suíte visual focada em navegação de ofertas, cadastro de cupons e configuração de IA passou 16/16 em desktop/mobile. O teste responsivo adicional passou 16/18: os 16 checks de overflow passaram; as duas comparações de screenshot da home divergiram das baselines em 280 px e 1920 px depois que as imagens passaram a ser aguardadas antes da captura. Nenhum snapshot foi atualizado; a suíte visual global não foi repetida.

## Painel do usuário em `/minha-conta` — 07/12/2026

- O painel foi redesenhado como área própria inspirada no anexo: moldura clara, identidade laranja Solaris, navegação lateral no desktop e gaveta completa acessível em telas menores. Header e footer globais não se repetem nesta área. O topo identifica a pessoa autenticada, mostra e-mail e agrupa editar perfil/sair da conta; o resumo mantém dados reais de favoritos, histórico e organização local, sem simular compras, créditos ou pedidos.
- A revisão crítica reduziu a altura inicial no celular, trocou a fileira móvel rolável por um acionador de menu com a seção atual visível e ajustou a gaveta para devolver o foco ao fechar com Escape. Wireframes não operacionais de carteira/créditos e indicações foram removidos do resumo, da navegação e das rotas; hashes legados retornam à visão geral. Em 1024 px, o contador de metas/listas que quebrava de modo irregular passou a usar duas métricas compactas e separadas. A grade adapta-se de uma coluna abaixo de 360 px a três cartões em desktop.
- Verificações finais no código local: `bunx tsc --noEmit`, `bun run lint`, `bun run build` (client e SSR Netlify), Graphify e `git diff --check` PASS. Vitest serial completo passou 41/41 arquivos e 252/252 testes; os casos focados de conta passaram: `account-dashboard.test.ts` 8/8, RLS de favoritos 2/2 e navegação/Auth 30/30 em desktop/mobile. Uma execução unitária anterior mostrou duas falhas de provedor IA, mas elas não se reproduziram em execução focada, em par nem nas duas execuções completas seguintes.
- Limite visual global: `PW_TEST_PORT=8096 bun run test:visual` concluiu 187/196; nove falhas ocorreram em fluxos admin, navegação ARIA mobile, persistência de favorito mobile e snapshot da home em 1920 px. Os nove casos foram repetidos isoladamente e passaram 9/9; a falha da execução ampla não se reproduziu nas repetições isoladas. Nenhum caso da conta falhou; o Playwright direcionado da conta passou 30/30. Relatórios completos permanecem em `test-results`.
- Limites operacionais: sem sessão controlada Supabase no servidor local, `/minha-conta` redireciona para login; não foi homologada uma conta real nesta rodada. A prévia com dados fictícios foi temporária e removida. Nenhum dado remoto, commit, push ou deploy foi alterado.

## Erro de abertura de `/admin` — 07/12/2026

- Reprodução: o teste PGlite do bootstrap falhou com `permission denied for table stores` quando o servidor assume `service_role`.
- Causa: a leitura administrativa usa `service_role` para carregar as referências do catálogo, mas as migrations aplicadas só concederam `SELECT` a `anon` e `authenticated`. Uma consulta read-only ao projeto confirmou ausência de `SELECT` para `service_role` em `stores`, `categories`, `products` e `coupons`; as quatro tabelas existem.
- Correção aplicada: [admin-workspace-reference-read.sql](../db/admin-workspace-reference-read.sql) foi aplicada ao Supabase ativo como `admin_workspace_reference_read_20261207`. A consulta read-only confirmou `SELECT` para `service_role` nas quatro tabelas, RLS habilitada e grants de `anon`/`authenticated` preservados. Nenhuma linha do catálogo foi alterada.
- Verificação local final: após a chave server-only ser copiada, com autorização, para o `.env.local` ignorado pelo Git, o servidor foi reiniciado e a sessão owner carregou `/admin` com resumo, filas e catálogo vazio, sem erro de referências. O valor não foi exibido; a área de transferência foi limpa e o arquivo permanece fora do Git.
- Rechecagem remota de 07/12: as migrations confirmam a correção ativa; consultas agregadas identificam um `owner` ativo em `catalog_operators`, sem consultar a identidade. Smoke HTTPS de `/admin` redirecionou (307) para `/admin/login` com `private,no-store` e `no-referrer`. A sessão owner carregou o painel no dev server local com a chave privada apenas no processo servidor; a sessão autenticada da publicação Netlify, a persistência e a jornada editorial seguem sem homologação.
- Validação local: TypeScript passou; ESLint focado no teste passou; Vitest completo passou (38 arquivos/239 testes); build passou. O lint global encontrou 59 erros de formatação em arquivos já alterados fora deste ajuste. `test:visual` encerrou sem relatório final após 60/192 casos; o teste concorrente de cadastro manual falhou no caso 34, enquanto os dois casos de `/admin` passaram. Graphify atualizou o grafo sem clustering; SQL permanece fora do grafo porque `tree_sitter_sql` não está instalado.
- Revalidação focada em 07/12/2026: `bun run test:visual -- tests/visual/admin-operations.spec.ts` passou 26/26 em desktop e mobile, com estado administrativo temporário isolado. A página autenticada `/admin` também foi confirmada no servidor local após a configuração server-only; nenhum registro real foi criado.

## Diagnóstico de cadastro de produtos e cupons — 07/12/2026

- Pedido: executar testes para estruturar plano de correção, otimização e ajustes. Relatório: [registration-quality-plan.md](specs/ECO-P1-04-admin/registration-quality-plan.md).
- Resultado no checkout corrente: Vitest focado falhou antes da coleta em 4 suítes administrativas por módulo `src/domain/admin/ingestion.ts` ausente; 2 suítes independentes (regras de cupom público e manifesto) passaram, 23 testes. TypeScript falhou também em tipagem Zod/defaults e fixture `sourceRegistry`. Playwright da rota administrativa repetiu Vite 500 por esse import; interrompido antes das asserções.
- Escopo seguro: Playwright configurado para state file temporário e Supabase vazio; nenhum dado remoto foi escrito. Nenhum código de aplicação foi editado nesta passagem.
- Inspeção: existem quatro testes E2E de produto manual, atualmente bloqueados. A rota de cupons tem teste visual só de carregamento/overflow; os testes de domínio/repositório de cupom também não coletaram. Identificada lacuna estática de idempotência na criação de cupom: ausência de `requestId` e geração de ID aleatório a cada operação nova.
- Próximo plano: P0 restaurar módulo/settings e suíte admin; P1 passar o gate de cadastro manual de produto já registrado; P1 adicionar CRUD E2E/idempotência/concorrência de cupom; P2 alinhar validações e medir usabilidade. Implementação deve seguir TDD, falha observada primeiro. Os métodos de intake 2–5 seguem pausados até o gate manual, conforme plano anterior.
- Validação documental: `git diff --check` passou nos documentos tocados; 5 documentos tiveram links locais conferidos, sem links quebrados. Não foram executados testes adicionais depois da coleta acima; lint/build não foram executados nesta passagem.

## Netlify autorizado e estado publicado — 07/12/2026

- A política atual do projeto autoriza a equipe Netlify `giuliajcarva`. Consulta read-only confirmou o site `toliso-economizai` nessa equipe, com deploy de produção em estado `ready` (`6b16e61cf62ab1f656810b9f`) em `https://toliso-economizai.netlify.app`.
- O deploy não informa branch nem `commit_ref`; não há evidência para associá-lo ao commit local `01cb0e7` ou às alterações não commitadas. Esta rechecagem não iniciou deploy.
- Smoke HTTPS read-only: `/`, `/entrar`, `/ofertas`, `/cupons`, `/favoritos`, `/admin/login` e `/privacidade` responderam 200; `/minha-conta` redirecionou (307) a `/entrar?next=...`; `/admin` redirecionou (307) a `/admin/login`. `/admin` incluiu `private,no-store` e `no-referrer`.
- A integração Netlify disponível só consulta sites/deploys e a CLI não está instalada. Equipe e site foram encontrados; confirmar domínio/site canônico, vincular o deploy ao commit exato, revisar variáveis/callbacks sem expor valores, testar Auth com conta controlada e documentar rollback. ECO-P0-03 permanece PARCIAL, sem bloqueio de acesso à equipe.
- A árvore continua com alterações simultâneas. Sem push, merge, deploy ou alteração remota nesta rechecagem.

## Correção do link de salto — 07/12/2026

- Achado: no Playwright WebKit, o primeiro Tab pulava o link de salto em `/`, `/ofertas` e `/entrar`. Em `/entrar`, o consentimento de cookies precisa ser resolvido antes de avaliar a navegação da página.
- Correção local: as três molduras agora marcam o link com `tabIndex={0}` e o posicionam fora da viewport por transformação, trazendo-o para a tela no foco de teclado. A copy aprovada foi mantida.
- Regressão em `tests/visual/design-system.spec.ts` cobre primeiro Tab, visibilidade, Enter e foco do destino nas três rotas.
- Evidência: WebKit local passou nas três rotas (em `/entrar`, após consentimento); TypeScript, lint, Vitest (33 arquivos/209 testes), build e `bun run test:visual` (160/160 em desktop, mobile, 280 px e 1920 px) passaram. Nenhum snapshot foi atualizado. Graphify atualizou o código sem mudança de topologia; a análise opcional de SQL não está disponível por falta de `tree_sitter_sql`.
- Limites: Safari/macOS com as preferências de teclado do público-alvo e leitor de tela real continuam pendentes; ECO-P2-01 permanece EM ANDAMENTO. Nenhuma operação remota, commit, push ou deploy foi feita.

## README do projeto — 07/12/2026

- Pedido explícito: renovar o README com referências de estrutura e qualidade. Alterados `README.md` e nova capa vetorial `docs/assets/readme-cover.svg`; sem mudança na interface ou na copy de controle do produto.
- Abertura com marca Tô Liso e assinatura aprovada; navegação, referência visual, início rápido, configuração, arquitetura, qualidade e mapa de documentação. Corrigidas descrições legadas de fallback, launcher, painel e IA administrativa; requisitos/status/backlog continuam no fluxo canônico.
- Referências consultadas: orientações oficiais do GitHub, Best-README-Template e Bulletproof React, vinculadas no README. Removidos da apresentação principal o caminho pessoal do workspace, e-mail de infraestrutura e identificador do backend; destinos e regras operacionais continuam na documentação canônica.
- Validação documental: Prettier e `git diff --check` do README passaram; 27 referências locais/assets, cinco âncoras e oito scripts foram conferidos; 12 links HTTPS responderam HTTP 200. SVG passou na validação XML. Nenhuma dependência foi instalada e nenhum snapshot foi alterado.
- Testes de aplicação/build/visual não foram repetidos nesta tarefa exclusivamente documental. O push para `main` permanece pendente da verificação/desconexão do vínculo antigo com Lovable; as demais edições simultâneas continuam preservadas.

## Planejamento de cinco entradas afiliadas no admin — 07/12/2026

- Pedido: planejar manual, CSV, URL assistida, feed oficial e API pelo `/admin`; priorizar duas fontes com menor barreira de acesso.
- Plano executável: [product-intake/README.md](specs/ECO-P1-04-admin/product-intake/README.md), com oito fatias e contratos/aceites; requisito REQ-ADM-07/08 e DEC-016. Awin e Mercado Livre são candidatos provisórios, sem garantia de acesso a catálogo/API e sem exclusividade de anunciante Awin.
- Preservar editor, revisão/publicação e dados existentes. Implementação futura: validar fontes/capacidades, consolidar manual/URL, CSV com prévia, executor durável, feed/API e atualização com revisão humana. Estimativa preliminar: 15–25 dias úteis técnicos, sem espera externa ou correções inesperadas da base.
- Branch observada: `codex/fix-password-recovery`; árvore amplamente modificada e com alterações staged anteriores, preservadas. Nesta passagem somente documentação; nenhuma mudança de aplicação, credencial, banco, commit, push ou deploy.
- Pesquisa oficial e inspeção orientada por Graphify realizadas; três revisões independentes sintetizadas. Validação documental: nove arquivos do plano, zero links locais quebrados; `git diff --check` sem erro nos documentos canônicos tocados; `bun run check:agent-skills` passou com 57 skills e hashes idênticos. Testes funcionais, build e visual não foram executados porque esta passagem alterou somente planejamento.
- Atualização a pedido do usuário: a implementação de CSV, URL, feed, API e também a preparação da fatia 00 ficam PAUSADAS até o método 1 manual passar integralmente o gate documentado no plano. Os critérios incluem persistência Supabase em homologação, recuperação/idempotência, conflitos, autorização de papéis e ciclo de revisão/publicação/retirada com teste isolado. Passar o gate exige evidência por critério em `verification.md` e neste estado; sandbox local ou build verde isolados não bastam.
- Próxima ação quando houver pedido de implementação: fatia 01 (método manual) somente. Não começar outras fatias; após aprovação documentada do gate, retomar pela fatia 00. O pedido desta passagem não autorizou implementação.

## Preparação de publicação integral no GitHub — 07/12/2026

- Solicitação explícita: publicar todas as atualizações no repositório `giuliacarv/tolisoapp`, branch `main`.
- Preparação local na branch `codex/publish-project-20261207`, baseada em `origin/main` (`9724e35`), preservando o estado completo dos arquivos locais e o histórico remoto. Nenhum force push ou histórico publicado reescrito.
- Gates desta execução: TypeScript, lint, Vitest (33 arquivos/209 testes), build client/SSR Netlify e espelho das 57 skills passaram. Build com diagnóstico `PLUGIN_TIMINGS`. Suíte visual completa passou: 154/154, incluindo desktop, mobile, 280 px e 1920 px. Nenhum snapshot foi atualizado nesta execução. O servidor emitiu um aviso de hidratação no teste de `/contato` em 1920 px (classe do link de pular conteúdo); o teste passou, mas o aviso não foi investigado nesta tarefa de publicação.
- Arquivos de ambiente locais, dependências instaladas, builds e Graphify continuam ignorados. A busca por padrões comuns de chaves privadas e tokens não encontrou ocorrências nos arquivos versionáveis; somente `.env.example` está preparado entre os arquivos de ambiente.
- Push pendente: a responsável não soube confirmar se o vínculo antigo com Lovable foi desligado. A tentativa de leitura das integrações pelo GitHub foi bloqueada pelo Edge porque outra interface de extensão estava aberta. O AGENTS.md exige desligar o vínculo antes de publicar na branch conectada. Nenhum push, deploy ou alteração remota de banco foi feito durante essa etapa de preparação do push.

## Continuação de privacidade e grants do catálogo — 07/12/2026

- A rota local `/privacidade` agora condiciona os seis meses do art. 15 do Marco Civil aos critérios legais do provedor de aplicações e esclarece que o prazo não se estende automaticamente a todos os logs. Enquadramento do serviço, registros mantidos, entidade controladora, canal de privacidade e revisão jurídica continuam pendentes; a política não foi publicada.
- Após leitura das policies, grants e tabelas atuais, foi aplicada ao Supabase `rgheplnxfngudbezgykg` a migration `restrict_catalog_table_privileges_20261207`. A verificação confirmou apenas `SELECT` para `anon`/`authenticated` em `stores`, `categories`, `products` e `coupons`, e defaults de `postgres` sem grants da API em novas tabelas de `public`. Nenhum registro comercial foi alterado.
- Após a correção do bloqueio `PGRST205`, TypeScript, lint e build client/SSR Netlify passaram; Vitest passou em 33 arquivos/210 testes; a suíte Playwright passou 160/160 em desktop, mobile, 280 px e 1920 px. `/privacidade` também passou no teste focado desktop/mobile (2/2). Graphify foi atualizado; a verificação final do diff está registrada nesta retomada.
- Checagem concluída: policies públicas, `bun run catalog:check` e contagens de tabelas passaram após as migrations. Na checagem inicial, `catalog_operators` e `admin_private.workspace` estavam vazias; a rechecagem agregada posterior encontrou um registro ativo `owner`. A workspace e os dois buckets continuam sem conteúdo. Nenhum commit, push ou deploy foi feito.
- As migrations administrativas `toliso_admin_workspace_20261207` e `toliso_admin_storage_20261207` foram aplicadas ao Supabase. As RPCs de workspace são executáveis por `service_role`, não por `anon`/`authenticated`; a policy do operador ativo permite somente leitura da própria linha. O host Netlify autorizado e a chave privada não estão configurados/homologados.
- O serviço de exclusão de conta agora falha fechado para qualquer erro ao consultar `catalog_operators`, inclusive `PGRST205` de cache/schema. A regressão direcionada passou 12/12; OTP e exclusão continuam sem teste de ponta a ponta com conta controlada.

## OTP genérico e exclusão de conta — 07/12/2026

- Rechecagem final da área de conta em 07/12/2026: sete arquivos/56 testes unitários passaram; o fluxo de OTP/redefinição passou 6/6 em Playwright desktop e mobile; TypeScript, ESLint nos arquivos alterados, build client/SSR Netlify, Graphify e `git diff --check` passaram. A execução global de lint ainda reporta cinco erros de formatação em `tests/unit/admin-ingestion.test.ts`, arquivo não rastreado e fora da conta; não alterei esse arquivo.
- Cobertura adicional local: dois testes de serviço verificam que a edição grava o nome normalizado somente no perfil do usuário autenticado e que a troca de e-mail retorna pelo callback da seção de perfil. Mutações temporárias de cada contrato fizeram a regressão falhar pelo motivo esperado; o serviço foi restaurado e o conjunto de conta passou 56/56. Nenhum backend remoto foi alterado.
- Playwright `tests/visual/account-navigation.spec.ts`: 30/30 desktop/mobile passaram em servidor local isolado sem backend. A verificação de redefinição passou a selecionar explicitamente o código de recuperação, distinguindo-o do campo MFA; nenhum código de produção foi alterado nesta etapa.
- Conferência somente leitura do Supabase em 07/12/2026: `profiles.user_id` é chave primária; RLS permite SELECT/INSERT/UPDATE somente quando `user_id = auth.uid()` e os grants autenticados cobrem o upsert do perfil. Favoritos e histórico têm grants mínimos e policies por titular. As três tabelas estão sem linhas; nenhuma escrita remota foi feita. Isso confirma schema e isolamento, não o fluxo Auth/e-mail ponta a ponta.
- Correção local de 07/12/2026 — recuperação de senha com MFA: a redefinição por OTP de e-mail agora também verifica o fator quando o nível exigido é AAL2, antes de atualizar a senha. A tela inclui um campo condicional para o código do autenticador; sem ele, limpa o código de e-mail já validado e pede outro, preservando os demais valores. Desvio de campo de segurança em relação ao copybook da página 13, sem mudança de headline ou CTA. Regressão do serviço 14/14; Playwright 6/6 em desktop/mobile; TypeScript, ESLint direcionado, build, Graphify e `git diff --check` passaram. O lint global ainda reporta cinco erros de formatação em `tests/unit/admin-ingestion.test.ts`, arquivo não rastreado e fora da conta. Nenhuma operação remota foi feita.
- Verificação somente de leitura do template Supabase Auth **Magic link or OTP** no projeto `rgheplnxfngudbezgykg`: o assunto e o corpo já estavam salvos com a copy genérica correspondente a `db/auth-templates/magic-link.html`; o painel exibe `{{ .Token }}` e não aponta exclusivamente para `/admin/login`.
- Durante a conferência do template Auth descrita acima não houve alteração de usuário ou dado de conta. As migrations de catálogo e do painel aplicadas nesta continuação estão registradas na seção anterior. O template é compartilhado entre o login administrativo e os fluxos de OTP por e-mail.
- Na conferência somente de leitura da Netlify, o seletor de equipes exibiu apenas a equipe pessoal atual e a opção de criar uma equipe; a equipe autorizada `app1@grupometha.com.br` não está disponível nesta sessão. Nenhuma equipe ou configuração foi criada ou alterada.
- Auditoria somente de leitura confirmou plano Free e ausência de backups programados no Dashboard Supabase; PITR é opção do plano Pro. A documentação informa 1 dia de retenção para logs de API/banco nesse plano. A Netlify documenta logs de Functions por pelo menos 24 horas e até 7 dias em alguns planos, mas o plano/conta do site de produção não foi confirmado. Logs de Auth, access logs HTTP e cópias internas dos provedores seguem sem evidência suficiente.
- A exclusão autogerenciada segue sem homologação end-to-end: faltam conta controlada, entrega/validação real do OTP, confirmação da chave privada apenas no servidor e verificação do comportamento de sessão/JWT após a exclusão. Nenhuma conta real foi apagada.
- A tabela `catalog_operators` foi instalada em 07/12/2026. A consulta inicial a encontrou vazia; a rechecagem agregada posterior encontrou um registro ativo `owner`, sem consultar identidade. A exclusão agora falha fechada diante de qualquer erro de consulta, inclusive `PGRST205`, preservando o bloqueio explícito do e-mail administrativo configurado. A migration criou a tabela, mas o fluxo segue sem homologação com conta controlada.
- Rechecagem local direcionada em 07/12/2026: `bunx tsc --noEmit`, `bun run lint` e 6 arquivos/51 testes unitários de conta passaram. `bun run build` também passou e gerou a função SSR do Netlify localmente; a suíte visual não foi reexecutada nesta rodada. Nenhuma escrita remota ocorreu.
- Correção local de 07/12/2026: a troca autenticada de senha verificava a senha atual com cliente temporário, mas também tentava gravar a nova senha nessa sessão AAL1. Para contas com MFA, Supabase exige AAL2 ao atualizar senha. Agora o update usa a sessão autenticada AAL2 já validada por `requireAccount()`, mantendo a verificação de senha atual no cliente temporário. Regressão focada: 12/12; TypeScript, lint, build e `git diff --check` passaram. Nenhuma chamada foi feita ao Supabase remoto.
- A política continua como minuta interna, sem publicação ou aprovação jurídica. Em 07/12, a minuta foi revisada contra fontes oficiais: diferencia os pedidos de eliminação conforme necessidade, conformidade e base legal; registra que a dispensa de encarregado para certos agentes pequenos ainda exige canal de contato e precisa de enquadramento jurídico. Razão social/CNPJ, canal de privacidade, enquadramento da entidade, revisão jurídica e prazos reais de logs/backups seguem pendentes. As migrations do painel administrativo também permanecem locais.

## Integrações LLM e estabilidade do build — 07/12/2026

- `admin-store.server.ts` agora importa estaticamente o repositório administrativo, que já era dependência estática de rotas e storage. As chamadas remotas continuam condicionadas à configuração Supabase; o build deixou de emitir `INEFFECTIVE_DYNAMIC_IMPORT`.
- `/admin/ia` permite que o owner teste uma credencial configurada antes de ativar o enriquecimento global. O botão aparece nesse estado; testar não habilita o uso da IA no app e continua sujeito à reserva de orçamento.
- O valor “Est.” usa a reserva local configurável (padrão US$ 0,02 por chamada não local). Tokens retornados e estimativas por token não são persistidos no total diário; a métrica não equivale à fatura do provedor, e tarifas de endpoints customizados não são confirmadas.
- Validação após as alterações: TypeScript, lint, Vitest (33 arquivos/209 testes), build client/SSR Netlify, Graphify e suíte visual completa (154/154) passaram. A suíte visual cobriu desktop, mobile, 280 px e 1920 px. Uma execução do build também apresentou o diagnóstico `PLUGIN_TIMINGS`.
- A validação local não comprova Supabase, Netlify ou credenciais reais. Não houve migration, alteração de dados remota, commit, push ou deploy; a conferência do template Auth nesta continuação foi somente de leitura.

## Estado autenticado no cabeçalho — 04/12/2026

- O `AccountLink` mantém “Entrar” para visitantes e mostra “Minha conta” com ícone de perfil e estilo claro quando `useAccount` confirma uma sessão. A distinção se aplica ao header desktop e ao menu móvel; nomes e e-mails pessoais não são exibidos.
- Rotas, autenticação e copy aprovada foram preservadas. TypeScript, ESLint e Prettier nos arquivos tocados e atualização Graphify passaram. Teste visual/autenticação real não executado: este ambiente local não tem configuração Supabase nem sessão para homologar.
- Nenhuma alteração remota, commit, push, merge ou deploy.

## Favoritos do usuário final — 04/12/2026

- Corrigida a persistência dos favoritos no app: produtos reais continuam usando a conta Supabase; os produtos simbólicos já existentes ficam em armazenamento local separado por usuário autenticado, e a página de favoritos combina esses itens com os registros da conta. Visitantes continuam usando a lista local. Nenhuma copy ou dado simbólico foi alterado.
- Evidência focada: 8 testes unitários de favoritos/fallback passaram; Playwright cobriu favoritar, persistir após recarga, remover pelo card e limpar a lista — 4/4 casos em desktop e celular, com o catálogo Supabase conectado. ESLint e Prettier focados nos arquivos de favoritos passaram; build client/SSR Netlify passou com o aviso conhecido `INEFFECTIVE_DYNAMIC_IMPORT`.
- Checagens globais mais recentes: `bunx tsc --noEmit` falhou com dois `TS2367` em `src/services/account-service.ts:141` e `:162`, além de `TS2571` em `tests/unit/admin-workspace-database.test.ts:342`. `bun run lint` reportou 11 erros de formatação em arquivos administrativos (`src/domain/admin/coupons.ts`, `src/routes/admin.captura.tsx`, `src/routes/admin.index.tsx`, `src/services/admin-operations.server.ts` e `tests/unit/admin-workspace-database.test.ts`). Não corrigi esses arquivos fora do escopo.
- Vitest completo mais recente: 183/188 testes passaram; os 5 erros restantes estão em três arquivos administrativos e retornam `unavailable`. A suíte visual completa anterior terminou 97/152 antes da ampliação dos casos de favoritos; suas falhas abrangeram painel administrativo, outras páginas e perdas de conexão com o servidor local. Os casos atuais de favoritos passaram focados nos dois dispositivos.
- Limite de homologação: não havia sessão Supabase nem produtos reais no catálogo local para comprovar a jornada remota com duas contas. Favoritos de produtos simbólicos ficam isolados por usuário neste navegador e não sincronizam entre dispositivos; a homologação real segue no ECO-P1-01. Nenhuma escrita remota, migration, commit, push ou deploy foi realizada.
- Confirmação read-only em 04/12/2026 no projeto Supabase `app1 Projects` (ACTIVE_HEALTHY): `public.products`, `public.profiles` e `public.user_favorites` estão com zero registros. Para a validação local, `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` foram preenchidas no `.env.local` ignorado pelo Git; `VITE_SUPABASE_ANON_KEY` permanece vazia. Com o catálogo conectado, as jornadas públicas de favoritar, remover e limpar passaram em desktop e celular (4/4). A sincronização autenticada com duas contas permanece pendente; nenhum registro remoto foi escrito.
- Auditoria read-only de `public.user_favorites`: RLS restringe leitura e exclusão a `auth.uid() = user_id`; inserção também exige produto existente. O serviço usa `upsert` com `ignoreDuplicates`, compatível com as permissões INSERT atuais. Assim, IDs simbólicos sem linha em `products` devem permanecer no armazenamento local previsto.
- Rechecagem read-only em 05/12/2026: `public.products`, `public.profiles` e `public.user_favorites` continuam com zero registros. Nenhum dado remoto foi alterado.

## Login do usuário final e OAuth Google — 04/12/2026

- `/entrar` mantém o acesso por e-mail/senha e agora oferece OAuth Google; `/criar-conta` reaproveita o aceite já existente de termos e privacidade. O fluxo usa PKCE no servidor, callback com troca de código por sessão, gravação da versão/data do aceite e destino interno validado. Cancelamento/erro retorna à rota de origem sem expor descrição do provedor.
- A tela presa em “Preparando formulário seguro…” foi reproduzida por falha ao carregar dependências otimizadas do Vite. O cache foi reotimizado com `bunx vite --force`; `/entrar` voltou a responder e hidratar no Edge. O launcher local foi ajustado para respeitar `VITE_*` do `.env.local`; as variáveis Supabase não estão configuradas nesta máquina, então nenhuma autenticação real foi homologada.
- TypeScript, lint global e build passaram. O build mantém o aviso conhecido `INEFFECTIVE_DYNAMIC_IMPORT` em `src/services/admin-repository.server.ts`. Não foram executados testes automatizados. Nenhum provedor, segredo, usuário, dado remoto, migration, commit, push ou deploy foi alterado.
- Próximo passo para homologação: configurar URL/chave pública do Supabase no ambiente local autorizado e habilitar Google no projeto Supabase com OAuth Client ID/secret e callbacks permitidos. Depois validar cadastro, login, retorno interno, sessão e logout com conta controlada. ECO-P0-02 permanece EM HOMOLOGAÇÃO.

## Correção do login local do painel — 04/12/2026

Sem cookie de persona, o sandbox local tratava a sessão como `owner`; por isso `/admin/login` redirecionava para `/admin` antes de exibir o formulário. A ausência de cookie agora inicia como `anonymous`, e a entrada local como owner exige a ação explícita na tela de login. O fluxo de código por e-mail do Supabase não mudou. As variáveis públicas do Supabase não estão configuradas no ambiente Vite deste checkout, então o OTP real não foi exercitado. Evidências e limites em `specs/ECO-P1-04-admin/verification.md`.

Validação: Vitest 173/173, TypeScript, lint e build passaram; Playwright focado no login passou 10/10 desktop/mobile e o smoke da rota protegida passou 2/2. A execução administrativa ampliada parou no teste de salvamento manual; os demais casos perderam o servidor de teste e falharam com conexão recusada. Sem alteração remota ou deploy.

## Gestão de conta do usuário final — atualização em 06/12/2026

- Em `/minha-conta#perfil`, a edição do nome, pedido de troca de e-mail, encerramento de sessões e exportação JSON permanecem ligados a operações de servidor. Foi adicionada a troca de senha dentro da conta: o servidor valida a senha atual em um cliente temporário, confirma que ela pertence ao usuário autenticado e só então atualiza a senha. O formulário preserva valores quando há erro, limpa senhas após sucesso/fechamento e envia os dados por POST.
- O callback de confirmação de e-mail agora retorna ao destino interno solicitado pelo fluxo; destinos externos são recusados. Recuperação de senha por código e callbacks legados mantêm o comportamento existente.
- Atualização de 05/12/2026: 2FA por app TOTP pode ser configurada, confirmada por código e removida após nova verificação. O login por senha interrompe em AAL1 quando há fator cadastrado, pede o código e só retorna ao destino interno depois de chegar a AAL2. A rota de conta redireciona sessões pendentes, e as operações privadas do servidor recusam AAL1. QR code e segredo são entregues apenas por POST; fechar o diálogo limpa o segredo mantido na interface.
- Atualização de 06/12/2026: a responsável autorizou a exclusão autogerenciada. A implementação local emite OTP de login para e-mail confirmado com criação de usuário desabilitada, verifica o código em cliente temporário, compara a identidade com a sessão atual e chama `auth.admin.deleteUser` somente no servidor com a chave privada. Perfil/favoritos/histórico são removidos pelas cascatas existentes; apenas o navegador atual limpa dados locais da conta. Falhas mantêm a conta ativa. Contas administrativas ativas são bloqueadas da autoexclusão. Não foi criada/aplicada migration.
- Correção do fluxo de verificação: a versão anterior chamava `auth.reauthenticate()` e tentava validar seu nonce como OTP genérico. A documentação do Supabase reserva esse nonce à alteração segura de senha; o serviço local agora usa `signInWithOtp` e `verifyOtp` do tipo `email`. Em 07/12/2026, uma conferência somente de leitura confirmou que o template remoto `Magic link or OTP` genérico já estava salvo e correspondia ao local; nenhuma alteração remota foi feita nesta continuação. Entrega real e fluxo de exclusão seguem sem homologação.
- A minuta operacional está em `docs/legal/politica-retencao-e-exclusao-minuta.md`. Ela não foi publicada nem aprovada. Razão social/CNPJ, canal oficial para pedidos, contato do encarregado, retenção de logs e prazo de backups ainda precisam de confirmação; ECO-P0-04 continua bloqueada por revisão jurídica.
- Verificação RLS somente de leitura em 06/12/2026 confirmou políticas de titular em `profiles`, `user_favorites` e `user_recent_views`, além de políticas de publicação no catálogo. Não foi criada política duplicada. As tabelas administrativas `catalog_*` ainda não aparecem nas migrations aplicadas; suas políticas locais não representam proteção implantada.
- Homologação end-to-end permanece pendente: conta controlada, entrega real do OTP, chave privada apenas no servidor e verificação de sessões/JWT após exclusão. O único ajuste remoto desta etapa foi o template genérico `Magic link or OTP`, salvo e confirmado após recarga em 07/12/2026. Nenhuma conta real foi apagada; não houve migration, alteração de dados, commit, push ou deploy.
- Validação local em 06/12/2026: `bunx tsc --noEmit`, `bun run lint`, Vitest (33 arquivos/209 testes), build client/SSR Netlify e `graphify update .` passaram. A última suíte visual local passou 122/122 em desktop, mobile, 280 px e 1920 px usando a porta isolada; essa configuração excluiu testes de escrita administrativa. A suíte completa anterior passou 154/154 antes dos dois testes unitários adicionais. O build ainda emite o aviso conhecido `INEFFECTIVE_DYNAMIC_IMPORT` em `src/services/admin-repository.server.ts`. Os testes locais não simulam entrega real de e-mail nem homologam sessão Supabase autenticada.
- Nenhuma senha, e-mail, fator TOTP, token ou conta real foi alterada para homologação. Não houve migration, alteração de dados, commit, push ou deploy. Próxima evidência necessária: validar com conta de teste controlada o enrollment TOTP, login com AAL2, remoção do fator, troca de senha/e-mail e exclusão; confirmar a chave privada apenas no servidor e a entrega do template genérico já aplicado.

## Cadastro manual de produtos — 04/12/2026

Implementação local solicitada pela responsável em ECO-P1-04: [fatia 09](specs/ECO-P1-04-admin/slices/09-cadastro-manual.md). Entrada manual curta em Produtos e Ofertas salva rascunho privado e abre editor; não depende de captura/IA. Retentativa de criação conserva chave/id; editor conserva dados em falha e refetch concorrente, salva com versão de origem e protege navegação interna. Conferência, publicação e enriquecimento liberam estado ocupado após exceção. Prévia sem referência não exibe percentual; campo de imagem ocupa linha própria no celular.

Branch existente `codex/fix-password-recovery`; árvore anterior preservada. Não houve commit, push, migration, alteração comercial remota ou deploy. Publicação real continua pendente de ambiente/autorização e conteúdo verificável. Resultados e limites desta passagem em `specs/ECO-P1-04-admin/verification.md`; não confundir sandbox com homologação Supabase.

Validação desta passagem: 157 testes unitários e 10 casos Playwright focados passaram; TypeScript, build e lint global/focalizado passaram. Espelho de skills conferido e Graphify atualizado. A suíte visual completa e o ciclo remoto não foram executados; as falhas intermediárias e as mudanças simultâneas de conta estão identificadas na evidência.

## Revisão da rota `/admin/ia` — 04/12/2026

Correções locais na fatia 08: owner controla configuração/teste; chaves e endpoints customizados só entram por POST, são criptografados e não voltam em snapshots; erros HTTP e registros antigos de saúde são sanitizados; estados e origem de falha são diferenciados; após mutação confirmada, falha de recarga conserva o sucesso e o layout oferece retry. O mapa editorial inclui a rota e o par 36 permanece inventário ainda não aprovado. Na rechecagem de 05/12, os 14 casos de `admin-operations.spec.ts` passaram em desktop/mobile (inclui configuração, chave LLM e recarga falha após salvar). A suíte visual completa mais recente passou 146/154; todos os 32 casos administrativos passaram, e as oito falhas ficaram em conta/cadastro. O resultado anterior de 92/152 foi superado após isolamento do estado de teste. TypeScript, lint, Vitest (192/192) e build passaram na validação integrada registrada em `specs/ECO-P1-04-admin/verification.md`; o build mantém aviso `INEFFECTIVE_DYNAMIC_IMPORT`. Nenhum provedor real, migration, commit, push ou deploy.

## Revisão do painel Antigravity — 03/12/2026

Ampliação da revisão contra o prompt integral da Central Inteligente: [matriz dos 16 critérios e análise crítica](specs/ECO-P1-04-admin/mission-assessment.md). Status permanece PARCIAL. Suíte unitária atual: 23/23; não repetir como se os gates anteriores cobrissem todas as evoluções posteriores. Probes locais reproduziram estado vazio silencioso por JSON inválido e rejeição de IA preservando o valor sem sua origem. Vínculo de produto por marca+título observado no código de publicação; recomenda-se corrigir P0 antes de ampliar provedores/automação. Nenhum código de aplicação ou serviço remoto foi modificado nesta avaliação.

Implementação encontrada no checkout e revisada sem alterar código de aplicação. Status ECO-P1-04: PARCIAL. UI Solaris e ciclo de operação local confirmados; TypeScript/lint passaram, 18 testes unitários administrativos e 8 casos Playwright desktop/mobile passaram com estado temporário isolado e IA desativada. Três P1: operações usam arquivo local mesmo em modo Supabase; configuração ausente concede owner sem restrição de ambiente; prontidão aceita checklist falso, referência de permissão vazia e host fora da loja. Relatório e limites em [review-antigravity.md](specs/ECO-P1-04-admin/review-antigravity.md). Produção não homologada. Próxima ação: corrigir e verificar persistência/controle comercial em ambiente isolado; sem migration, concessão de acesso, commit, push ou deploy nesta revisão.

## Publicação mais recente — 03/12/2026

- Branch local e remota: `main`; `origin/main` alinhada ao checkout após publicação fast-forward. A árvore ficou limpa.
- Foram publicadas as atualizações locais de engenharia, confirmação de conta por código e especificação ECO-P1-04, sem merge commit, rebase, force push, migration remota, mudança de conta ou deploy.
- `bun run check:agent-skills` passou: 57 skills com conteúdo SHA-256 idêntico entre `.agents/skills` e `.claude/skills`. Os demais gates não foram repetidos durante esta publicação.

## Planejamento do painel próprio — 03/12/2026

Pedido do usuário: planejar painel profissional dentro do app. Registrados DEC-014, REQ-ADM-01/06 e ECO-P1-04. Plano em [specs/ECO-P1-04-admin/README.md](specs/ECO-P1-04-admin/README.md), oito fatias e prévia HTML navegável com dados fictícios explicitamente identificados. Autorização desta passagem: planejamento; sem código de aplicação, migrations, concessão de acesso, commit, push ou deploy.

Escolhas propostas: rascunhos privados separados do público; papéis owner/editor; publicação com revisão e auditoria atômicas; Solaris existente. Primeira entrega futura: acesso seguro e ciclo completo da oferta nas lojas já suportadas. Depois imagens, taxonomia dinâmica/fontes e cupons. Graphify consultado; revisão em três perspectivas identificou IDs de loja fixos, schema de cupom sem código e necessidade de ACL/RLS verificadas antes da ativação. Próximo ponto desta feature: fatia 00 quando houver pedido de implementação; produção continua dependendo de fontes, owner, SQL e infraestrutura autorizados. Pendências anteriores de Auth/infra seguem registradas abaixo.

Atualizado em 03/12/2026, durante implementação de cadastro e recuperação por código. Revalidar Git e comandos em cada nova sessão.

## Estado do checkout antes da publicação

- Workspace canônico desta sessão: C:/Users/Usuário/Documents/ToLiso_Git, em C: local.
- Repositório: origin https://github.com/giuliacarv/tolisoapp.
- Branch: codex/account-otp (criada para continuar a implementação).
- HEAD de início: 16beb057eb647a13363aecfa3eb8f016bf22b2ac; igual ao origin/main observado no início.
- Worktrees: apenas o checkout atual.
- Dirty inicial preservado: .gitignore, AGENTS.md e README.md modificados; .codex/ e Graphify local; BMAD local em .agents/skills, _bmad e skills-lock.json. As alterações de AGENTS/README foram posteriormente ampliadas por esta missão; nenhuma delas foi limpa ou commitada.
- Não houve commit, push, rebase, migration remota, mudança de conta ou deploy.

## Estado do produto

- Supabase app1 Projects, projeto rgheplnxfngudbezgykg, status ACTIVE_HEALTHY.
- Consulta administrativa somente leitura em 02/12: 2 lojas, 6 categorias, 0 produtos, 0 cupons; RLS habilitada nas sete tabelas.
- Checkout C: não contém .env.local; bun run catalog:check falhou sem imprimir segredo porque as variáveis públicas não estão configuradas no processo. Não copiar valores de outra pasta.
- Documento histórico registra validação de Auth parcial e aceita no SMTP, sem prova de entrega final; Track Delivery ainda precisa ser consultado pelo responsável.
- Build local configurado para Netlify; falta confirmação da conta correta, domínio, variáveis e callbacks de produção.
- Política de Privacidade está descrita como provisória, sem aprovação jurídica.
- Status de release: NÃO PRONTO. Não atribuir percentagem de conclusão.

## Setup de engenharia

- BMAD Core Tools e Method 7.1.0 estão instalados no escopo do projeto; setup status retorna current=true, sem duplicatas ou questões pendentes.
- Config confirmado pelo usuário: repo_topology=monorepo e design_system=src/styles.css (Solaris); saída _bmad-output.
- Detect_env encontrou git, gh, uv, node, pnpm, Bun, Docker, Claude, Codex, OpenCode e Playwright; modelos/capacidades não foram persistidos.
- DZHNG instalado por closure de dependências, mais debugging/TDD/verificação do Superpowers e segurança de OpenAI. Ver skills-inventory.md.
- O espelho Claude e a bateria local de checks desta missão foram atualizados abaixo.
- Descoberta de Codex/Antigravity é compatível com caminho .agents/skills; Claude usa .claude/skills copiado. Nenhuma sessão nova de Claude ou Antigravity foi aberta, portanto compatibilidade de runtime desses dois segue configurada, não testada.
- Configuração central validada pelo `quick_validate.py`; espelho gerado duas vezes, 57 bundles, hashes idênticos. O status BMAD é `current=true`; a consulta de atualização remota do Method foi interrompida por WinError 10054.
- Suíte completa local: TypeScript, lint, Vitest (14 arquivos/75 testes), build client+SSR Netlify e Playwright (94/94) passaram. Depois, `src/components/home3/sol-hero.tsx` recebeu fix de `loading="eager"`; 34 testes visuais direcionados passaram em seguida, incluindo home desktop/mobile e extremos; TypeScript, lint, Vitest e build foram repetidos e passaram. Nenhum snapshot foi alterado.
- Segurança: a migration de grants do catálogo foi limitada a tabelas em `public` e validada em banco descartável PGlite (PostgreSQL 19.0). Passaram a instalação limpa, a atualização e a reaplicação, os grants efetivos dos dois papéis, a ausência de grants automáticos numa tabela nova e os casos de visibilidade via RLS. A aplicação no Supabase aguarda autorização.
- ECO-P2-01 avançou parcialmente em 02/12. Axe-core 4.14.1 percorreu 16 rotas em Chromium, Firefox e WebKit (48 combinações), sem violações WCAG reportadas nem referências ARIA ausentes após correção. Em Chromium e Firefox, Tab começa pelo link de salto; Escape no menu móvel devolve foco ao botão. A regressão de contraste agora cobre nove rotas e uma opção focada do seletor em `/contato`; encontrou 4,403:1 no selo de categoria do detalhe de produto, que foi corrigido para `--sol-strong`. Contraste insuficiente em selos, links ativos, detalhes, 404 e estados focados foi corrigido localmente, junto ao nome acessível do link de créditos e descrições ARIA inexistentes nos formulários. `bun run test:visual` passou 104/104 em desktop, mobile, 280 px e 1920 px; TypeScript, lint, Vitest (75/75) e build também passaram. A varredura DOM complementar no Chromium mediu 989 nós de texto visíveis sem pares abaixo dos limiares WCAG nos contextos avaliados; fundos complexos continuam pendentes. O axe ainda marca contraste como incompleto em várias rotas; leitor de tela real e revisão exaustiva de pares continuam pendentes. No runner padrão WebKit/Windows, o primeiro Tab em `/`, `/ofertas` e `/entrar` focou `#sol-search`, `#busca-catalogo` e o campo de e-mail, respectivamente, saltando o link de salto. Safari/macOS e preferências de teclado do usuário-alvo não foram avaliados.
- Gates finais: `bunx tsc --noEmit`, `bun run lint`, Vitest (14 arquivos/75 testes), build client+SSR Netlify e `bun run test:visual` (104/104) passaram. Nenhum snapshot foi atualizado.

## Próxima tarefa

### Execução de conta em 03/12/2026

Branch local `codex/account-otp`. Cadastro agora oferece confirmação por código, com nova rota `/confirmar-email`. Redefinição exige e-mail, código de recuperação e nova senha no mesmo POST. Cliente temporário verifica o propósito sem aproveitar sessão comum. Templates preparados em `db/auth-templates/`. Código e templates remotos ainda precisam ser ativados juntos no ambiente autorizado. TypeScript, lint, Vitest (15 arquivos/83 testes) e build client/SSR passaram. A suíte visual completa teve início, mas foi interrompida durante a série de falhas subsequentes no processo compartilhado de servidor Playwright. Casos novos dedicados foram preparados, ainda precisam de execução focalizada. Nenhuma publicação ou alteração remota foi feita.

Consulta de leitura confirmou Supabase `ACTIVE_HEALTHY`. Netlify continua conectado a outra conta. `.env.local` ausente neste checkout e Docker/CLI Supabase indisponíveis no PATH. Entrega SMTP, testes reais A/B e homologação seguem pendentes de ambiente e caixa controlada. Graphify update tentou atualizar, mas falhou por módulo `tree_sitter._binding` incompatível no Python disponível. O grafo existente foi consultado para a análise.

## Retomada em 03/12/2026

- TypeScript e lint repetidos após ajustes finais passaram.
- Vitest: 15 arquivos e 83 testes passaram.
- Build client/SSR Netlify passou na segunda tentativa, depois de contornar a ACL que impedia renomear a árvore de rotas gerada automaticamente. A árvore contém `/confirmar-email`.
- A execução visual de 108 testes iniciou com permissões para o Netlify CLI. Os testes 1 a 32 passaram. A partir do 33 começaram falhas concorrentes, coincidindo com uma segunda execução de Playwright que falhou ao gravar a configuração global do Netlify. A primeira execução foi interrompida após esses erros. Reexecutar focalizado sem execuções Playwright concorrentes.
- `tests/visual/account-otp.spec.ts` cobre validação, erro e sucesso mockado em desktop/mobile, mas ainda não foi confirmada a execução completa desse arquivo. Não representa SMTP nem sessão Supabase real.
- Templates locais incluem `confirm-signup.html` e `recovery.html`; veja `db/auth-templates/README.md` antes da aplicação remota.
- Próxima ação: executar testes visuais dedicados com o servidor existente autorizado, revisar falhas sem afrouxar expectativas, e verificar as capturas novas. Depois, validar com caixa de teste. Para continuar a homologação, é necessária a conexão Netlify correta e configuração pública autorizada no checkout. Nenhum segredo foi procurado, copiado ou exibido.

ECO-P0-01 segue como prioridade. O usuário confirmou gestão editorial, pesquisa manual com apoio de IA e meta aproximada de 20 registros totais entre produtos com desconto e cupons (DEC-013); zero cupons continua permitido (DEC-012). KaBuM! via Awin (programa 17729) é agora o primeiro candidato a verificar, pois seu perfil oficial contém regras de preço/cupom e a documentação Awin descreve feeds adequados a portais de compras; ainda não há conta/domínio aprovado nem confirmação de feed para esse programa. Os termos Awin Brasil de 2026 também autorizam tratamento/compartilhamento de certos dados de tráfego automatizado/LLM, ponto a revisar antes de aceitar ou instalar código/tag. Shopee e Mercado Livre Afiliados seguem condicionais; Mercado Livre Developers e Amazon Associados estão em espera. O contrato local aceita apenas as lojas Amazon e Mercado Livre e o gerador deixa `affiliate_url` nulo, então KaBuM/Awin exigiria análise e alteração de contrato antes de implementação. Ainda faltam fonte aprovada, permissão/escopo por conteúdo, cadência e acesso público verificável. Nenhum conteúdo comercial foi criado nem publicado.

ECO-P2-01 permanece em andamento; a matriz ainda não inclui leitor de tela real e axe não conseguiu determinar todo contraste sobre superfícies complexas.

## Handoff mínimo

- Atividade:
- Responsável/agente:
- Branch/worktree:
- Arquivos:
- Dependências:
- Estado:
- Último comando e resultado:
- Evidência:
- Próxima ação:
- Bloqueios:

## Diagnóstico de entrega — 03/12/2026
Pedido explícito de correção do usuário. Confirmações reais encontradas no spam do Gmail; interface depois confirmou retirada do spam e recebimento futuro na caixa de entrada. Template remoto Confirm sign up estava sem Token; corrigido para código + link, persistência verificada por reload. Site URL remota corrigida de localhost para https://economizai-i6yg.netlify.app e revalidada. Consulta somente leitura confirmou email_confirmed=true na conta afetada; has_signed_in=false. Não houve confirmação administrativa manual. Recovery e login real ainda pendentes; entrega com novo conteúdo OTP ainda não comprovada. Ver db/auth-templates/README.md. Sem alteração de código TS, commit, push ou deploy nesta correção; gates de build não executados por ser ajuste de template/configuração remota.

## Retomada após homologação do responsável — 03/12/2026

- A responsável confirmou que recebe código de cadastro por e-mail e que consegue acessar a conta. A imagem enviada mostra `/minha-conta` autenticado no site público; dados pessoais da tela não foram transcritos.
- Smoke HTTP somente leitura no domínio ativo retornou 200 para home e rotas de conta. As rotas protegidas e funções de servidor responderam com `private, no-store` e `no-referrer`; sem sessão, `/minha-conta` redireciona para entrar. A versão atual do deploy não informa commit de origem.
- Site e deploy Netlify estão ativos, mas a conta conectada ao agente está numa equipe pessoal de um membro, não na conta de infraestrutura `app1@grupometha.com.br`. Não alterar variáveis, projeto ou deploy até a conexão correta ser autorizada.
- Supabase `rgheplnxfngudbezgykg` está `ACTIVE_HEALTHY`. Leitura de tabelas em 03/12: 0 produtos, 0 cupons e 0 linhas em `profiles`, `user_favorites` e `user_recent_views`. O teste SQL A/B com rollback já consta como aprovado em `db/README.md`; não foi repetido nem alterou dados nesta retomada.
- Entrega inicial de OTP e sessão no painel: confirmadas pela responsável/captura. Ainda pendem recuperação e redefinição, login após sair, refresh/logout e teste de duas identidades na UI. Favoritos/histórico visuais dependem de registros públicos reais ou ambiente de teste isolado; não criar fixtures comerciais no banco ativo.
- Próxima ação: responsável reconectar Netlify com a conta `app1@grupometha.com.br`; depois, com uma conta de teste controlada, concluir o restante do ciclo Auth. Nenhuma senha ou código deve ser compartilhado no chat.

## Verificação antispam — 03/12/2026
Gmail metadata: SPF/DKIM/DMARC PASS em duas confirmações e em um novo teste real de recuperação (15h29 BRT), recebido em INBOX. PTR/A do IP de saída conferem e transporte TLS 1.3. As três mensagens receberam Message-ID acrescentado pelo Gmail (SMTPIN_ADDED_MISSING), indicando cabeçalho ausente na origem. Não atribuir causa exclusiva do spam a essa falha. Correção na submissão SMTP/Exim aguarda login no cPanel e acesso WHM/admin ou suporte. Solicitação técnica preparada, não enviada, em db/auth-templates/smtp-delivery-diagnostic.md. Nenhuma configuração SMTP/DNS, senha ou código foi alterado/consumido nesta etapa. Não houve código de aplicação modificado nem gates de build executados.

Continuação da inspeção SMTP de 03/12: sessão cPanel aberta pelo usuário no Chrome. Email Deliverability confirmou DKIM/SPF/DMARC/PTR Valid no domínio principal. Track Delivery da caixa controlada: seis êxitos, incluindo teste das 15h29. Tools mostra IP compartilhado e painel de usuário sem administrador Exim/WHM. Nenhuma alteração remota nesta etapa. Correção de Message-ID pendente de acesso administrador/origem ou suporte; evidências em db/auth-templates/smtp-delivery-diagnostic.md.

Continuação WHM de 03/12: sessão methaage (revenda) aberta pelo usuário e inspecionada com menu completo. Não disponibiliza Exim Configuration Manager ou administração de serviços. Nenhuma mudança remota. Ajuste de Message-ID depende da hospedagem/admin Exim ou origem Supabase, não de novo login no mesmo WHM. Solicitação técnica já preparada em db/auth-templates/smtp-delivery-diagnostic.md, não enviada.

## Validação do e-mail e Netlify — 03/12/2026

- A responsável confirmou a validação do e-mail e do Netlify. O projeto público segue acessível pelo conector. Para futuras publicações, permanece o requisito de usar a conta de infraestrutura definida no AGENTS.md.
- A mensagem de recuperação chegou à caixa controlada no teste anterior. A próxima verificação é usar o código em uma conta de teste, entrar com a nova senha, recarregar o painel e sair. O teste com duas contas vem em seguida.

## Defeito na recuperação de senha — 03/12/2026

As capturas da homologação mostram um e-mail com o link legado e sem código. A rota pública pede um código, e o retorno legado mostra um aviso de recuperação expirada sem verificar expiração. A correção foi preparada na branch `codex/fix-password-recovery`. O modelo de e-mail em `db/auth-templates/recovery.html` deve ser aplicado a **Reset password** no Supabase para que a tela publicada receba o código esperado. A revisão de texto do formulário e do retorno legado entra em publicação posterior. Homologar com uma solicitação nova após salvar o modelo.

Em 03/12/2026, com autorização da responsável, o corpo de **Reset password** foi substituído no projeto Supabase de produção. Após recarregar, o editor mostrou o código `{{ .Token }}` e o link direto para a página de redefinição. O assunto permaneceu o mesmo. A próxima evidência é o recebimento de um e-mail novo e a troca de senha concluída em uma conta controlada.

## Reestruturação editorial Tô Liso — 04/12/2026

- Fonte V1 do dossiê copiada sem substituir arquivos preexistentes: `docs/brand/` e `docs/copywriting/`; blocos de governança editorial atualizados em `AGENTS.md` e `CLAUDE.md`.
- Copy aplicada nas rotas existentes conforme o mapa e os pares `COPY.md`/`PROMPT.md`; a vitrine não exibe rótulos DEMO/LIVE_EMPTY, avisos de pré-lançamento/ausência ou contagem falsa. Fluxos legados de resgate/saldo simulados foram retirados. Por override explícito de 04/12/2026, os produtos simbólicos existentes aparecem na vitrine pública sem rótulo de demonstração; cupons e créditos simbólicos seguem ocultos.
- A última leitura registrada encontrou 0 produtos e 0 cupons reais no Supabase. Por decisão expressa de 04/12/2026, o conjunto simbólico de produtos já existente pode compor a vitrine pública como apresentação final, sem rótulos DEMO/LIVE_EMPTY ou avisos de pré-lançamento/ausência. Nenhum produto, preço, desconto, data, loja ou URL novo deve ser inventado/alterado; cupons e créditos simbólicos continuam fora da superfície pública. A vitrine simbólica não comprova disponibilidade comercial; a fonte real segue bloqueada por ECO-P0-01.
- Os 10 produtos simbólicos existentes estão expirados em 04/12/2026. A vitrine mantém o status expirado, desativa o CTA principal e omite termos de demonstração; não altera datas, preços, descontos ou destinos. As categorias/contagens e a frase de disponibilidade ficam ocultas sem produtos elegíveis. Falha do backend continua distinta e sem fallback.
- Na validação editorial inicial, `bunx tsc --noEmit`, Vitest (21 arquivos/139 testes), build client/SSR/Netlify e ESLint focalizado passaram. `bun run lint` global apontou 21 erros de formatação em componentes de conta já alterados na árvore; essa pendência foi resolvida na etapa visual registrada abaixo.
- Validação visual editorial inicial: design system desktop 24/26 na primeira execução; `/termos` e `/privacidade` falharam por navegação interrompida e passaram 2/2 ao repetir isoladamente. O recorte mobile passou 9/9; após o fallback, vitrine/contraste passou 4/4 em desktop+mobile, detalhe expirado 2/2 e OTP desktop 2/2. Os gates posteriores e a decisão sobre snapshots estão registrados na etapa visual abaixo.
- `git diff --check` PASS. Graphify atualizado após as alterações.
- Branch observada na retomada: `codex/fix-password-recovery`, com mudanças de Auth e do painel admin já presentes na árvore e misturadas às mudanças desta missão. Nada foi commitado, enviado ao GitHub, incorporado à `main` ou publicado no Netlify.
- Próxima ação: separar/revisar as mudanças locais de Auth/admin antes de qualquer commit ou publicação; o lançamento comercial ainda depende de conteúdo real autorizado (ECO-P0-01), e o asset social `og-descontai.jpg` mantém marca legada. Sem push, merge ou deploy.

## Redesign visual premium Tô Liso — 04/12/2026

- Aplicada a skill `top-design` à home, busca, categorias, ofertas, cupons, páginas de conta e conteúdo, suporte/legal e chrome administrativo, usando a identidade creme, navy e coral já aprovada e preservando COPY/PROMPT e fluxos existentes.
- Home: seções com ritmo visual distinto, categorias em superfícies suaves, cards de produto com fotografia ampla e cards de “Como funciona” mais compactos. Estados expirados/indisponíveis não exibem selo de desconto e usam ação neutra desabilitada. O estado vazio de cupons mantém a copy aprovada. O login informa a ausência de configuração Supabase e sinaliza o botão desabilitado com tratamento neutro. Produtos simbólicos, preços, datas, lojas e status não foram alterados.
- Administração: marca e superfícies alinhadas ao Tô Liso; imagens de produto inválidas usam ícone fallback. As linhas “Curso Intensivo Playwright” das capturas vêm do sandbox local de testes e não foram usadas para alterar dados persistidos nem o catálogo público.
- Revisão visual independente final: 8/10. A versão wide é adequada como baseline desktop; XS permanece teste de stress por truncamento de nomes e microtexto. O relatório e capturas estabilizadas estão em `.codex/visualizations/.../top-design-review/settled-review.md` (artefato local).
- Aceite técnico: `bunx tsc --noEmit`, `bun run lint`, `bun run build` e `git diff --check` passaram; Graphify atualizado. Playwright passou 56/56 entre design system e rotas admin, 6/6 checks finais de home/login e estado de produto, 2/2 contraste e 2/2 snapshots responsivos 280/1920 após atualização explícita dos baselines, revisados contra o redesenho intencional.
- Vitest não foi repetido nesta etapa de apresentação. A execução editorial focada anterior passou 21 arquivos/139 testes; uma execução mais ampla posterior neste fluxo registrou 9 falhas entre 173 casos, em cenários de autenticação admin, catálogo e timeout PGlite. Sem alteração de domínio nesta etapa visual.
- Sem commit, push, merge ou deploy. A publicação em GitHub `main` e Netlify permanece para a etapa combinada com a responsável.

## Correções da Central Inteligente de Operações — 05/12/2026

- Endurecidos revisão/publicação, associação explícita com produto base, snapshot de validação de cupons, idempotência de captura, recuperação de arquivo corrompido, rejeição de sugestões IA e SSRF/DNS pinning. Domínios sem permissão documentada permanecem sem fetch. O teste de extração desconhecida foi adicionado.
- Supabase compartilhado está implementado via RPCs e SQL aditivo, com projeção para o catálogo público e proteção contra dados do protótipo antigo. `db/admin-workspace.sql` e `db/admin-storage.sql` permanecem locais, não aplicados. As rotas disponíveis são `/admin/login`, `/admin`, `/admin/captura`, `/admin/produtos`, `/admin/ofertas`, `/admin/cupons`, `/admin/ia` e `/admin/configuracoes`.
- Validação em 05/12: TypeScript, lint, Vitest 30/192, build client/SSR Netlify e verificação das 57 skills passaram. A suíte visual completa terminou em 146/154; os 32 casos admin passaram em desktop/mobile e os extremos responsivos 280 px/1920 px passaram. As 8 falhas restantes ficaram em conta/cadastro: botão de login desabilitado sem configuração Supabase e seletor de teste que espera `Criar conta`, diferente do rótulo visível `Criar minha conta`. A suíte global permanece não aprovada. Build mostra o aviso de import dinâmico em `admin-repository.server.ts`.
- Segurança do runner: estado de teste agora vai para arquivo temporário único e testes administrativos de escrita são ignorados quando `PW_BASE_URL`/`PW_LIVE_BACKEND` indica destino externo. A primeira rodada antes desse ajuste escreveu fixtures de teste no sandbox local `.local-admin-data/operations.json`; nenhuma escrita foi ao Supabase. O arquivo foi preservado sem limpeza por poder conter dados de trabalho.
- Situação: ECO-P1-04 segue PARCIAL/BLOQUEADA PARA PRODUÇÃO até revisão/aplicação autorizada das migrations/Storage, configuração real de operador e homologação remota com fontes/imagens autorizadas e leitura pública. Sem nova dependência, migration remota, mudança de conta, commit, push ou deploy iniciado por esta correção.
- Um processo Netlify deploy de outra execução do Antigravity foi observado e depois desapareceu sem que seu resultado pudesse ser confirmado. Não afirmo estado de publicação; verificar o painel da conta autorizada antes de qualquer ação futura.

## Estabilidade de Auth e regressão visual — 06/12/2026

- O teste local de `/entrar` agora representa o estado sem Supabase: informa a configuração ausente, mantém o botão desabilitado e comprova que nenhum POST de autenticação foi enviado. A jornada real continua dependendo de configuração e conta controlada.
- Os testes de `/criar-conta` usam o nome acessível e o texto de termos que já estavam visíveis no Solaris; nenhuma copy da interface foi alterada nesta execução.
- A formatação ESLint/Prettier foi corrigida em `account-deletion-dialog.tsx`, `account.server.ts` e `account-mfa-server.test.ts`, sem mudanças de lógica.
- Gates em 06/12: `bunx tsc --noEmit` PASS; `bun run lint` PASS; Vitest 33 arquivos/202 testes PASS; `bun run build` PASS com o aviso conhecido de import dinâmico em `admin-repository.server.ts`. Testes visuais focados de Auth/cadastro: 12/12 PASS.
- `bun run test:visual` no servidor local separado com as variáveis Supabase vazias passou 122/122, cobrindo desktop, mobile, 280 px e 1920 px. Como o alvo foi explicitado por `PW_BASE_URL`, a configuração omitiu `admin-*.spec.ts`; os 32 casos visuais administrativos têm evidência separada na verificação ECO-P1-04 de 05/12. Uma execução anterior marcou 121/122 por timeout intermitente no envio de cadastro mobile; o caso passou em três repetições isoladas e a suíte completa seguinte passou.
- Sem escrita remota, migration, troca de conta, commit, push ou deploy. Próxima evidência funcional de Auth: homologar cadastro/confirmação, login, refresh, logout e recuperação em conta de teste controlada (ECO-P0-02).

## Reavaliação dos achados P1 do painel admin — 06/12/2026

- A revisão de 03/12 continua válida como fotografia histórica. No checkout atual, o caminho Supabase de load/commit usa RPCs; o sandbox local exige `ADMIN_LOCAL_SANDBOX=true`, ambiente de desenvolvimento e origem localhost; e a publicação exige checks comerciais e conferência do payload atual tanto no servidor quanto no SQL.
- Testes focados de banco/domínio/auth/extrator: 4 arquivos/49 testes passaram. `admin-workspace-database.test.ts` usa PGlite descartável e cobre reaplicação da migration, RLS/leitura anônima, papéis, concorrência e rejeição de payload alterado após conferência.
- A integração Supabase/Netlify ainda não foi homologada: `db/admin-workspace.sql` e `db/admin-storage.sql` continuam locais, sem operador provisionado ou leitura pública confirmada. Aplicação remota aguarda autorização explícita.

## Retomada do cadastro manual e compilação administrativa — 07/12/2026

- Corrigido o bloqueio compartilhado do painel: o contrato de fontes consumido pelas configurações está disponível; a validação de evidência foi movida para depois da união discriminada do Zod; tipos readonly e defaults do workspace foram alinhados; a fixture PGlite usa os defaults canônicos. Nenhuma conexão externa foi implementada.
- Cobertura de cadastro manual agora inclui replay concorrente com mesmo ID, conflito de payload na mesma chave e IDs distintos em dois cadastros. Os quatro cenários visuais existentes passaram; dois novos provaram persistência/conclusão de rascunho incompleto e retry após resposta perdida sem duplicar registro (4/4 desktop/mobile). O teste de largura do registro de fontes passou nos extremos 280/1920 (2/2).
- Reexecução final dos gates locais após os ajustes: `bunx tsc --noEmit`, `bun run lint`, Vitest (37 arquivos/236 testes), build Netlify client/SSR, `bun run check:agent-skills` (57 skills) e `git diff --check` passaram; Graphify atualizado. O diff-check reportou apenas avisos de normalização LF/CRLF.
- Playwright focalizado em `admin-operations`, `admin-manual-product` e `admin-coupons` passou dentro da suíte visual completa, que fechou 186/186 após tornar a medição de rolagem determinística e cobrir identidade duplicada de cupom; cobre desktop, mobile e extremos 280/1920 px. A primeira repetição havia marcado 179/180 porque mediu antes do fim da rolagem; o caso passou isolado 3/3 e nas suítes completas subsequentes (180, 182 e 186 casos).
- A regressão reproduziu sobreposição da barra fixa em 280 px com ações adicionais no rascunho. O editor agora mede a altura variável da barra e reserva mais 8 px; o teste confirma o campo final acima da barra em 280/390/1280/1920 px, desktop/mobile, sem overflow horizontal.
- CRUD local de cupons cobre criação, retentativa idempotente, edição, recarga, benefício automático temporário e erro associado ao campo com preservação do formulário. Nenhuma gravação remota foi feita. O gate manual segue **NÃO PASSOU** até comprovar owner autorizado, persistência Supabase e ciclo isolado de revisão/publicação/retirada/leitura pública. Métodos 2–5 permanecem pausados.
- P2 local de cupons: duplicidade agora compara loja, código normalizado, desconto, pedido mínimo, validade e termos. Uma colisão com outro cupom/rascunho retorna conflito, preserva formulário e registro; alterar as condições permite reutilizar o código e editar o próprio registro continua permitido. Conflitos não ganham evento novo enquanto a retenção da trilha append-only não estiver definida.
- P2 de auditoria: retries que evitam duplicação e conflitos de payload/versão aparecem na trilha append-only existente, sem conteúdo comercial ou requestId. A interface projeta os 100 eventos mais recentes; política formal de retenção continua pendente antes de ampliar a instrumentação remota.

### Registro preparatório de fontes — 07/12/2026

- `/admin/configuracoes?secao=fontes` agora registra localmente evidências por capacidade para Awin e Mercado Livre. O formulário usa o save de configurações com autorização Owner; novas capacidades ficam `Não testada`, referências exigem HTTPS seguro e a exportação sanitizada não expõe suas URLs.
- TypeScript, os 19 testes unitários focados, lint e build passaram. Playwright focado passou em desktop/mobile e nos extremos 280/1920 px. Revisão visual independente das capturas não encontrou defeitos concretos, com a limitação de não avaliar interação.
- Não houve chamada externa, segredo, escrita comercial, migration, publicação ou deploy. Gate manual/Supabase não homologado; a fatia 00 permanece pausada e os conectores não existem.

## Auditoria de acessibilidade de `/admin/ia` — 07/12/2026

- Corrigido contraste no tema escuro para texto dos botões, links, estados e controle de ativação. A medição AA de texto passou em desktop e mobile nos temas claro e escuro (2/2); as transições foram desativadas somente durante a medição automatizada.
- A navegação por teclado confirma link de salto e foco visível. A jornada de chave LLM também verifica nomes acessíveis, controle expansível, rótulo do campo, botão mostrar/ocultar e associação do erro à entrada; os testes focados passaram em desktop/mobile.
- A árvore acessível exposta pelo navegador foi verificada; não havia leitor de tela real disponível. NVDA/Firefox ou VoiceOver/Safari permanecem pendentes, e não se declara auditoria WCAG integral. Nenhuma chave real, chamada externa, alteração remota, commit, push ou deploy.
- TypeScript, ESLint focado, Prettier focado, `git diff --check` e atualização Graphify passaram. O primeiro lint global encontrou 59 erros de formatação em três arquivos fora desta página; após Prettier nesses arquivos, `bun run lint` global passou. A suíte visual completa não foi rodada para a correção de formatação.
- Evidência detalhada e comandos em `specs/ECO-P1-04-admin/verification.md`; o status geral ECO-P1-04 continua PARCIAL/BLOQUEADO PARA PRODUÇÃO pela homologação Supabase/owner, independente desta auditoria local.

## Paridade de validação cliente/servidor de cupons — 07/12/2026

- O servidor agora rejeita rascunho manual sem código, conforme o formulário; benefícios automáticos sem código continuam aceitos. Os limites textuais do formulário e do schema de entrada usam a constante comum `ADMIN_COUPON_FIELD_LIMITS`.
- TypeScript, ESLint focalizado, build Netlify, `git diff --check` e o teste visual novo em desktop/mobile (2/2) passaram. Vitest completo passou com dois workers (38 arquivos/239 testes); a primeira execução padrão teve dois timeouts não relacionados e a serial encerrou com erro de alocação de worker. Os dois testes afetados passaram isolados. Lint global continua falhando por nove erros de formatação em arquivos não tocados nesta correção.
- Graphify atualizado. Sem escrita remota ou migration; gate manual do caminho 1 permanece NÃO PASSOU e métodos 2–5 pausados.

## Jornada manual de produto — 07/12/2026

- Mapeamento local: a abertura tem cinco campos — nome obrigatório; loja, categoria, preço e link original opcionais — e continua para o editor. Rascunho com nome e sem preço pode ser salvo e completado depois.
- A operação agora bloqueia nome vazio, salvo quando o nome é herdado de produto canônico. O formulário marca e foca nome, preço ou link original inválido, associa o alerta via ARIA e preserva a mensagem aprovada.
- Testes: Vitest completo 39/241; Playwright focado 2/2 desktop/mobile com a mesma validação em 280/390/1280/1920 px; TypeScript, lint, build Netlify, skills e diff-check passaram. Lint global exibiu apenas três avisos em preview de teste.
- Limite: nenhuma medição com operador real, chamada ou gravação Supabase ou migration nesta etapa. Homologação manual continua pendente; métodos 2–5 seguem pausados.

## Favoritos do usuário final — revalidação local — 07/12/2026

- A jornada do visitante foi revalidada: favoritar na página de detalhe, manter após recarga, exibir em `/favoritos`, remover e limpar. Os casos existentes passaram 4/4 em desktop e mobile; um novo caso garante que o coração do card salva sem abrir o detalhe e mostra o produto em `/favoritos` (2/2 em desktop/mobile). O teste unitário `tests/unit/favorites.test.ts` passou 5/5.
- O teste de domínio `tests/unit/favorites.test.ts` passou 5/5; a regressão do serviço autenticado passou 3/3. A nova prova PGlite aplica `db/schema.sql`, `db/seed-reference.sql` e `db/user-accounts.sql` em banco descartável e verifica isolamento A/B, tentativa de leitura/escrita/remoção alheias, upsert idempotente e bloqueio de produto em rascunho (2/2). Testes focados: 10/10; Vitest completo: 41 arquivos/246 testes.
- Nesta rechecagem, `bunx tsc --noEmit`, lint global, build client/SSR Netlify e `git diff --check` passaram; Graphify foi atualizado. O diff-check reportou avisos de normalização LF/CRLF.
- A suíte visual inteira (192 casos) segue sem resultado final: uma execução chegou a 31 casos e foi interrompida pela conversa; outra não iniciou o servidor no prazo de 120 s. Nesta retomada, um runner anterior sem sessão interativa disponível abriu o Vite na porta 8084 e iniciou Chromium, mas não forneceu contagem/relatório final após vários minutos. Encerrei somente os processos dessa árvore de teste para evitar servidor órfão; não conto essa tentativa como aprovada nem reprovada. Em nova execução isolada, `tests/visual/favorites.spec.ts` passou 6/6 em desktop/mobile (card, persistência após recarga, remoção e limpeza).
- Não houve escrita remota, migration, commit, push ou deploy. Visitantes e produtos simbólicos seguem locais; favoritos de produtos reais usam a conta Supabase. A validação com sessão real, dois usuários isolados e produto publicado continua pendente em ECO-P1-01.
- Rechecagem read-only: `bun run catalog:check` confirmou leitura pública de lojas/categorias, sem linhas visíveis de produtos/cupons. Supabase CLI e Docker não estão instalados neste ambiente para subir uma instância descartável de Auth/Postgres; nenhum usuário ou produto de teste foi criado no projeto hospedado.

## Reexecução isolada e gates finais — 07/12/2026

- A primeira execução ampla em 8083 registrou 91/194 aprovados e 103 falhas por `ERR_CONNECTION_REFUSED`. O diagnóstico encontrou servidores Vite simultâneos no mesmo checkout, colisões ao gerar `src/routeTree.gen.ts` (`EPERM`) e um runner Playwright concluído que deixou processos headless/servidor residuais. O teste direcionado de cupons passou 5/5 em uma porta separada.
- Após encerrar somente a árvore headless ligada ao runner já concluído, a memória livre subiu de 0,78 para 1,74 GiB; o servidor de desenvolvimento do Edge em 8080 foi preservado. A execução completa isolada `PW_TEST_PORT=8085 bun run test:visual` passou 194/194 em 14,7 min, cobrindo desktop, mobile, 280 px e 1920 px. Nenhum snapshot foi atualizado.
- Gates finais: `bunx tsc --noEmit` PASS; `bun run lint` PASS; Vitest PASS (41 arquivos/246 testes, dois workers); `bun run build` PASS (client/SSR Netlify, aviso informativo `PLUGIN_TIMINGS`). Graphify foi atualizado após o registro; skills não foram modificadas.
- Nenhuma alteração em código de aplicação, snapshot, dado comercial remoto, migration, commit, push ou deploy nesta etapa. O status ECO-P1-04 continua PARCIAL/BLOQUEADO PARA HOMOLOGAÇÃO/PRODUÇÃO: owner autenticado, chave privada no host autorizado e jornada de publicação/leitura anônima seguem pendentes.

## Cadastro de produtos/cupons — fechamento da validação local — 07/12/2026

- Paridade de cupom e validação do cadastro manual foram corrigidas. Unit tests completos passaram (39 arquivos/241 testes); TypeScript, lint, build client/SSR Netlify e sincronização de skills passaram. O lint global reportou apenas três avisos Fast Refresh em preview de teste.
- Os dois novos cenários Playwright passaram em desktop/mobile (4/4), incluindo foco/ARIA do campo inválido e `maxLength` alinhado ao servidor. A execução ampla ficou **INCONCLUSIVA**: servidor dev encerrou com código 255, houve `ERR_CONNECTION_REFUSED` e, em outra rodada, `EPERM` ao gerar `routeTree.gen.ts`.
- Foram observados múltiplos Playwright simultâneos nas portas 8083/8085/8086 sobre o mesmo checkout; a geração de rotas e `test-results` são compartilhados. Não usar os resultados dessas rodadas concorrentes como aprovação da suíte visual completa. Reexecutar quando houver apenas um runner ativo; nenhuma execução concorrente foi encerrada.
- Nenhuma escrita, migration ou chamada Supabase ocorreu. O gate do método 1 segue **NÃO PASSOU**, métodos 2–5 continuam pausados, a política de retenção de auditoria ainda precisa de decisão e não foi feita medição com operador real.

## Favoritos no deploy público — 07/12/2026

- Na URL atual `https://toliso-economizai.netlify.app`, a jornada de visitante foi confirmada sem login: favoritar um produto na grade, recarregar `/ofertas` mantendo o coração marcado, abrir `/favoritos` com um item, limpar e recarregar a lista vazia. O favorito de teste foi removido; o armazenamento é local ao dispositivo e nenhuma escrita de favorito autenticado ou alteração no Supabase foi feita.
- O deploy Netlify consultado não informa branch nem commit de origem; portanto esta observação comprova o comportamento do site servido, mas não permite afirmar que ele contém as alterações deste checkout. Nenhum deploy foi iniciado.
- O produto simbólico usado estava expirado e sua compra desabilitada; a verificação prova apenas a funcionalidade de favoritos. `bun run catalog:check` não encontrou produtos/cupons públicos. A URL histórica `economizai-i6yg.netlify.app` responde 404 da Netlify; o site atual consultado é `toliso-economizai` na equipe autorizada `giuliajcarva`.
- A execução visual ampla isolada posterior passou 194/194 em `PW_TEST_PORT=8085 bun run test:visual`, conforme a seção anterior “Reexecução isolada e gates finais”. O estado de conta real continua sem homologação: falta uma sessão controlada com dois usuários e produto publicado seguro para verificar persistência Supabase e isolamento A/B.
- A consulta ao Supabase MCP encontrou apenas `app1 Projects` na organização `App ToLiso` e nenhuma branch de desenvolvimento. `create_branch` foi recusado porque branching requer plano Pro ou superior; nenhuma branch foi criada. Para autenticação Supabase real isolada, resta um projeto de teste separado, sujeito à escolha da organização e à cotação/aprovação de eventual custo.

## Supabase isolado — validação de RLS para favoritos — 07/12/2026

- A cotação de um projeto Supabase novo na organização `App ToLiso` foi US$ 0/mês. Criado `toliso-favorites-validation` na região `sa-east-1` (ref `qphnnxlrhkjpdvetwtlr`), vazio e separado do projeto principal; não houve cópia de dados de produção.
- Foram aplicados ao projeto de teste `db/schema.sql`, `db/seed-reference.sql`, `db/user-accounts.sql` e `db/restrict-account-table-privileges.sql`. Um produto fixture `qa-isolation-1` reutiliza os valores de teste de `db/verify-user-isolation.sql` e usa `example.invalid`; não é uma oferta comercial. Contagens read-only: 1 produto fixture, 2 referências de loja, 6 categorias, 0 favoritos e 0 usuários Auth.
- O teste remoto numa transação Postgres assumiu `authenticated`, definiu claims A/B, confirmou que A insere/lê o próprio favorito e que B não lê nem grava como A. O resultado passou e a transação fez `ROLLBACK`; não sobraram usuários/favoritos. Isso valida as policies hospedadas, não uma sessão assinada de Auth.
- A tentativa de `signInAnonymously` retornou “Anonymous sign-ins are disabled”; os domínios sintéticos `.test` e `example.com` foram rejeitados pelo Auth como e-mail inválido. Nenhuma conta foi criada e nenhum e-mail de verificação foi enviado. Para testar sessão da aplicação ainda é necessária uma via de autenticação controlada. Não habilitar anonymous sign-in nem enfraquecer confirmação de e-mail sem autorização específica para essa mudança no projeto de teste.

## Fallback visual público e fonte comercial — 07/12/2026

- A spec ECO-P0-01, o checklist de release e as instruções centrais de marca/copy foram reconciliados com a decisão editorial de 04/12: os produtos simbólicos já existentes podem preencher a vitrine pública sem rótulo de demonstração ou aviso de ausência. Não são evidência de preço, disponibilidade, parceria ou condição comercial. Cupons/créditos simbólicos permanecem fora da interface; loading e erro continuam distintos.
- Revisão read-only dos serviços confirmou o fallback existente para catálogo não configurado ou resposta bem-sucedida vazia; erros de backend não são substituídos. Os campos, preços, destinos e datas dos registros não foram alterados; itens expirados não foram reativados. Nenhuma lógica de aplicação mudou nesta etapa.
- Revalidação das páginas oficiais do KaBuM! e do perfil Awin ID 17729 confirmou a necessidade de cadastro/aprovação e regras específicas de cupom, divulgação de preço/estoque e mídia. A atualização oficial da Awin informa termos efetivos desde 24/11/2026 sobre coleta/uso/compartilhamento de métricas de bots/LLM por ferramentas de dados. Awin/KaBuM segue fonte condicional; autorização do domínio EconomizAI, disponibilidade/campos do feed e permissão para catálogo multiloja permanecem sem comprovação. Evidências: [ECO-P0-01](specs/ECO-P0-01-catalog/README.md).
- Validação desta passagem: alterações exclusivamente documentais; links internos e `git diff --check` passaram. `bunx prettier --check` reportou diferenças em seis documentos; o controle da versão HEAD de `docs/brand/01_BRAND_VOICE.md` também falha nesse check, então não reformatamos arquivos inteiros e criamos ruído. Não foram executados testes de aplicação, escrita no banco, operação de conta, commit, push ou deploy.

## Tarifas e orçamento de LLM — 07/12/2026

- `/admin/ia` agora coleta modo de cobrança e, para modelo pago, tarifas de entrada e saída por milhão de tokens. A configuração é associada ao modelo salvo; alterar o modelo invalida as tarifas anteriores até confirmação. Provedor cloud sem modo explícito é tratado como pago com tarifa pendente, nunca como gratuito. A faixa gratuita do OpenRouter só aceita `openrouter/free` ou sufixo `:free`.
- O modo automático prioriza endpoint local, faixa gratuita declarada, pago com tarifas e, por último, pago sem tarifas (para exibir a pendência e bloquear a chamada). Só a faixa declarada gratuita/local estima US$ 0; tarifa ausente ou par de tarifas zerado bloqueia teste/enriquecimento antes da reserva e da rede. A reserva paga usa o maior entre o piso local configurado (padrão US$ 0,02) e o custo estimado no teto de tokens solicitado. A estimativa continua local; não limita a fatura nem verifica valores/cotas do provedor.
- Descrições de provedores agora pedem conferência oficial de tarifa/cota e não prometem plano gratuito, preço por oferta ou privacidade total. `.env.example` também não classifica provedores cloud como gratuitos sem verificação.
- TypeScript e testes unitários focados passaram; o Playwright focado de chave/tarifa passou 4/4 em desktop/mobile, com chave fictícia e estado temporário isolado. Não houve chamada LLM real, leitura de credencial, gravação Supabase, migration ou deploy.
- Gates finais desta rodada: TypeScript, ESLint, Vitest (41 arquivos/252 testes), build client/SSR Netlify, Prettier focado e `git diff --check` passaram. A tentativa ampla de 196 casos começou antes do ajuste fail-closed dos tiers e foi interrompida em 114 após o servidor de teste na porta 8086 encerrar; o contexto do Playwright mostra `ERR_CONNECTION_REFUSED` em `/admin/login` mobile e não há resumo final aprovável. A versão final passou 4/4 no teste visual focado; o servidor já ativo na porta 8083 foi preservado.
- Pendências: repetir a suíte ampla quando o runner estiver estável e confirmar tarifas/planos na documentação oficial; eventual chamada real precisa de autorização, segredo server-only e limite de gasto aprovados. Estado de produção de ECO-P1-04 permanece bloqueado; nenhum preço foi consultado ou declarado como vigente.

## Remoção de módulos não operacionais da conta — 07/12/2026

- A área `/minha-conta` não apresenta mais os wireframes de carteira/créditos e indicações em resumo, navegação ou rota. O painel mantém oito seções operacionais; hashes antigos `clube` e `indicacoes` retornam à visão geral. O texto da visão geral usa a redação aprovada no `COPY.md`.
- Validação local: TypeScript, lint, build Netlify client/SSR, Graphify e o teste focado `tests/unit/account-dashboard.test.ts` (8/8) passaram. `git diff --check` passou, com avisos de normalização LF/CRLF.
- O Playwright de navegação não iniciou o servidor em 120 segundos; nenhuma asserção visual foi executada. A página protegida também não foi visualizada nesta rodada com uma sessão autenticada. Sem autenticação remota, dados de negócio, commit, push ou deploy.

## Vitrine pública sem mensagens de ausência — 07/12/2026

- Home e `/ofertas` ocultam cards, contagem e mensagens quando os filtros não encontram produtos; busca externa e limpeza dos filtros continuam disponíveis. `/cupons` oculta mensagens/grade/contagem sem itens elegíveis e mantém atalhos diretos às lojas. A página de conta também esconde o preview de categorias sem resultados. O rótulo “Conferir produtos reais” foi trocado pela expressão aprovada “Pesquisar nas lojas”.
- Atualizados os COPY/PROMPT ativos de home, catálogo, detalhe, busca, cupons e globais; as variantes antigas da matriz de estados foram marcadas como históricas. O fallback mantém os mesmos produtos simbólicos, destinos, preços, datas e regras; cupons simbólicos não são exibidos; erros continuam distintos e não viram fallback. Créditos e resgates seguem ocultos.
- TypeScript, lint, build Netlify client/SSR, Graphify, `git diff --check` e os testes unitários focados de conta/fallback (11/11) passaram.
- Playwright `search-navigation.spec.ts`: a busca externa da home e a busca sem resultados passaram em desktop/mobile; junto ao caso de produto simbólico, a primeira execução marcou 6/8. Os dois casos novos do catálogo usavam o rótulo acessível da home; esse seletor foi corrigido. A reexecução focalizada não iniciou o servidor em 120 s; a nova asserção da listagem de cupons também não foi executada. As verificações visuais finais de catálogo/cupons permanecem inconclusivas. Nenhum dado remoto, credencial, commit, push ou deploy foi alterado.

## Revalidação do cadastro admin e runner visual — 07/12/2026

- O `webServer.env` do Playwright agora zera explicitamente as configurações de LLM herdadas; `/admin/ia` passou no cenário de inserir/alterar/ativar/remover chave em desktop e mobile (2/2), sem chamada a provedor. O timeout de boot é 300 s local e permanece 120 s no CI.
- Cadastro manual e cupons: a execução serial combinada passou 23/26; três casos expiraram em gravação/navegação. Os três repetidos isoladamente passaram em desktop/mobile (6/6). O retry após resposta perdida e CRUD/reload também passaram no lote; nenhum snapshot foi atualizado.
- TypeScript, `bun run lint` e `git diff --check` passaram após o ajuste. A suíte visual completa não foi repetida; a rodada ampla anterior registrou 192/194 antes do isolamento explícito das credenciais.
- Nenhuma escrita/migration Supabase ocorreu. Homologação do caminho 1 segue pendente; métodos 2–5 permanecem pausados até o funcionamento perfeito do método 1. Retenção de auditoria e medição real de produtividade ainda dependem de decisão/evidência.
- Na retomada seguinte, já havia Playwright/Vite concorrentes nas portas 8087 e 8089; não foi iniciada outra suíte ampla nem encerrado processo de outro runner. Repetir a suíte completa após liberar o checkout.

## Rechecagem após falha de transformação do Vite — 07/12/2026

- A tentativa ampla posterior enumerou 204 casos e terminou sem relatório aprovável. O Vite apontou marcadores de merge temporários em `src/routes/ofertas.index.tsx` e `src/services/extraction/ai-enrichment.server.ts`; a execução também registrou perda do servidor e `ERR_CONNECTION_REFUSED`. Não tratar esses resultados como falhas funcionais dos formulários.
- Após a resolução local desses marcadores, `bunx tsc --noEmit`, `bun run lint`, Vitest (41 arquivos/256 testes), `bun run build`, `graphify update .` e `git diff --check` passaram. No reteste visual focado, os três casos desktop de cupom passaram; o processo de teste perdeu o identificador de sessão antes de recuperar o resultado mobile. Havia outros servidores de teste ativos no mesmo checkout, então não iniciei outro runner nem encerrei processos alheios.
- Nenhum snapshot foi atualizado nem houve escrita/migration Supabase nesta rechecagem. A homologação remota do método 1 segue **NÃO PASSOU**; métodos 2–5 continuam pausados. A retestagem visual mobile e a suíte ampla permanecem pendentes de checkout livre.
- Revalidação adicional de `/admin/ia` após a resolução do merge: 8/8 Playwright em desktop/mobile (chave, tarifas, navegação por teclado e contraste), na porta isolada 8106. TypeScript, lint, Vitest 41/256, build client/SSR Netlify e `graphify update .` passaram. A bateria global não foi repetida após o merge.
