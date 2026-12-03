# Backlog operacional único — finalização do MVP

Prioridades: P0 bloqueia a proposta central, segurança ou publicação; P1 é relevante e precisa ser resolvido/avaliado antes da release; P2 pode seguir após a primeira liberação; P3 é pós-MVP. Status não equivale a conclusão: somente evidência recente fecha o item.

## P0 — bloqueadores

### ECO-P0-01 — Aprovar conteúdo comercial verificável

- Requisito: REQ-CAT-01, REQ-CAT-02, REQ-CAT-03 e REQ-OPS-01.
- Problema/evidência: consulta de somente leitura ao projeto Supabase app1 Projects em 02/12/2026 retornou 2 lojas, 6 categorias, 0 produtos e 0 cupons. Nenhuma oferta comercial pode ser demonstrada com esses dados. A triagem oficial registra KaBuM! via Awin como primeiro candidato condicional: o programa tem regras visíveis de preço/cupom e a rede oferece feeds para portais de ofertas, mas ainda faltam aprovação do domínio, confirmação do feed específico e compatibilidade do contrato local de loja/link.
- Status: BLOQUEADA pela escolha de uma fonte autorizada e pela evidência de permissão de uso. O usuário assumiu a responsabilidade editorial e definiu uma meta aproximada de 20 registros totais (DEC-013).
- Dependências: fonte específica, evidência de licença/permissão, regra de revisão alinhada à fonte e configuração de acesso público. Para KaBuM/Awin, também confirmar aprovação do domínio, disponibilidade/escopo do feed, regras de IA e coleta de tráfego LLM dos termos atuais, e contrato local para novo ID de loja e deep link rastreado. A divisão entre produtos e cupons é flexível; cupons são opcionais (DEC-012) e não se inventam itens para atingir a meta.
- Escopo: processo editorial simples, manifesto e validação de fonte, preço, disponibilidade, loja, destino e expiração. Não construir scraping ou painel admin sem necessidade demonstrada.
- Aceite: itens incluídos no lançamento têm fonte e autorização registradas, revisão recente, validade vigente, destino correto e leitura pública; expirados deixam de aparecer. A meta aproximada é de 20 registros totais, limitada ao que for verificável; itens não comprovados não entram para completar volume.
- Testes: validação local do manifesto/SQL; bun run catalog:check com configuração pública; jornada Playwright no catálogo vivo; revisar URL e expiração.
- Fluxo/agente: BMAD PO registra decisões; pesquisa manual pode usar IA para localizar candidatos; o usuário verifica elegibilidade do domínio, direitos e cada item. Verificar primeiro KaBuM! via Awin, sem criar conta ou aceitar termos automaticamente; usar as perguntas pendentes na spec e confirmar a autorização para catálogo multiloja e IA. DZHNG write-spec e implement-spec; Codex para mudanças e verificação.
- Evidência de conclusão: registrar IDs/contagem sem incluir segredo, origem, data da checagem e rota pública. Sem escrita remota nesta missão.

### ECO-P0-02 — Comprovar ciclo real de Auth e entrega de e-mail

- Requisito: REQ-ACC-01 e REQ-ACC-02.
- Problema/evidência: em 03/12/2026, a responsável confirmou que recebe o código de cadastro e a captura anexada mostra o painel `/minha-conta` autenticado no domínio público. Ainda não há evidência de recuperação, novo login, refresh ou logout.
- Status: EM ANDAMENTO; envio do código inicial e sessão no painel foram confirmados por relato/captura.
- Dependências: uma conta controlada para testar recuperação e novo login; a responsável opera a troca de senha e não compartilha senha ou código no chat.
- Escopo: cadastro, mensagem entregue, confirmação, login, refresh, logout, recuperação e redefinição em origem configurada.
- Aceite: código chega à caixa controlada; cadastro/confirmação, login, refresh, logout, recuperação e redefinição funcionam na origem final sem segredos em URL; cookies e respostas privadas atendem a origem final.
- Testes: Playwright/browser com conta controlada, logs de status sem conteúdo sensível, URL/cookies e logout; repetir em desktop/mobile.
- Fluxo/agente: DZHNG write-spec/write-tests; Claude pode planejar; Codex valida implementação; usuário controla o e-mail e o provedor.
- Evidência de conclusão: origem, deploy e resultado por jornada; registrar apenas status de entrega e resultados, sem endereço, corpo, código ou credenciais.

### ECO-P0-03 — Ligar hospedagem e domínio na conta autorizada

- Requisito: REQ-REL-01.
- Problema/evidência: o site `economizai-i6yg.netlify.app` e seu deploy ativo foram encontrados e as rotas responderam. A conexão Netlify disponível ao agente pertence a uma equipe pessoal individual, não à conta de infraestrutura `app1@grupometha.com.br` definida nas instruções.
- Status: BLOQUEADA até a conexão autorizada ser disponibilizada; o site ativo não será alterado por uma conta incompatível.
- Dependências: reconectar o Netlify sob `app1@grupometha.com.br` e confirmar o projeto nessa equipe antes de qualquer mudança ou publicação.
- Escopo: site Netlify correto, variáveis permitidas, origem pública, callbacks Auth, HTTPS, cache e rollback.
- Aceite: projeto correto está ligado à conta autorizada; build SSR, smoke tests e Auth passam na origem final; rollback documentado.
- Testes: bun run build, smoke HTTP no domínio, fluxos Auth, resposta/cabeçalhos e rollback de homologação.
- Fluxo/agente: workflow Netlify apenas após a conta correta estar conectada e autorização explícita; Codex/Claude preparam a configuração local.
- Evidência de conclusão: ID do site não secreto, domínio, deploy e smoke test. Não criar site em conta diferente.

