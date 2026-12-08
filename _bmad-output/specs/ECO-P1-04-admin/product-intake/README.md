# Cinco métodos de cadastro de produtos afiliados no /admin

Data: 07/12/2026. Status: MÉTODOS 2–5 PAUSADOS até aprovação do gate do método 1 (cadastro manual). Extensão de [ECO-P1-04](../README.md), vinculada a REQ-ADM-01/08, REQ-CAT-01/03, REQ-OPS-01 e DEC-016. O backlog continua sendo o arquivo canônico, sem quadro paralelo.

## Next Agent Prompt

Leia o estado atual e este plano. Quando houver solicitação de implementação, trabalhe somente no método 1, cadastro manual, até satisfazer todos os critérios do gate abaixo. Não implemente URL, CSV, feeds ou APIs nem inicie seus conectores antes do gate ser aceito e registrado em `verification.md` e `current-state.md`. Depois retome pela fatia 00. Preserve a árvore existente na branch `codex/fix-password-recovery`, os dados, IDs, slugs, favoritos e histórico. As fatias 00–09 anteriores do painel são antecedentes: não recomece o painel. Atualize este bloco e registre a evidência de cada fatia ao encerrar uma passagem.

Bloqueios de ativação: administração ainda sem homologação remota, fontes e domínio comercial sem aprovação comprovada e capacidades/credenciais técnicas não verificadas. A equipe Netlify autorizada contém um site com deploy pronto, mas ainda sem vínculo comprovado ao commit do checkout. Construção local com fixtures isoladas não depende de contas comerciais. Não inserir fixtures em produção.

## Gate obrigatório: método 1 manual

**A implementação dos métodos 2–5 fica pausada até o caminho manual funcionar perfeitamente segundo os critérios objetivos abaixo.** A fatia 01 é a única fatia de implementação liberada antes do gate. Pesquisa documental pode orientar o futuro plano, mas não libera conectores nem trabalho de integração.

O gate só passa quando, em ambiente de homologação autorizado e com persistência Supabase real:

1. Owner cria dois rascunhos manuais consecutivos e recebe IDs distintos; rascunho incompleto pode ser salvo, reaberto em nova sessão e concluído sem perda ou troca de campos.
2. Salvar, recarregar, refetch, navegar e voltar preserva os dados; falhas de rede/backend mantêm o formulário e mostram erro acionável; retentativa após resposta incerta é idempotente.
3. Edições concorrentes produzem conflito explícito sem sobrescrever conteúdo; duplicidade por identidade forte é detectada, e semelhança de título apenas pede decisão humana.
4. Server e banco permitem as operações apenas aos papéis corretos; visitante/usuário comum/editor não conseguem invocar operações reservadas ao owner, inclusive diretamente por URL/RPC.
5. Com registro de teste isolado e claramente fora da vitrine de produção, a jornada chega a revisar, publicar, reler a projeção pública de homologação e pausar/expirar; transições e auditoria persistem após recarga. Fonte/destino, preço, disponibilidade, validade e direitos são conferidos no registro de teste, sem transformar fixture em oferta real.
6. TypeScript, lint, testes unitários e de integração relevantes, build Netlify e verificações visuais desktop/mobile/280 px/1920 px passam; screenshot critique encerra a revisão visual. Nenhum defeito P0/P1 fica aberto nessa jornada e nenhum snapshot é alterado para ocultar regressão.

Manter evidência por critério em `../verification.md` e `../../../current-state.md`, incluindo ambiente, IDs de teste não sensíveis, comandos e resultados. Sem acesso ao ambiente autorizado ou à persistência real, o gate permanece **NÃO PASSOU**; testes locais/sandbox sozinhos não o satisfazem. Correções da base de autorização/persistência necessárias ao manual pertencem ao escopo ativo da fatia 01.

Checklist de prioridade: método 1 é a única etapa de implementação a iniciar quando houver pedido; métodos 2–5 permanecem pausados até o gate:

