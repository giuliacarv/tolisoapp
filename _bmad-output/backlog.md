# Backlog operacional único — finalização do MVP

Prioridades: P0 bloqueia a proposta central, segurança ou publicação; P1 é relevante e precisa ser resolvido/avaliado antes da release; P2 pode seguir após a primeira liberação; P3 é pós-MVP. Status não equivale a conclusão: somente evidência recente fecha o item.

## P0 — bloqueadores

### ECO-P0-01 — Aprovar conteúdo comercial verificável

- Requisito: REQ-CAT-01, REQ-CAT-02, REQ-CAT-03 e REQ-OPS-01.
- Problema/evidência: consulta de somente leitura ao projeto Supabase app1 Projects em 02/12/2026 retornou 2 lojas, 6 categorias, 0 produtos e 0 cupons. Nenhuma oferta comercial pode ser demonstrada com esses dados. A triagem oficial registra KaBuM! via Awin como primeiro candidato condicional: o programa tem regras visíveis de preço/cupom e a rede oferece feeds para portais de ofertas, mas ainda faltam aprovação do domínio, confirmação do feed específico e compatibilidade do contrato local de loja/link.
- Status: BLOQUEADA pela escolha de uma fonte autorizada e pela evidência de permissão de uso. O usuário assumiu a responsabilidade editorial e definiu uma meta aproximada de 20 registros totais (DEC-013).
- Dependências: fonte específica, evidência de licença/permissão, regra de revisão alinhada à fonte e configuração de acesso público. Para KaBuM/Awin, também confirmar aprovação do domínio, disponibilidade/escopo do feed, regras de IA e coleta de tráfego LLM dos termos atuais, e contrato local para novo ID de loja e deep link rastreado. A divisão entre produtos e cupons é flexível; cupons são opcionais (DEC-012) e não se inventam itens para atingir a meta.
- Escopo: processo editorial simples, manifesto e validação de fonte, preço, disponibilidade, loja, destino e expiração. Sem scraping. O painel próprio foi solicitado em 03/12 e tem planejamento separado em ECO-P1-04; não substitui a exigência de fonte autorizada nem bloqueia a publicação pelo processo editorial atual.
- Aceite: itens incluídos no lançamento têm fonte e autorização registradas, revisão recente, validade vigente, destino correto e leitura pública; expirados deixam de aparecer. A meta aproximada é de 20 registros totais, limitada ao que for verificável; itens não comprovados não entram para completar volume.
- Testes: validação local do manifesto/SQL; bun run catalog:check com configuração pública; jornada Playwright no catálogo vivo; revisar URL e expiração.
- Fluxo/agente: BMAD PO registra decisões; pesquisa manual pode usar IA para localizar candidatos; o usuário verifica elegibilidade do domínio, direitos e cada item. Verificar primeiro KaBuM! via Awin, sem criar conta ou aceitar termos automaticamente; usar as perguntas pendentes na spec e confirmar a autorização para catálogo multiloja e IA. DZHNG write-spec e implement-spec; Codex para mudanças e verificação.
- Evidência de conclusão: registrar IDs/contagem sem incluir segredo, origem, data da checagem e rota pública. Sem escrita remota nesta missão.

### ECO-P0-02 — Comprovar ciclo real de Auth e entrega de e-mail

