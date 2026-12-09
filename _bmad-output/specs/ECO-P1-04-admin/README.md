# Painel administrativo do pescaoferta.com

Atualização de escopo em 07/12/2026: [plano dos cinco métodos de cadastro afiliado](product-intake/README.md). O painel já tem implementação local parcial, conforme `verification.md` e backlog; os parágrafos iniciais de 03/12 abaixo são históricos. Para a nova extensão, retomar `product-intake/README.md` e sua fatia 00, reaproveitando manual/captura/editor. Não recomeçar a fundação do painel por este texto histórico. Nenhuma nova implementação nesta passagem.

Planejamento em 03/12/2026. Status: ESPECIFICADO; não implementado ou homologado. Solicitação: painel próprio, profissional, dentro do app para gerenciar o catálogo. Dono do trabalho: [ECO-P1-04](../../backlog.md#eco-p1-04--painel-administrativo-do-catálogo). Requisitos de base: REQ-CAT-01/02/03, REQ-OPS-01, REQ-ACC-01 e REQ-REL-01; extensão REQ-ADM-01/06 no PRD canônico.

## Next Agent Prompt

Retome este plano e o estado atual. Comece pela fatia 00, conferindo Git, grants e contratos em ambiente isolado; depois siga as dependências abaixo. Este pedido autoriza o planejamento; não equivale a autorização de implementação, migration remota, promoção de administrador ou deploy. Não refaça perguntas já decididas: painel próprio, identidade Solaris, Supabase direto e Netlify. Preserve todas as alterações locais anteriores, IDs públicos, URLs, favoritos e histórico. Não atribua papel administrativo por e-mail no frontend. A identidade do primeiro administrador e a autorização de provisionamento serão necessárias para ativação remota, não para testes locais. Atualize este bloco e as evidências ao terminar cada passagem.

- [ ] [00 — Autorização e persistência editorial](slices/00-fundacao.md)
- [ ] [01 — Navegação, visão geral e lista](slices/01-operacao.md)
- [ ] [02 — Editor e prévia privada](slices/02-editor.md)
- [ ] [03 — Publicação e retirada](slices/03-publicacao.md)
- [ ] [04 — Biblioteca de imagens](slices/04-midia.md)
- [ ] [05 — Lojas, categorias e fontes](slices/05-taxonomia.md)
- [ ] [06 — Cupons editoriais](slices/06-cupons.md)
- [ ] [07 — Homologação e entrega](slices/07-homologacao.md)
- [ ] [08 — Integrações LLM](slices/08-integracoes-llm.md)
- [ ] [09 — Cadastro manual e proteção das edições](slices/09-cadastro-manual.md) — implementado localmente; validação e limites em `verification.md`.

## Resultado que queremos

Uma pessoa responsável pelo catálogo consegue cadastrar uma oferta, salvar mesmo incompleta, visualizar como aparecerá no site, registrar a conferência comercial, publicar, corrigir e retirar sem editar código ou SQL. O painel deve explicar o que precisa de atenção e por que uma oferta ainda não pode ser publicada.

Primeira jornada útil: entrar como operador autorizado → criar rascunho → revisar → prévia → publicar → consultar anonimamente na home e no detalhe → pausar → confirmar retirada. Em desenvolvimento, executar exclusivamente em banco isolado com dados de teste identificados. Em produção, dependerá de uma oferta e fonte realmente autorizadas.

## Experiência planejada

Entrada `/admin`, separada da área pessoal `/minha-conta`, com a mesma identidade Solaris: laranja de ação, tinta azul-marinho, fundo lavanda e superfícies brancas. Sidebar discreta, tipografia consistente, espaço para leitura e densidade de trabalho maior que a vitrine. Usar tokens e componentes atuais; não instalar outro design system.

| Área | Conteúdo e ação principal |
| --- | --- |
| Visão geral | Ofertas publicadas elegíveis, rascunhos, vencimentos nas próximas 24h e revisões pendentes. Fila de atenção com motivo e acesso direto ao registro. |
| Produtos e ofertas | Busca, filtros por loja/categoria/estado, ordenação, paginação de servidor e ação “Nova oferta”. Cada registro representa a oferta de uma loja, como no contrato atual. |
| Editor | Identificação, imagens, preço e condições, loja/categoria, origem e direitos de uso, validade e revisão. Prévia lateral no desktop; aba própria no celular. |
| Cupons | Cadastro editorial de condições e validade; não prometer aplicação/teste automático de código. |
| Lojas e categorias | Organização do catálogo, domínios permitidos e ativação controlada. Exibir impacto antes de desativar. |
| Integrações LLM | Estado dos provedores reconhecidos, variáveis de servidor necessárias, documentação e teste explícito de conexão. Segredos nunca são editados no navegador. |
| Imagens | Envio, seleção, descrição alternativa, origem e confirmação de direito de uso. |
| Atividade | Quem alterou o quê, quando, resultado e motivo de publicação/retirada. Sem credenciais ou dados de consumidores. |

Lista: miniatura, nome e loja na primeira coluna; preço atual e referência, situação pública, revisão/validade e menu de ações nas seguintes. Separar “Publicado no banco” de “Visível no site”: um item publicado pode estar indisponível, vencido ou sem revisão recente. Filtros ficam na URL; campos editoriais e evidências não. Ações em lote limitadas a pausar/arquivar, com seleção e confirmação explícitas; publicação individual na primeira versão.

Editor: botão persistente “Salvar rascunho”, estado “Alterações não salvas / Salvando / Salvo às…”, resumo de pendências por campo e botão “Revisar publicação”. Salvamento explícito na primeira versão, aviso ao sair com mudanças, sem prometer autosave. Falha preserva o formulário; conflito entre abas explica a versão concorrente e permite comparar/copiar antes de recarregar. Feedback de sucesso permanece após a ação; toast pode complementar, não ser a única evidência.

Revisão de publicação: resumo das mudanças, preço, validade, origem e destino, confirmação humana da conferência e bloqueios listados. O servidor registra a hora da conferência; não preencher a data apenas porque houve salvamento. Prévia usa os componentes e mapeadores da vitrine, com selo persistente “Prévia privada”. Publicar não é consequência de salvar.

Responsividade: desktop com sidebar e lista; tablet com navegação recolhida; celular com cartões e editor em uma coluna. Sem barra de ação encobrindo campos ou teclado. Tab, foco visível, Escape, retorno de foco, labels, mensagens associadas e status anunciados. Estados: carregamento, vazio inicial, filtro sem resultado, sessão expirada, acesso negado, falha de conexão, configuração ausente, conflito e sucesso.

Prévia conceitual: [abrir painel navegável](visualizations/painel.html). Dados fictícios identificados; não acessa banco e não salva. É referência de hierarquia e fluxo, não implementação nem captura do app.

Conferência do artefato: [evidências e limites dos checks](verification.md), incluindo capturas de desktop/mobile. Não confundir esses checks com os gates de implementação abaixo.

## Escopo por entrega

**Primeira versão operacional:** acesso administrativo real; visão geral e listagem; editor de ofertas com URL de imagem autorizada; rascunho independente; prévia; publicação/pausa; evidência editorial privada; histórico; proteção de concorrência. Usa lojas e categorias já suportadas. Cadastros de referência não comprovam parceria comercial.

**Complemento do painel:** upload e biblioteca de imagens, lojas/categorias dinâmicas, gestão de fontes e cupons conforme as fatias 04–06. Estas fatias fazem parte da visão planejada, mas não bloqueiam validar o primeiro ciclo de oferta nas fatias 00–03.

**Evolução posterior, sem implementação neste plano:** importação CSV com prévia/deduplicação, feeds afiliados aprovados, agendamento de publicação, autosave, aprovação por segunda pessoa e papéis mais granulares. Sem ERP/estoque próprio, pedidos, pagamentos, resgates, CRM ou gráficos de receita sem dados medidos. Não haverá scraping ou publicação por IA.

## Fatos do repositório e implicações

- `src/services/product-service.ts` já define o contrato público de leitura; preservá-lo. O admin precisa de um contrato de escrita privado, não de permissões adicionais para visitantes.
- `db/schema.sql` já contém `draft/published/paused`, validade e revisão. A leitura pública exige disponibilidade, publicação alcançada, loja/categoria ativa, validade futura e revisão dentro de sete dias. Preservar esses limites e testar os exatos limiares temporais. Sete dias é teto estrutural, não garantia de preço.
- `src/domain/catalog-manifest-schema.ts` e `src/services/live-catalog-schemas.ts` fixam duas lojas; o manifesto também fixa seis categorias. Novos cadastros exigem atualizar o contrato completo na fatia 05. Não liberar lojas apenas criando uma linha no banco.
- O schema de publicação não serve para rascunhos incompletos. Extrair regras comerciais compartilháveis do validador atual e manter um schema próprio de rascunho. Não criar duas versões da regra de preço/URL.
- O schema atual de cupons não contém um campo de código. A fatia 06 resolve esse contrato antes de oferecer esse campo na UI; salvar uma condição não comprova que um cupom funciona no checkout.
- Auth usa funções de servidor e cookies HttpOnly. `requireAccount()` comprova identidade, não privilégio administrativo. Não existe evidência de RBAC administrativo já pronto.
- O endurecimento dos grants está preparado e validado localmente; a aplicação remota segue pendente. Verificar ACL efetiva antes de ativar o painel, sem afirmar que o remoto já está corrigido.

## Modelo de dados proposto

Preservar `products`, `coupons`, `stores`, `categories` como projeção pública consumida pelo app. Acrescentar estrutura editorial privada, sem dados de clientes:

| Entidade proposta | Responsabilidade |
| --- | --- |
| `catalog_operators` | `user_id`, papel `owner` ou `editor`, ativo. Provisão controlada; sem interface de autopromoção. |
| `catalog_drafts` | UUID, tipo `product/coupon`, ID público opcional, conteúdo validado e versionado, `version`, `base_public_version`, autor e atualização. Um rascunho ativo por entidade; incompletude permitida. |
| `catalog_evidence` | Fonte, referência de permissão, condições conferidas, responsável, instante, revisão limite e vínculo à versão exata do rascunho. A alteração comercial invalida a conferência. |
| `catalog_events` | Evento somente de inserção pela operação confiável: ator, registro, versão, ação, motivo e diferenças permitidas. Usuário comum e editor não apagam nem reescrevem a auditoria. |
| `catalog_media` | Objeto, MIME, tamanho/dimensões, texto alternativo, origem, licença e vínculo ao rascunho; chega na fatia 04. |

Rascunho: conteúdo JSONB com discriminante e versão do schema, validado no domínio e na operação de escrita. Campos de consulta como estado, tipo, autor e atualização são colunas indexáveis. Sem mecanismo genérico de CMS ou motor de workflows. Preços no domínio em centavos inteiros, persistência pública `numeric(12,2)` e conversão única; datas UTC com edição explícita em `America/Sao_Paulo`.

Adicionar versão de concorrência e arquivamento editorial onde necessário, com SQL aditivo local e ensaio de preservação. Não recriar dados ou tabelas públicas. Produto publicado mantém ID e slug; alteração de slug publicado fica bloqueada nesta versão para preservar links. Duplicação cria novo ID e rascunho sem conferência, validade renovada ou autorização herdada automaticamente. Arquivamento retira da vitrine sem apagar as referências de favoritos/histórico.

## Estados e regras

Fluxo editorial: rascunho → pronto para revisar → publicação explícita. Pronto é resultado de validação, não privilégio para publicar. Edição de publicado cria/atualiza rascunho, enquanto a versão pública permanece intacta até nova publicação.

Situação pública: publicado, pausado ou arquivado editorialmente. “Expirado”, “indisponível” e “revisão vencida” são motivos derivados de invisibilidade; não adicionar estados SQL conflitantes sem necessidade. Item expirado nunca ganha validade nova por um clique em “Duplicar”, “Salvar” ou “Publicar”.

Publicação exige todos os campos, preços coerentes, imagem permitida, loja/categoria ativa, destino compatível, fonte autorizada, revisão vinculada ao conteúdo atual, disponibilidade e validade futura. A revisão efetiva é limitada pela regra comercial da fonte e pelo teto atual de sete dias. No primeiro ciclo, janela menor pode bloquear/requerer retirada antecipada, nunca ampliar o teto. Checkout externo continua sendo a confirmação final de preço/estoque.

## Arquitetura e contratos

`src/domain/admin/`: schemas de rascunho, transições e resultado de prontidão. Regras comerciais comuns pertencem ao domínio de catálogo existente. `src/services/admin-service.ts`: contrato tipado chamado pelos hooks. `src/services/admin.server.ts`: sessão, capacidade, validação e chamadas autenticadas ao banco. `src/hooks/use-admin-catalog.ts`: queries e invalidação. `src/components/admin/`: apresentação. `src/routes/admin*`: páginas com fronteira de autorização no servidor.

Contratos propostos: `getAdminContext()`, `listAdminOffers(filters,cursor)`, `getOfferDraft(id)`, `saveOfferDraft({id,expectedVersion,input})`, `reviewOffer({id,expectedVersion,checks})`, `publishOffer({id,expectedDraftVersion,expectedPublicVersion,requestId})`, `pauseOffer({id,expectedPublicVersion,reason,requestId})` e `archiveOffer(...)`. Retornos discriminados: `ok`, `validation`, `unauthenticated`, `forbidden`, `conflict`, `unavailable`. Identidade, timestamps e permissões nunca vêm do formulário.

Publicação, pausa e arquivamento são transações de banco com conferência de capacidade, versões e auditoria. Atualização do público, vínculo da revisão e evento são indivisíveis. `requestId` único por ator/operação torna retentativa após perda de resposta segura; repetir retorna o resultado original, conteúdo diferente com a mesma chave conflita. A promoção para público só pode ocorrer nessas operações; acesso direto do papel `authenticated` não recebe UPDATE/INSERT/DELETE genéricos sobre a projeção pública.

Não acrescentar um backend paralelo nem uma chave service-role ao navegador. Preferir cliente do servidor com sessão do usuário e RPC restrita. Caso necessária `SECURITY DEFINER`, usar objetos qualificados, `search_path` seguro, verificação de `auth.uid()` e capacidade dentro da função, revogação de EXECUTE padrão e concessão mínima. Uma checagem em TypeScript não substitui a proteção do banco.

## Segurança e privacidade

- `owner`: gerencia/publica conteúdo, fontes e taxonomia; `editor`: prepara rascunhos e revisões, sem publicação ou gestão de acesso. Uma pessoa pode operar como owner no início. Concessão/revogação de papel fica fora da UI inicial e exige operação controlada.
- Cada leitura e mutação administrativa verifica sessão e papel no servidor e no banco; revogação passa a valer na próxima operação. Menu oculto não é controle de acesso. Negar visitante e usuário comum por URL, RPC e REST.
- Schemas/tabelas privadas sem leitura anônima; não expor evidências privadas na seleção pública ou no HTML/loader da vitrine. Não expandir a leitura de `products` para rascunhos nem para o próprio owner: prévia vem do serviço privado.
- POST com defesa de origem/CSRF do framework comprovada por teste, cookies HttpOnly/Secure e `private, no-store` em respostas administrativas. Sessão expirada conserva o formulário em memória; não enviar credenciais por GET ou guardar provas privadas em localStorage.
- Texto editorial simples, sem HTML arbitrário. URL HTTPS e hosts explícitos por finalidade: fonte, destino direto, rastreio autorizado e imagem. Não buscar URLs arbitrárias no servidor nem inferir segurança por HTTPS. Sem proxy de scraping ou detector automático de estoque.
- Mídia: upload permitido por papel, tamanho/dimensões/MIME reais validados, nomes gerados e sem SVG/HTML executável na primeira versão. Originais e provas privados; somente mídia explicitamente liberada para publicação pode ser pública. Considerar que URL pública de imagem pode continuar acessível após pausar a oferta; não colocar provas nesse bucket.
- Audit trail com diferenças de campos permitidos; sem sessão, tokens, query strings secretas ou dados de consumidores. IDs dos operadores aparecem somente a usuários autorizados; retenção e acesso a evidências precisam de política antes da ativação remota.

Referências consultadas: [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [funções de banco](https://supabase.com/docs/guides/database/functions) e [Storage](https://supabase.com/docs/guides/storage/security/access-control). As decisões acima são propostas específicas para este app.

## Ordem e gates

`00 → 01 → 02 → 03 → 07` entrega o primeiro ciclo operacional. `03 → 04 → 07`, `03 → 05 → 06 → 07` completam o painel. Sem publicação remota como atalho para testar.

Todos os pontos visuais exigem screenshot desktop/mobile, inspeção de teclado e `screenshot-critique` como último gate visual. Quando existir referência ou baseline, executar também `compare-screenshots`; arquivar referências/capturas na pasta desta feature, sem atualizar snapshots para esconder regressão. Revisões visuais são oportunidades de ajuste; silêncio não autoriza produção.

Gates finais: `bunx tsc --noEmit`, `bun run lint`, `bunx vitest run`, `bun run build`, `bun run test:visual`, `bun run check:agent-skills`; após código, `graphify update .`. Evidência administrativa exige testes de autorização, concorrência e RPC, além do browser. `catalog:check` e homologação real dependem de configuração e conteúdo autorizados. Invalidar queries administrativas e públicas após publicação; confirmar estado via refetch. A vitrine deve revalidar ao focar e antes de abrir destino, além de retirar localmente itens cujo limite temporal já passou; rejeitar cache que reapresente expirados. Definir e medir atualização entre sessões em até 60s na homologação, sem prometer atualização instantânea ou Realtime.

## Revisão do plano e decisões abertas

Três leituras independentes focaram menor entrega, risco e limites de módulos. Convergência: proteger escrita primeiro, preservar a leitura pública e compartilhar validação. Escolha: separar rascunho privado da projeção pública, pois editar `products` diretamente alteraria uma oferta publicada antes da revisão. Lojas dinâmicas e imagens entram depois da primeira publicação comprovada; não são formulários isolados sem contrato.

Revisão de propriedade única: autorização em catálogo de operadores; regra comercial em domínio de catálogo; orquestração em serviço administrativo; persistência atômica em RPC; aparência Solaris nos componentes existentes. Manifesto/CLI passam a consumir as mesmas regras comerciais, sem caminho de publicação alternativo menos restrito. Dados públicos atuais e seus consumidores justificam evolução aditiva do schema; não criar adaptadores de compatibilidade hipotéticos.

Pendências para ativação: fonte comercial/uso de imagens, cadência por fonte, identidade de owner, aplicação autorizada das migrações/ACL e ambiente de homologação; conta Netlify autorizada já é bloqueio registrado. Valores específicos de limites de upload e retenção serão fixados/testados nas respectivas fatias antes de código remoto. Nenhuma dessas pendências impede preparar a implementação local isolada quando solicitada.