- [ ] **PRIORIDADE —** [01 — Contrato comum e cadastro manual](slices/01-contrato-manual.md); fechar gate acima. A implementação continua sujeita a pedido próprio.
- [ ] **PAUSADA —** [00 — Fontes e prova de acesso](slices/00-fontes.md), o registro preparatório local está disponível; teste/conector somente depois do gate manual.
- [ ] **PAUSADA —** [02 — Cadastro assistido por URL](slices/02-url.md), retomar depois do gate.
- [ ] **PAUSADA —** [03 — Importação CSV com prévia](slices/03-csv.md), retomar depois do gate.
- [ ] **PAUSADA —** [04 — Execução durável](slices/04-execucoes.md), retomar depois do gate.
- [ ] **PAUSADA —** [05 — Feed oficial](slices/05-feed.md), retomar depois do gate.
- [ ] **PAUSADA —** [06 — API oficial](slices/06-api.md), retomar depois do gate.
- [ ] **PAUSADA —** [07 — Atualização e homologação conjunta](slices/07-atualizacao.md), retomar depois do gate.

## Resultado e jornadas

Em `/admin/produtos`, a ação de adicionar oferece cinco entradas: manual, planilha, URL, feed e API. Todas convergem para captura/candidato privado, editor existente, revisão comercial e publicação explícita pelo owner. Editor prepara conteúdo; owner configura integrações, confirma importações e publica. Importar nunca publica. Aprovação de lote cria rascunhos; publicação continua individual neste ciclo.

| Método | Jornada no painel | Resultado verificável |
| --- | --- | --- |
| Manual | Adicionar → Manual → preencher → salvar → editor | Rascunho reaberto sem perder campos; cadastro possível sem integração/IA. |
| CSV | Importações → arquivo → mapear colunas → validar → selecionar → confirmar | Relatório por linha e rascunhos vinculados ao lote. |
| URL | Captura → colar link → consultar fonte permitida → comparar → completar | Campos com procedência e pendências; mesmo editor manual. |
| Feed | Integrações → fonte aprovada → testar → prévia → importar; depois agendar | Execução persistente, itens selecionáveis e diferenças de atualização. |
| API | Integrações → conectar/testar → consultar por ID/URL ou busca, se suportada → selecionar | Dados reais da capacidade comprovada, com quotas e falhas visíveis. |

Rotas propostas: preservar `/admin/produtos`, `/admin/captura`, `/admin/ofertas/$id` e `/admin/atividade`; adicionar `/admin/importacoes`, `/admin/importacoes/$id` e `/admin/integracoes`. Integrações pode ser acessada de Configurações, sem duplicar cadastro de lojas/fontes. URLs/filtros de navegação não carregam credenciais, arquivos ou evidências. Os nomes são instruções internas propostas, sem substituição de copy pública aprovada.

Estados visíveis: configuração ausente, carregando, prévia pronta, pendências por campo/linha, duplicado, conflito, parcial, falha com retry, cancelado e concluído. Status e contadores persistem após recarregar. Formulário preserva dados em erro/sessão expirada, sem enviar nativamente antes da hidratação. Sem indicadores fictícios de conexão ou sucesso por mera recepção HTTP.

## O que já existe e o que falta

Inspeção local em 07/12, orientada por Graphify:

- `src/services/admin-service.ts`: `createManualDraft`, `captureOpportunities`, `promoteCaptureToDraft`, edição/revisão/publicação. Reutilizar os contratos existentes e suas versões, sem outro editor.
- `src/routes/admin.produtos.tsx`, `admin.captura.tsx` e `admin.ofertas.$id.tsx`: entradas manual/captura e edição já presentes. A fatia anterior `09-cadastro-manual.md` registra proteções de formulário e idempotência.
- `src/domain/admin/types.ts`: `CaptureItemRecord`, `OfferDraftRecord`, `CanonicalProductRecord`, proveniência, conflitos e revisão. Evoluir discriminantes para CSV/feed/API; não criar uma segunda representação editorial.
- Bloqueio inicial de 07/12 corrigido localmente: `src/domain/admin/ingestion.ts` e os tipos/integração de `sourceRegistry` agora existem; TypeScript e as suítes focadas de configurações passaram. A falha de import não bloqueia mais a compilação local. Isso não comprova o gate manual nem libera conectores ou operações remotas.
- `src/services/extraction/router.server.ts`: extração por etapas e proteção de campos humanos. O comportamento local de extração HTML não comprova autorização do parceiro. Esta extensão não autoriza scraping genérico, contorno de CAPTCHA ou proxy alternativo.
- A captura atual processa até 20 sementes durante a operação; não serve como executor de feed grande. Confirmar esse limite e a idempotência completa na fatia 01. Parser de texto livre não substitui parser CSV.
- Persistência/RPC/Storage administrativos existem localmente, mas sua homologação remota continua pendente. Builds e testes anteriores não provam execução comercial.

## Duas fontes prioritárias

O usuário pediu as duas opções mais fáceis de conseguir acesso, sem preferência por marca. Seleção técnica provisória: **Awin + Mercado Livre**, sujeita à prova da fatia 00; não é uma garantia de aprovação ou ranking medido de prazo.

| Candidato | Motivo para tentar primeiro | Condição para ativar |
| --- | --- | --- |
| Awin | Cadastro de afiliado aceita sites editoriais/ofertas; feed documentado. Tentar um anunciante que aceite nosso domínio e libere dados; KaBuM é candidato histórico, sem exclusividade. | Aprovação da rede e anunciante quando exigida, feed efetivamente acessível, direitos/cadência e destinos rastreados conferidos. |
| Mercado Livre | Geração oficial de links e suporte parcial no app reduzem adaptação inicial para manual/CSV/URL. | Canal Tô Liso aprovado e escopo de reutilização confirmado. APIs Developers/extração auxiliar não comprovam API de afiliados; ativar capacidade somente após teste autorizado. |

A Awin oferece uma Publisher API de programas/relatórios e documenta separadamente a Publisher Product API para download de feed JSONL. Não confundir API de relatórios com busca de produtos. Se o acesso só fornecer download, reutilizar o conector de feed no método API, mostrando a capacidade real; não anunciar busca remota inexistente. A entrega de integração direta exige requisição autenticada de dados de produto e persistência dos resultados, não somente importação de arquivo baixado manualmente.

Amazon fica como alternativa: cadastro/links e acesso à Creators API têm requisitos distintos, incluindo aceitação final e vendas qualificadas para API. Shopee também permanece alternativa; os requisitos atuais de cadastro/pagamento não justificam presumir menor barreira. Se um dos dois candidatos não permitir nossa vitrine ou acesso técnico, registrar a reprovação e escolher a alternativa pelos mesmos critérios. Não contratar, aceitar termos, cadastrar contas nem contatar parceiros nesta etapa.

Ficha obrigatória por capacidade: elegibilidade do canal; aprovação observada; amostra acessível; geração/preservação do link afiliado; autorização de título/preço/imagem; retenção/cache; limite e cadência; custo documentado. Só marcar uma fonte pronta com evidência de todos os itens relevantes. Não há promessa de API/feed para as duas redes, nem exigência de que as cinco entradas sejam suportadas por cada rede.

## Arquitetura e propriedade

Fluxo único: entrada → normalização/proveniência → prévia e deduplicação → confirmação → captura/rascunho existente → revisão → publicação. Estado de execução não é estado público de oferta.

| Dono | Responsabilidade |
| --- | --- |
| `src/domain/admin/ingestion.ts` proposto | Candidato, identidade, decisões por item e plano de importação; funções puras, sem rede. Usa regras de catálogo/admin existentes para preço, URLs e prontidão. |
| `src/services/ingestion/` proposto | Parser CSV e conectores de fonte URL/feed/API; saída normalizada, sem escrever catálogo público. Não mover todo o extrator antes de haver consumidor. |
| `src/services/admin-ingestion.server.ts` proposto | Autorização, prévia/commit, jobs e integração com repositório/RPC existentes. `admin-service.ts` segue fronteira TanStack; não ampliar indefinidamente `admin-operations.server.ts`. |
| Repositório administrativo + SQL restrito | Persistência, unicidade, versões, checkpoint e escrita atômica por item com auditoria. |
| Editor/revisão/publicação atuais | Único dono de edição e projeção pública. |