- Requisito: REQ-ACC-01 e REQ-ACC-02.
- Problema/evidência: em 03/12/2026, a responsável confirmou a validação do e-mail e a captura mostra o painel `/minha-conta` autenticado. O diagnóstico SMTP também registrou a entrega de uma mensagem de recuperação na caixa de entrada controlada.
- Status: EM HOMOLOGAÇÃO. O modelo **Reset password** por código foi salvo no Supabase de produção e conferido após recarregar. Falta realizar uma nova solicitação no site e validar entrega do código, troca de senha, login, recarga e logout.
- Dependências: uma conta controlada para testar recuperação e novo login; a responsável opera a troca de senha e não compartilha senha ou código no chat.
- Escopo: cadastro, mensagem entregue, confirmação, login, refresh, logout, recuperação e redefinição em origem configurada.
- Aceite: código chega à caixa controlada; cadastro/confirmação, login, refresh, logout, recuperação e redefinição funcionam na origem final sem segredos em URL; cookies e respostas privadas atendem a origem final.
- Atualização local de 04/12/2026: gestão de conta permite troca de senha autenticada com revalidação da senha atual, retorna ao perfil após confirmação de e-mail e preserva as ações de sessão/exportação. Typecheck, build, testes focados e navegação de callback passaram; a validação real com conta controlada continua pendente e o item permanece EM HOMOLOGAÇÃO.
- Atualização local de 04/12/2026 — login: OAuth Google foi integrado ao cadastro e à entrada com PKCE, aceite dos termos e callback seguro; login por e-mail/senha permanece disponível. A tela travada foi ligada ao cache Vite obsoleto e voltou a hidratar após reotimização. O launcher foi ajustado para respeitar `VITE_*` do `.env.local`, mas as variáveis Supabase estão sem configuração neste ambiente. TypeScript, lint e build passaram; nenhum teste automatizado ou fluxo de conta real foi executado. OAuth ainda requer Client ID/secret e callbacks permitidos no Supabase; ECO-P0-02 continua EM HOMOLOGAÇÃO.
- Atualização de 07/12/2026 — gestão de conta: TOTP permanece integrado ao perfil/login e as operações privadas exigem AAL2 quando aplicável. A exclusão foi corrigida para enviar OTP de login ao e-mail confirmado com criação de usuário desabilitada, verificar pelo tipo `email` em cliente temporário e comparar o ID ao titular da sessão. Contas administrativas ativas são bloqueadas; falhas na checagem também impedem exclusão. Perfil/favoritos/histórico usam cascatas existentes; dados locais são limpos apenas no navegador atual. A minuta interna está em `docs/legal/politica-retencao-e-exclusao-minuta.md`, sem aprovação jurídica ou publicação. Em conferência somente de leitura, o template **Magic Link or OTP** remoto já estava genérico e correspondia ao arquivo local; nenhuma alteração foi salva nesta continuação. Entrega e exclusão ainda não foram homologadas. RLS das tabelas de conta foi verificada em leitura; as tabelas administrativas ainda não constam nas migrations remotas. Nenhuma conta real foi apagada. A homologação de OTP/e-mail, chave privada e sessão após exclusão permanece pendente. Canal geral para pedidos de privacidade e contato do encarregado também seguem pendentes. Decisão: DEC-015. Validação local: TypeScript, lint, 209 testes, build SSR/client Netlify e Graphify passaram; visual local 122/122 em desktop, mobile e extremos responsivos, sem testes de escrita administrativa; a suíte completa anterior passou 154/154. O build recente não emitiu `INEFFECTIVE_DYNAMIC_IMPORT`. Isso não substitui a homologação real de Auth/e-mail.
- Testes: Playwright/browser com conta controlada, logs de status sem conteúdo sensível, URL/cookies e logout; repetir em desktop/mobile.
- Fluxo/agente: DZHNG write-spec/write-tests; Claude pode planejar; Codex valida implementação; usuário controla o e-mail e o provedor.
- Evidência de conclusão: origem, deploy e resultado por jornada; registrar apenas status de entrega e resultados, sem endereço, corpo, código ou credenciais.

### ECO-P0-03 — Ligar hospedagem e domínio na conta autorizada

- Requisito: REQ-REL-01.
- Problema/evidência: verificações HTTP históricas encontraram `economizai-i6yg.netlify.app` ativo. Em 07/12/2026, o painel Netlify mostrou o projeto `economizai-i6yg` na equipe pessoal `giuliajcarva`; não foi feita alteração.
- Status: BLOQUEADA para administração/homologação do deploy até acesso autorizado; a disponibilidade histórica do site não comprova configuração, deploy ou fluxo de Auth atuais.
- Dependências: para administrar ou publicar, usar a conta de infraestrutura `app1@grupometha.com.br` definida no projeto. A equipe disponível continua sendo pessoal, não a conta/equipe autorizada. Teste com conta controlada ainda requer acesso ao e-mail de teste e configuração privada somente no servidor.
- Escopo: site Netlify correto, variáveis permitidas, origem pública, callbacks Auth, HTTPS, cache e rollback.
- Aceite: projeto correto está ligado à conta autorizada; build SSR, smoke tests e Auth passam na origem final; rollback documentado.
- Testes: bun run build, smoke HTTP no domínio, fluxos Auth, resposta/cabeçalhos e rollback de homologação.
- Fluxo/agente: workflow Netlify apenas após a conta correta estar conectada e autorização explícita; Codex/Claude preparam a configuração local.
- Evidência de conclusão: ID do site não secreto, domínio, deploy e smoke test. Não criar site em conta diferente.