### ECO-P0-04 — Revisar documentos de uso e privacidade antes de publicar

- Requisito: REQ-PRIV-01.
- Problema/evidência: o documento existente classifica a Política de Privacidade como provisória e aguarda revisão jurídica; não há aprovação jurídica registrada.
- Status: BLOQUEADA por revisão profissional/decisão do responsável.
- Dependências: revisão do responsável legal; confirmar finalidade, retenção, cookies, contato e transparência comercial.
- Escopo: revisar Termos, Privacidade e Cookies e alinhar texto com integrações reais.
- Aceite: versão publicada foi revisada por pessoa competente; consentimento, links e prática correspondem ao app; pendências legais estão resolvidas.
- Testes: revisar links, texto/rotas, estados de consentimento e alinhamento com arquitetura; não declarar aprovação jurídica pelo agente.
- Fluxo/agente: dono do produto/legal revisa; skill docs-gov apenas auxilia consistência.
- Evidência de conclusão: responsável e versão/data de aprovação sem armazenar dados pessoais desnecessários.

## P1 — importantes antes da liberação

### ECO-P1-01 — Validar conta privada no host final

- Requisito: REQ-ACC-02, REQ-ACC-03 e REQ-ACC-04.
- Problema/evidência: SQL transacional A/B com rollback passou segundo `db/README.md`; a jornada UI com duas contas no host final não foi comprovada. A leitura atual encontrou zero produtos publicados e tabelas privadas vazias.
- Status: PARCIAL; validar UI A/B depois de liberar a conexão Netlify autorizada e dispor de duas contas controladas. Não inserir produtos fictícios no catálogo ativo.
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
- Status: CONCLUÍDA nesta branch.
- Escopo: arquivos de contexto, skill de roteamento, espelho Claude, auditoria e verificações locais.
- Aceite: sync idempotente, check por hash limpo, referências sem links quebrados, status BMAD current, testes do projeto relatados sem afirmar compatibilidade de agentes não iniciados.
- Testes: duas sincronizações e `bun run check:agent-skills` passaram com 57 bundles e SHA-256 idêntico; BMAD `current=true`; `quick_validate.py` passou; links locais passaram. `tsc`, lint, 14 arquivos/75 testes Vitest, build client/SSR e Playwright completo (94) passaram. Após o fix do hero, 34 testes visuais direcionados passaram. Nenhum snapshot foi atualizado.
- Fluxo/agente: tolisoapp-engineering / Codex.
- Resultado/evidências: arquivos listados em `_bmad-output/README.md`; grafo atualizado; status Git e lockfile conferidos. Compatibilidade runtime de novas sessões Claude/Antigravity segue não testada; catálogo REST segue bloqueado por ausência de configuração local.

## P2 — melhorias não bloqueadoras

### ECO-P2-01 — Completar matriz de acessibilidade e browsers

- Requisito: qualidade de jornada.
- Problema/evidência: registros anteriores cobriram resoluções e contraste em áreas específicas; não equivalem a auditoria integral de acessibilidade ou cross-browser.
- Status: EM ANDAMENTO; foco, contraste, nomes acessíveis e referências ARIA têm correções locais em AUD-011 a AUD-016; axe percorreu 16 rotas em Chromium, Firefox e WebKit sem violações automáticas.
- Aceite: matriz de teclado, leitor de tela, foco, contraste e browsers prioritários; defeitos têm issue e teste proprietário.
- Testes: `bun run test:visual` passou com 104/104 testes em desktop, mobile, 280 px e 1920 px; typecheck, lint, Vitest (14 arquivos/75 testes) e build passaram. Axe-core 4.14.1 verificou 48 combinações (16 rotas × Chromium, Firefox e WebKit) sem violações reportadas. A regressão de contraste cobre nove rotas, incluindo detalhe de produto/cupom, 404 e opção focada do seletor em `/contato`.
- Limites e próximo passo: o axe marcou contraste como incompleto em diversas páginas; portanto, os 48 resultados não equivalem a contraste integral. Não houve leitor de tela real. No runner padrão WebKit/Windows, o primeiro Tab nas rotas `/`, `/ofertas` e `/entrar` focou `#sol-search`, `#busca-catalogo` e o campo de e-mail, respectivamente, saltando o link de salto; Chromium e Firefox focaram o link primeiro. Reavaliar em Safari/macOS com as preferências de teclado do usuário-alvo e leitor de tela real.
- Fluxo/agente: Antigravity QA preferencial; DZHNG review registra evidência.

## P3 — pós-MVP

### ECO-P3-01 — Avaliar crédito, pagamentos, resgates, IA, comparação de preços e alertas

- Requisito: novo escopo, fora deste MVP.
- Status: NÃO INICIADA.
- Aceite: PRD próprio com modelo de negócio, fonte, backend seguro, autorização e critérios antes de qualquer implementação.

## Ordenação executável

1. ECO-P0-01 conteúdo e decisão do catálogo; nenhuma escrita até fonte autorizada.
2. ECO-P0-03 reconectar a conta Netlify autorizada antes de operar o deploy.
3. ECO-P0-02 concluir reset, novo login, refresh e logout na origem ativa.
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