Contratos propostos, adaptados aos resultados discriminados existentes:

```ts
type IntakeMethod = 'manual' | 'csv' | 'url' | 'feed' | 'api';
type CandidateIdentity = {
  sourceId: string; storeId: string; externalId?: string;
  variantKey?: string; sellerKey?: string; canonicalUrl?: string;
};
// Candidate usa Partial<OfferDraftPayload>, FieldProvenanceEntry e conflitos existentes.
// IDs/ator/horários vêm do servidor; valores monetários seguem a conversão única existente.
previewIntake({ method, sourceId, inputRef, mappingVersion, requestId });
commitIntake({ runId, expectedVersion, selectedItemIds, decisions, requestId });
getIntakeRun({ runId, cursor });
retryIntakeItems({ runId, itemIds, expectedVersion, requestId });
cancelIntakeRun({ runId, expectedVersion, requestId });
testSourceConnection({ sourceId, requestId });
```

Conector expõe somente capacidades comprovadas: `resolveProduct`, `searchProducts`, `readFeed` ou `listChanges`, opcionais e tipadas, com cursor/erros explícitos. Não construir framework genérico de plugins antes do primeiro adaptador real. Campos mínimos de candidato: método/fonte, identidade, payload parcial, proveniência, `fetchedAt`, `sourceUpdatedAt` quando conhecido, avisos e referência privada à execução/linha. Não atribuir licença, validade ou revisão humana por inferência.

### Identidade, concorrência e atualização

- Distinguir produto canônico de oferta comercial por loja/vendedor/variante. Chave forte por fonte/programa, anunciante/loja, ID externo e variante/vendedor quando a fonte os discriminar. URL canônica é alternativa validada; título semelhante apenas sugere vínculo, nunca faz merge automático.
- Sem identidade suficiente, exigir decisão humana; não silenciar linha. Commit revalida permissões, duplicatas e versões, pois a prévia pode envelhecer.
- Hash de idempotência inclui conteúdo normalizado completo, arquivo/hash, fonte, mapeamento e opções relevantes; chave repetida com payload diferente conflita. Reenvio e perda de resposta retornam o mesmo resultado. Unicidade no banco protege dois jobs concorrentes.
- Campos manuais/`humanLocked` são preservados; valor recebido vira diferença. Atualização de publicado cria proposta no rascunho, nunca altera público diretamente. Mudança material invalida a revisão vinculada ao payload.
- Erro, ausência em página parcial e feed vazio suspeito não significam estoque zero. Reconciliação de remoção requer snapshot completo, fonte válida e comparação explicável; propõe retirada ao owner. Validade/revisão vencida continua retirando itens pela regra atual, inclusive durante falhas de fonte.

### Dados e execução

Persistir no Supabase estruturas privadas para fontes/capacidades, execuções e itens. Preferir estender capturas existentes: não duplicar payload de item se uma referência à captura atender. Execução contém método, fonte, versão/hash, cursor, snapshot, contadores, estado, ator, tentativas, próxima tentativa, lease e horários. Item contém chave externa/linha, decisão, captura/rascunho associado, versão e resultado. Mapear os nomes SQL ao schema real na fatia 01.

Arquivos CSV/amostras em Storage privado; proposta inicial de retenção: originais até 7 dias após término, nunca acima do permitido pela fonte; status/auditoria sanitizados seguem a política administrativa vigente, cuja definição é pré-condição remota se ausente. Cleanup de arquivo não apaga evidência mínima, rascunhos ou eventos. Credenciais em armazenamento secreto do servidor, com referência privada na fonte; não reaproveitar automaticamente a implementação local de chaves IA em produção. Banco exige RLS/ACL, migração aditiva ensaiada e preservação dos dados. Sem camada de compatibilidade especulativa.