### ECO-P0-04 — Revisar documentos de uso e privacidade antes de publicar

- Requisito: REQ-PRIV-01.
- Problema/evidência: o documento existente classifica a Política de Privacidade como provisória e aguarda revisão jurídica; não há aprovação jurídica registrada.
- Status: BLOQUEADA por revisão profissional/decisão do responsável.
- Dependências: revisão do responsável legal; confirmar finalidade, retenção, cookies, contato e transparência comercial. A minuta interna de retenção está em `docs/legal/politica-retencao-e-exclusao-minuta.md`; razão social/CNPJ, canal de privacidade, encarregado (se aplicável), logs de Auth/access logs, plano Netlify e retenção de cópias internas seguem pendentes. Em leitura no Dashboard Supabase (07/12), o projeto está no Free, sem backups programados, e a documentação informa retenção de 1 dia para logs de API/banco; a Netlify documenta no mínimo 24 horas para logs de Functions, até 7 dias em certos planos. Isso não comprova o plano do site nem a retenção de toda a infraestrutura.
- Escopo: revisar Termos, Privacidade e Cookies e alinhar texto com integrações reais.
- Aceite: versão publicada foi revisada por pessoa competente; consentimento, links e prática correspondem ao app; pendências legais estão resolvidas.
- Testes: revisar links, texto/rotas, estados de consentimento e alinhamento com arquitetura; não declarar aprovação jurídica pelo agente.
- Fluxo/agente: dono do produto/legal revisa; skill docs-gov apenas auxilia consistência.
- Evidência de conclusão: responsável e versão/data de aprovação sem armazenar dados pessoais desnecessários.

## P1 — importantes antes da liberação

### TOLISO-COPY-01 — Reestruturação editorial do Tô Liso

- Origem: dossiê `TOLISO_DOSSIE_COPY_V1`, aprovado pela responsável; executado localmente em 04/12/2026.
- Status: implementação local concluída. O follow-up visual premium foi validado localmente em 04/12; nenhum deploy foi feito.
- Escopo concluído: documentos `docs/brand/` e `docs/copywriting/`, governança em `AGENTS.md` e `CLAUDE.md`, home, ofertas, cupons, páginas de conteúdo/conta, SEO e componentes globais; fluxos legados de resgate/saldo fictícios foram retirados. O fallback dos produtos simbólicos existentes aparece na vitrine pública apenas quando a fonte não existe ou retorna vazio; erro de backend não é mascarado.
- Escopo editorial autorizado em 04/12/2026: o conjunto simbólico de produtos já existente pode preencher a vitrine pública como apresentação final, sem rótulo de demonstração, aviso de pré-lançamento ou ausência de ofertas. Não criar nem alterar registros, preços, descontos, validade, lojas ou URLs; não usar esses dados como prova comercial. Cupons e créditos simbólicos seguem fora da superfície pública. Supabase tinha 0 produtos e 0 cupons reais na última leitura; o catálogo comercial real e a autorização continuam dependendo de ECO-P0-01.
- Aceite local: sem linguagem de demonstração nas superfícies públicas auditadas; produtos simbólicos permanecem marcados como expirados e com CTA principal desabilitado; contagem/promessa de disponibilidade só aparece para produtos elegíveis; erro de backend segue separado do fallback.
- Validação final do follow-up visual: TypeScript, lint global, build, `git diff --check` e Graphify PASS; Playwright: 56/56 design system/admin, 6/6 home/login/produto, 2/2 contraste, 2/2 snapshots dos extremos responsivos. Os baselines 280/1920 foram atualizados após revisão visual independente por causa do redesign de marca intencional; XS é stress test, não referência tipográfica. A execução mais ampla de Vitest no fluxo teve 9 falhas/173 casos e não foi repetida para esta etapa sem alterações de domínio.
- Publicação: nenhuma. O checkout contém outras mudanças locais anteriores de Auth/admin e não foi preparado commit seletivo nesta tarefa.