Job: `queued → running → succeeded | partial | failed | cancelled`; espera de retry retorna a `queued` com `nextAttemptAt`. Itens independentes permitem retry seletivo. Prévia tem versão própria; plano modificado exige nova confirmação. Worker com lease/heartbeat, escrita atômica por item e retomada após expiração. Cancelar interrompe entre lotes, mantém resultados já confirmados e informa contadores finais.

Primeiro disparo manual; agendamento só após homologar retomada. Proposta: Netlify Background Function processando lotes pequenos e função agendada varrendo pendências com autenticação de serviço restrita. Estado durável no Supabase; filesystem/memória da função não são fila. Validar plano, custos, limites e proteção de invocação em spike antes de fixar configuração. Limites internos iniciais propostos: CSV de 2 MiB/500 linhas; 25 itens por trecho de importação; 1 execução ativa por fonte; teto de 1.000 candidatos por execução de feed/API até medição. São limites internos, não quotas de parceiros. Captura URL existente mantém seu próprio limite. UI informa claramente o teto e permite filtro/continuação, sem truncar silenciosamente.

### Segurança

Owner gerencia fontes/segredos/agendas e confirma lotes; editor prepara prévias e rascunhos, sem credencial/exportação privada/publicação. Conferir papel em cada chamada e no banco, inclusive worker/revogação. Não expor service-role no cliente. Respostas privadas sem cache; POST e proteção de origem/CSRF testadas. Secrets por POST, mascarados, sem retornar valor salvo nem registrar tokens, URLs de feed autenticadas ou headers em auditoria.

Reutilizar proteção de fetch para hosts permitidos por finalidade, HTTPS, redirects limitados e revalidados, resolução DNS/IP público em cada salto, timeout e tamanho máximo inclusive descompactado. Bloquear rede interna/reservada, userinfo e protocolos arbitrários. Não solicitar URL de feed irrestrita ao operador. CSV com parser próprio, aspas/separadores/UTF-8-BOM; erro por coluna/linha; rejeitar cabeçalhos duplicados e dados fora do schema; relatórios exportados neutralizam fórmulas. IA opcional para texto/classificação, nunca para inventar preço, estoque, direitos, validade ou link afiliado.

## Sequência e esforço

```mermaid
flowchart TD
  A[00 Fontes e prova de acesso] --> B[01 Contrato comum e manual]
  B --> C[02 URL assistida]
  B --> D[03 CSV com prévia]
  D --> E[04 Execução durável]
  E --> F[05 Feed oficial]
  F --> G[06 API oficial]
  C --> H[07 Atualização e homologação]
  G --> H
```

`01 (método manual, única implementação ativa) → gate aprovado → 00 → 02 e 03 → 04 → 05 → 06 → 07`. Os ramos podem ser feitos sequencialmente por uma pessoa; nenhuma execução paralela é requisito. Acesso de fonte continua sendo gate dos conectores depois que o manual passar.

Estimativa preliminar para uma pessoa: 01/manual: 2–3 dias técnicos antes do gate, sujeita à homologação e defeitos existentes; fatias posteriores: 13–22 dias técnicos depois do gate. Total indicativo: **15–25 dias úteis técnicos**, além da espera externa e de correções inesperadas da base administrativa. Não é compromisso de prazo. O trabalho não avança para os métodos 2–5 enquanto o gate manual estiver pendente ou reprovado.

## Validação e revisão

Cada fatia tem contrato, superfície revisável e gate próprio. Fixtures representam formatos técnicos fictícios em testes isolados, jamais novos produtos simbólicos na vitrine. Casos obrigatórios: sem fonte, zero itens, expiração, URL/destino inválido, direitos ausentes, replay, concorrência, lote parcial, retomada após queda, revogação e erro de backend distinto de vazio.