### TOLISO-UI-01 — Redesign visual premium

- Origem: solicitação explícita da responsável para aplicar a skill `top-design` ao site inteiro; trabalho local em 04/12/2026.
- Status: concluído localmente; pendente apenas da decisão da responsável de publicar junto com o restante do trabalho. Sem push, merge ou deploy.
- Escopo: identidade visual e ritmo das seções Solaris; cards de categoria/produto; empty state de cupons; conta/login; suporte/legal; chrome admin e fallback de miniaturas. Copy aprovada, dados, status, preços, datas, links, regras operacionais e segurança permaneceram intactos.
- Revisão independente: 8/10; baseline desktop wide aprovada, XS somente como stress test. A repetição de linhas Playwright nas capturas admin é do sandbox local de testes, não dado comercial. Evidência: relatório `settled-review.md` e screenshots em `.codex/visualizations/2026/12/04/01a23dac-bfe7-71a1-bf8c-62c7b50aba24/top-design-review/`.
- Aceite local: TypeScript/lint/build passaram; 56 verificações visuais de páginas, overflow, estados e contraste passaram; os dois snapshots responsivos foram atualizados após aprovação independente e passam na reexecução.
- Follow-up 04/12: estado autenticado do header agora combina “Minha conta”, ícone de perfil e tratamento claro, em desktop e mobile; visitante continua com “Entrar”. TypeScript, ESLint/Prettier focados e Graphify passaram. Não foi possível homologar sessão visual real porque o Supabase não está configurado neste ambiente local.

### ECO-P1-01 — Validar conta privada no host final

- Requisito: REQ-ACC-02, REQ-ACC-03 e REQ-ACC-04.
- Problema/evidência: SQL transacional A/B com rollback passou segundo `db/README.md`; a jornada UI com duas contas no host final não foi comprovada. A leitura atual encontrou zero produtos publicados e tabelas privadas vazias.
- Status: PARCIAL. Validar a interface com duas contas controladas. Testar favoritos e histórico com produtos reais ou em ambiente isolado.
- Evidência local em 04/12/2026: corrigido o armazenamento de favoritos simbólicos por usuário e a combinação com favoritos Supabase; 8 testes unitários e os casos de favoritar, persistir, remover e limpar no catálogo conectado passaram (4/4 desktop/mobile). A suíte visual completa anterior ficou 97/152 antes da ampliação dos casos de favoritos; teve falhas fora do cenário focado e perdas do servidor local. Consulta read-only ao Supabase `app1 Projects` confirmou 0 produtos, 0 perfis e 0 favoritos; URL e chave publicável foram configuradas no `.env.local` ignorado pelo Git. Build e lint/format focados passaram. Os gates globais atuais têm erros de tipo/formatação e 5 falhas Vitest em módulos administrativos. A validação autenticada com duas contas e produtos reais permanece pendente.
- Segurança do fluxo remoto: políticas RLS de `user_favorites` limitam leitura/remoção ao titular e inserção a titular + produto existente; o serviço usa `ignoreDuplicates` para inserção idempotente. Não houve alteração de policy ou schema.
- Rechecagem read-only em 05/12/2026 confirmou que produtos, perfis e favoritos continuam vazios; a homologação com contas reais segue sem dados para o teste.
- Aceite: dois usuários isolados; perfil/favoritos/histórico não cruzam; visitante permanece local; importação limita a 12 produtos públicos; ações mostram resultado atualizado.
- Testes: sessão em dois perfis/navegadores, favoritos, histórico, remoção, importação e cookies; consultar logs sem PII.
- Fluxo/agente: systematic-debugging somente se ocorrer falha; security-best-practices e skill Supabase para revisão.