Na implementação: TypeScript, lint, unitários, integração SQL/RLS/idempotência, build Netlify e visual conforme AGENTS.md; `bun run check:agent-skills` antes do handoff e `graphify update .` após código. UI: desktop/mobile/280/1920, teclado, foco, status acessível, links e preservação do formulário. Arquivar baseline/capturas da fatia; executar `compare-screenshots` quando houver referência e `screenshot-critique` como último gate visual. Feedback sobre arranjo visual é oportunidade de ajuste reversível, sem converter silêncio em autorização remota.

Homologação final: um produto autorizado por fonte, persistir/reabrir, revisar/publicar, conferir leitura anônima, destino afiliado, pausa e expiração. Feed/API só passam com chamadas reais autorizadas; fixture prova parser, não acesso. Custos medidos por execução, duração, volume e chamadas, sem inventar comissões ou receitas.

Três revisões independentes nesta passagem: menor sequência, risco primeiro e fronteiras de módulos. Síntese: reusar editor; distinguir API de relatórios/catálogo; introduzir durabilidade antes de escalar; preservar edição humana e criar propostas de atualização. Revisão de propriedade (`refactor-change`): uma regra de publicação, uma identidade comercial, uma representação de rascunho, um executor de lote e um registro de fonte. Sem cinco publicadores, cinco modelos de produto ou motor genérico novo.

Decisões delegadas: nomes internos de helpers e divisão de componentes, mantendo os contratos; layout final conforme Solaris. Não delegados: permissões, identidade, regras de revisão, preservação dos dados, limites acima e ausência de publicação automática. Mudança nesses pontos exige atualização deste plano. A escolha do endpoint API e agenda exata depende da evidência da fatia 00, com saída objetiva aprovado/reprovado; não deixar isso para improviso no conector.

## Referências verificadas em 07/12/2026

- [Awin — cadastro e elegibilidade de afiliados](https://www.awin.com/pt/faq): inscrição sujeita à análise; programas de anunciantes podem exigir nova aprovação.
- [Awin — guia de feed](https://help.awin.com/developers/docs/product-feed-publisher-guide-intro): campos de produto/deep link e consulta de última atualização.
- [Awin — Publisher API](https://help.awin.com/developers/docs/faqs-for-publishers): programas, comissões, transações e relatórios; não comprova busca de produtos.
- [Awin — Publisher Product API](https://cdn.document360.io/ec9ead62-8ecc-46ef-aac7-9b0a9081b40b/Images/Documentation/Retail_Publisher_EnhancedFeeds.pdf): download JSONL, a verificar para a conta/anunciante/mercado concretos.
- [Mercado Livre — primeiros passos e gerador de links](https://www.mercadolivre.com.br/l/afiliados-primeiros-passos) e [portal](https://www.mercadolivre.com.br/l/afiliados-portal-do-afiliado): geração/gestão de links não garante API nem permissão da vitrine. Termos completos não puderam ser abertos por esta ferramenta; confirmação permanece gate.
- [Amazon — Creators API](https://associados.amazon.com.br/creatorsapi/docs/en-us/onboarding/register-for-creators-api): aceitação final e vendas qualificadas.
- [Shopee — pré-requisitos](https://help.shopee.com.br/portal/10/article/163025-Pr%C3%A9-requisitos-para-ser-um-Afiliado-Shopee): cadastro e recebimento, sem evidência de liberação automática de API.
- [Netlify — Background Functions](https://docs.netlify.com/build/functions/background-functions/): execução assíncrona e retentativas; verificar os limites no plano contratado antes da ativação.

Verificação desta passagem: nove arquivos do plano com zero links locais quebrados; `git diff --check` sem erros nos documentos canônicos tocados; `bun run check:agent-skills` passou (57 skills, hashes idênticos). Somente documentação, inspeção do código e pesquisa de fontes oficiais; sem alteração de aplicação, migration, dados reais, commit, push ou deploy. TypeScript, lint, testes funcionais, build e visual não foram executados nesta passagem documental. Gates de execução serão registrados nas fatias quando implementadas.