### ECO-P1-02 — Decidir proteção contra senhas vazadas

- Requisito: REQ-ACC-01 e política de risco do produto.
- Problema/evidência: registro existente diz que o Auth está em plano Free e o controle de senhas vazadas só está no plano Pro ou acima.
- Status: DECISÃO DO RESPONSÁVEL PENDENTE; nenhum upgrade iniciado.
- Dependências: decisão se upgrade é obrigatório para lançamento e aprovação explícita de custo, se aplicável.
- Aceite: decisão registrada e risco aceito ou recurso habilitado no plano autorizado; não desabilitar confirmação para mascarar a lacuna.
- Testes: verificar configuração e documentação no plano selecionado.

### ECO-P1-03 — Restringir grants públicos e defaults do catálogo

- Requisito: REQ-OPS-01 e menor privilégio nas tabelas públicas.
- Problema/evidência: consulta somente de leitura de `information_schema.role_table_grants` em 02/12/2026 encontrou `TRUNCATE`, `REFERENCES` e `TRIGGER` para `anon` e `authenticated` nas tabelas `stores`, `categories`, `products` e `coupons`. RLS não restringe `TRUNCATE`; nenhum caminho REST para executá-lo foi comprovado.
- Status: migration validada em banco descartável PGlite (PostgreSQL 19.0), com instalação limpa, atualização e reaplicação. Ambos os papéis conservaram apenas `SELECT`, a nova tabela de controle nasceu sem grants da API e as políticas filtraram os registros do ensaio. A aplicação no Supabase aguarda autorização.
- Aceite: após autorização e aplicação controlada, os papéis da API têm somente `SELECT` nas quatro tabelas, as políticas continuam limitando a leitura a conteúdo ativo e vigente e futuras tabelas criadas por `postgres` em `public` exigem grants explícitos para a API.
- Testes: revisar migration; repetir consulta de grants e policies em leitura; validar REST público apenas quando ambiente estiver configurado. Não usar service role nem inferir exploração.
- Fluxo/agente: Supabase security review + Codex; nenhuma execução remota nesta missão.

### ENG-001 — Concluir configuração compartilhada de engenharia

- Requisito: entregáveis da missão de engenharia autônoma.
- Problema/evidência: o setup BMAD/DZHNG e as skills foram adicionados nesta branch; mirror e quality gates ainda precisam da validação final desta execução.
- Status: CONCLUÍDA e publicada na `main` em 03/12/2026.
- Escopo: arquivos de contexto, skill de roteamento, espelho Claude, auditoria e verificações locais.
- Aceite: sync idempotente, check por hash limpo, referências sem links quebrados, status BMAD current, testes do projeto relatados sem afirmar compatibilidade de agentes não iniciados.
- Testes: duas sincronizações e `bun run check:agent-skills` passaram com 57 bundles e SHA-256 idêntico; BMAD `current=true`; `quick_validate.py` passou; links locais passaram. `tsc`, lint, 14 arquivos/75 testes Vitest, build client/SSR e Playwright completo (94) passaram. Após o fix do hero, 34 testes visuais direcionados passaram. Nenhum snapshot foi atualizado.
- Fluxo/agente: tolisoapp-engineering / Codex.
- Resultado/evidências: arquivos listados em `_bmad-output/README.md`; grafo atualizado; status Git e lockfile conferidos. Compatibilidade runtime de novas sessões Claude/Antigravity segue não testada; catálogo REST segue bloqueado por ausência de configuração local.

### ECO-P1-04 — Painel administrativo do catálogo

- Atualização de 04/12/2026, a pedido da responsável: [cadastro manual e proteção das edições](specs/ECO-P1-04-admin/slices/09-cadastro-manual.md) implementados localmente. Formulário curto em Produtos/Ofertas, retentativa idempotente, proteção contra perda de dados/refetch/navegação e conflito por versão. A homologação remota permanece pendente; evidências atuais em `specs/ECO-P1-04-admin/verification.md`.

- Login local — 04/12/2026: persona ausente agora é `anonymous`, abrindo `/admin/login` e exigindo entrada explícita no sandbox local. O OTP Supabase real não foi exercitado porque este checkout não tem variáveis públicas Supabase carregadas no ambiente Vite. ECO-P1-04 permanece PARCIAL; ver `specs/ECO-P1-04-admin/verification.md`.
- Requisitos: REQ-ADM-01 a REQ-ADM-06, REQ-CAT-01/02/03 e REQ-OPS-01.
- Origem: solicitação explícita de 03/12/2026 para planejar painel profissional no próprio app; DEC-014.
- Status: PARCIAL — os três achados P1 da revisão histórica têm correções em código/SQL local: o repositório usa RPCs com Supabase configurado; o sandbox exige desenvolvimento, `ADMIN_LOCAL_SANDBOX=true` e origem localhost; a revisão comercial é ligada ao payload no servidor e no SQL. Os testes focados de banco/domínio/auth/extrator passaram 49/49 em 06/12, incluindo integração PGlite local. A persistência e publicação em Supabase real seguem sem homologação; migrations e Storage permanecem locais. Ver [evidência atual](specs/ECO-P1-04-admin/verification.md) e [revisão histórica](specs/ECO-P1-04-admin/review-antigravity.md).
- Escopo: operação Solaris em /admin, papéis owner/editor, lista e visão geral, rascunhos privados, editor/prévia, conferência, publicação atômica/pausa/arquivamento e auditoria; complemento com imagens, lojas/categorias/fontes e cupons.
- Aceite: responsável gerencia uma oferta de ponta a ponta; usuário comum não acessa nem escreve; rascunho não vaza; edição não muda publicado; falha, conflito, duplicidade e expiração têm comportamento comprovado; IDs e dados atuais preservados.
- Plano e fatias: [ECO-P1-04-admin](specs/ECO-P1-04-admin/README.md). Uma única fonte do plano; sem backlog paralelo.
- Dependências de ativação: fonte/uso de imagem autorizados, owner confirmado e provisionado de forma controlada, grants/migrations autorizados e Netlify na conta correta. Desenvolvimento isolado pode preceder essas dependências quando solicitado.
- Validação local mais recente — 07/12/2026: `/admin/ia` permite ao owner testar provedor configurado com enriquecimento global desligado; o teste reserva orçamento sem ativar a IA. TypeScript, lint, Vitest (33 arquivos/209 testes), build client/SSR Netlify, Graphify e suíte visual (154/154, desktop/mobile/280 px/1920 px) passaram. O aviso `INEFFECTIVE_DYNAMIC_IMPORT` foi removido; uma execução reportou `PLUGIN_TIMINGS`. Nenhum provedor real ou fluxo comercial remoto foi testado; Supabase real, migrations e Storage permanecem pendentes.
- Limite de custo de IA: o total diário persiste chamadas e reservas locais (padrão configurável de US$ 0,02 por chamada não local); tokens retornados e estimativas por token não entram nesse agregado. “Est.” representa a reserva local, não a fatura. Endpoints customizados continuam sem confirmação de tarifa.
- Próxima ação: com autorização explícita, revisar e aplicar `db/admin-workspace.sql` e `db/admin-storage.sql` na conta Supabase do app, provisionar operador e comprovar gravação, publicação, retirada e leitura anônima em ambiente isolado. Sem isso, ECO-P1-04 permanece PARCIAL/BLOQUEADA PARA PRODUÇÃO; nenhum workflow autoriza migration ou deploy.
- Auditoria contra a missão integral fornecida pelo usuário: [parecer de aderência](specs/ECO-P1-04-admin/mission-assessment.md). Execução PARCIAL; além dos três P1 iniciais, identificados vínculo automático por título e recuperação silenciosa de arquivo corrompido; rejeição de IA mantém valor sem proveniência. Unitários atuais 23/23; aceites comerciais, segurança externa completa e produtividade/custo não homologados.
- Revisão de `/admin/ia` em 04–05/12: autorização owner, gestão segura de chaves/endpoints, estados e histórico sanitizados, e feedback correto quando a mutação é confirmada mas a recarga falha. A rechecagem passou nos 14 casos de `admin-operations.spec.ts` desktop/mobile; a suíte completa mais recente passou todos os 32 casos administrativos (146/154 no total, oito falhas em conta/cadastro). TypeScript, lint, Vitest 192/192 e build passaram na validação integrada. Detalhes em `specs/ECO-P1-04-admin/verification.md`. O par editorial 36 segue não aprovado; nenhum provedor real foi chamado.
- **Rechecagem corretiva em 05/12/2026 — atualização mais recente:** os P1 de código da missão foram corrigidos localmente: publicação exige revisão/versão/referência de permissão e domínio da loja; cupons usam snapshot comercial invalidado por mudança; vínculo a produto é sempre explícito; JSON corrompido falha sem sobrescrita; rejeitar IA limpa o valor; DNS fica pinado ao IP validado; domínio desconhecido não é consultado; captura reserva idempotência antes do processamento. A integração Supabase existe em RPC/SQL, mas migrations e Storage não foram aplicados. Matriz detalhada em `specs/ECO-P1-04-admin/verification.md` e rechecagem em `mission-assessment.md`.
- **Validação atual:** `bunx tsc --noEmit`, `bun run lint`, `bun run build` e `bun run check:agent-skills` PASS; Vitest serial 30 arquivos/192 testes PASS; `bun run test:visual` terminou em 146/154. Todos os 32 testes visuais admin passaram (desktop/mobile); os 8 restantes falharam em conta/cadastro: login sem configuração Supabase e seletor de cadastro com rótulo divergente. Extremos 280 px/1920 px passaram. A suíte visual global permanece NÃO APROVADA. Build mantém aviso `INEFFECTIVE_DYNAMIC_IMPORT` em `admin-repository.server.ts`.
- **Nota de dados locais:** a primeira execução visual antes do isolamento usou `.local-admin-data/operations.json` e gravou registros de teste no sandbox local, não no Supabase. O arquivo foi preservado por poder conter dados de trabalho; não tentar limpar sem identificar com segurança os registros. Desde então, Playwright usa arquivo temporário único e ignora testes admin mutáveis quando o alvo Supabase/URL é explícito.
- **Próxima ação:** após a responsável aprovar fonte/uso de dados e provisionar a conta owner, revisar e aplicar migrations/Storage na conta Supabase autorizada, depois homologar a jornada remota com leitura pública no Netlify autorizado. Até lá, ECO-P1-04 permanece PARCIAL e BLOQUEADA PARA PRODUÇÃO; nenhuma operação remota é autorizada por este item.

## P2 — melhorias não bloqueadoras

### ECO-P2-01 — Completar matriz de acessibilidade e browsers

- Requisito: qualidade de jornada.
- Problema/evidência: registros anteriores cobriram resoluções e contraste em áreas específicas; não equivalem a auditoria integral de acessibilidade ou cross-browser.
- Status: EM ANDAMENTO; foco, contraste, nomes acessíveis e referências ARIA têm correções locais em AUD-011 a AUD-016; axe percorreu 16 rotas em Chromium, Firefox e WebKit sem violações automáticas.
- Aceite: matriz de teclado, leitor de tela, foco, contraste e browsers prioritários; defeitos têm issue e teste proprietário.
- Testes: `bun run test:visual` passou com 104/104 testes em desktop, mobile, 280 px e 1920 px; typecheck, lint, Vitest (14 arquivos/75 testes) e build passaram. Axe-core 4.14.1 verificou 48 combinações (16 rotas × Chromium, Firefox e WebKit) sem violações reportadas. A regressão de contraste cobre nove rotas, incluindo detalhe de produto/cupom, 404 e opção focada do seletor em `/contato`.
- Limites e próximo passo: o axe marcou contraste como incompleto em diversas páginas; portanto, os 48 resultados não equivalem a contraste integral. Não houve leitor de tela real. No runner padrão WebKit/Windows, o primeiro Tab nas rotas `/`, `/ofertas` e `/entrar` focou `#sol-search`, `#busca-catalogo` e o campo de e-mail, respectivamente, saltando o link de salto; Chromium e Firefox focaram o link primeiro. Reavaliar em Safari/macOS com as preferências de teclado do usuário-alvo e leitor de tela real.
- Evidência adicional 06/12/2026: typecheck, lint, Vitest (202/202) e build passaram. `bun run test:visual` passou 122/122 em alvo local separado com Supabase vazio, mas os testes `admin-*.spec.ts` foram omitidos pela proteção do runner para alvos explícitos; a evidência administrativa 32/32 está em ECO-P1-04/verification.md. Um primeiro passe ficou em 121/122 por timeout isolado no cadastro mobile; três repetições focadas e a suíte visual completa subsequente passaram. A matriz segue EM ANDAMENTO pelos limites de leitor de tela/Safari registrados acima.
- Evidência adicional 07/12/2026: a suíte visual completa passou 154/154, incluindo desktop, mobile, 280 px e 1920 px. Isso valida a regressão responsiva local; não reavalia o primeiro Tab no WebKit/Windows nem substitui Safari/macOS ou leitor de tela real. ECO-P2-01 permanece EM ANDAMENTO.
- Fluxo/agente: Antigravity QA preferencial; DZHNG review registra evidência.

## P3 — pós-MVP

### ECO-P3-01 — Avaliar crédito, pagamentos, resgates, IA, comparação de preços e alertas

- Requisito: novo escopo, fora deste MVP.
- Status: NÃO INICIADA.
- Aceite: PRD próprio com modelo de negócio, fonte, backend seguro, autorização e critérios antes de qualquer implementação.

## Ordenação executável

1. ECO-P0-01 conteúdo e decisão do catálogo; nenhuma escrita até fonte autorizada.
2. ECO-P0-02 concluir redefinição da senha, novo login, recarga e logout na origem ativa.
3. ECO-P0-03 documentar rollback e usar a conta Netlify autorizada quando houver operação de publicação.
4. ECO-P0-04 revisão legal profissional.
5. ECO-P1-03 revisar e aprovar correção de grants; aplicar somente com autorização de banco e verificar grants/policies.
6. ECO-P1-01 sessão real e isolamento visual no host final.
7. ECO-P1-02 decisão do plano de proteção de senhas.

Não há P0 local reproduzível identificado nesta auditoria. Não realizar correção de app sem defeito comprovado; trabalhar apenas em itens locais de engenharia já autorizados.

### Evidência adicional ECO-P0-02 — 03/12/2026
Entrega real localizada no spam e conversa movida para caixa de entrada, com aviso de classificação futura do Gmail. Conta afetada confirmada segundo leitura de auth.users. Template remoto sem código corrigido e Site URL pública salva. Ciclo completo permanece PARCIAL: login, refresh, logout e recuperação ainda não comprovados. Detalhes em db/auth-templates/README.md.

### Atualização ECO-P0-02/ECO-P0-03 — 03/12/2026
A responsável confirmou recebimento do código de cadastro e compartilhou captura do painel autenticado no site público. Smoke HTTP somente leitura encontrou as rotas de conta disponíveis e `private, no-store`; Supabase está `ACTIVE_HEALTHY`. O site Netlify está ativo, mas a conexão consultada pelo agente pertence a equipe pessoal individual, incompatível com a conta app exigida. O deploy não foi alterado. Próximo bloqueio operacional: reconectar à conta `app1@grupometha.com.br`; em seguida homologar reset/login/refresh/logout e fluxo A/B. O catálogo e as tabelas de conta estão vazios, portanto favoritos/histórico de UI não devem receber fixtures no ambiente ativo.

### ECO-P0-02 — Evidência antispam adicional em 03/12/2026
SPF/DKIM/DMARC PASS; PTR/A e TLS conferem. Teste novo de recuperação entregue em INBOX na caixa controlada após retirada do spam. Message-ID ausente na origem em três amostras, suprido pelo Gmail; ajuste exige acesso à origem/submissão SMTP. Diagnóstico e solicitação ao suporte (não enviada): db/auth-templates/smtp-delivery-diagnostic.md. Reputação global e segunda caixa/provedor não verificados. Não classificar como solução global de spam.
