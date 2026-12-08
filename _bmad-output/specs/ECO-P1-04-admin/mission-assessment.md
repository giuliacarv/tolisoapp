# Aderência à missão Central Inteligente de Operações

Data: 03/12/2026. Referência: prompt integral fornecido pelo usuário nesta conversa, seções 01–08. Não cria um novo PRD/backlog; complementa a evidência de ECO-P1-04. Código local inspecionado, sem correções de aplicação ou operações remotas.

## Parecer

EXECUÇÃO PARCIAL. Há desenvolvimento substancial da central e automações determinísticas reais. Não é somente uma proposta ou desenho. Entretanto, a jornada operacional confiável em produção, prioridade P0 do prompt, não foi entregue: o backend administrativo usa arquivo local, a publicação não alimenta o Supabase lido pela vitrine e existem violações de segurança/integridade. Os recursos complementares não compensam esses bloqueios.

Não penalizar ausência de blog, banners, campanhas, OCR, agentes ou n8n: o próprio prompt os deixa evolutivos. Não exigir worker distribuído quando processamento simples bastaria. O problema é que a solução simples atual ainda não demonstra durabilidade e integridade compatíveis com a infraestrutura escolhida.

## O que foi implementado e testado localmente

- Workspace com filas, retomada de rascunhos, indicadores locais e navegação operacional Solaris.
- Captura de múltiplas URLs e textos promocionais; parser de preços, cupom e condições; cadastro manual independente de IA.
- Extração HTML com Cheerio: JSON-LD, Open Graph/metadados, microdata e adaptadores por estrutura/domínio, incluindo Amazon, Mercado Livre e dados Next.js.
- Roteador que consulta dados existentes, protege campos humanos, preserva resultados parciais, identifica conflitos e pode interromper aquisição externa ao obter campos essenciais.
- Classificação contextual de produtos físicos/digitais/assinaturas/gratuitos; cálculo determinístico de desconto; detecção de possíveis duplicidades por URL, identificador e título.
- Editor, prévia, salvamento, revisão/publicação local, rascunho separado de versão publicada local, pausa e histórico.
- Templates de distribuição determinísticos e copiáveis, sem envio externo automático.
- Testes de bloqueio de IP privado, redirect interno, limites de resposta e CAPTCHA/429 com respostas controladas.

Esses testes não comprovam estabilidade dos extratores em lojas vivas nem autorização comercial para usá-los. “Funciona localmente” não é “publica ofertas reais no site”.

## Matriz dos 16 critérios de aceite

| Nº | Critério do prompt | Situação e limite |
| --- | --- | --- |
| 1 | Capturar uma/várias oportunidades | IMPLEMENTADO E TESTADO em parser/pipeline local; continuidade entre instâncias remotas não comprovada. |
| 2 | Extrair por métodos autorizados | IMPLEMENTADO PARCIALMENTE: métodos existem; autorização de cada fonte não é comprovada por defaults do sistema. |
| 3 | Aproveitar incompletos | IMPLEMENTADO E TESTADO no pipeline local; recuperação após interrupção de processo não homologada. |
| 4 | Continuar manualmente | IMPLEMENTADO E TESTADO no ciclo local. |
| 5 | Produtos existentes e duplicidades | IMPLEMENTADO PARCIALMENTE: sugestões existem, mas a publicação também vincula produto por marca+título sem identidade adicional. |
| 6 | Rever dados/divergências | IMPLEMENTADO PARCIALMENTE: UI e conflito existem; checks e permissão podem ser contornados no servidor. |
| 7 | Físicos/digitais | IMPLEMENTADO E TESTADO localmente, incluindo adaptação de frete. |
| 8 | Gratuitos corretamente | IMPLEMENTADO PARCIALMENTE: modelagem/validação local e SQL preparados; leitura/apresentação pública real não homologadas. |
| 9 | Cupons/afiliados | IMPLEMENTADO PARCIALMENTE: campos, cadastro e preservação de links existem; não há ciclo público comprovado e cupom não tem o mesmo fluxo de evidência/versionamento da oferta. |
| 10 | Imagens autorizadas | IMPLEMENTADO PARCIALMENTE: URL/upload/galeria e checks de bytes/tamanho; Storage, dimensões reais e política de direitos ainda sem prova completa. |
| 11 | Salvar/recuperar rascunhos | IMPLEMENTADO E TESTADO localmente; persistência remota e falha de arquivo não atendem a confiabilidade exigida. |
| 12 | Prévia pública | IMPLEMENTADO PARCIALMENTE: prévia interna existe; paridade com todas as regras da vitrine real não demonstrada. |
| 13 | Publicar só após requisitos | NÃO ATENDIDO: publicação não alimenta vitrine e validação aceita evidência insuficiente. |
| 14 | Atualizar sem recadastrar | IMPLEMENTADO E TESTADO em estado local, incluindo rascunho de edição; efeito público remoto bloqueado. |
| 15 | Operar sem IA/serviço pago | IMPLEMENTADO E TESTADO no cadastro básico sem chave. Não equivale a orçamento seguro quando provedores são ativados. |
| 16 | Operar sem código/SQL | IMPLEMENTADO PARCIALMENTE: atividades locais acessíveis por UI; produção depende de concluir integração/provisionamento técnico. |

## Não conformidades críticas

### P1 — Persistência e publicação reais ausentes

`src/services/admin-operations.server.ts:142` lê estado local e `:880` publica com `mutateLocalState` sem selecionar repositório por modo. Nenhuma chamada RPC foi encontrada nessas operações. O comentário de `admin-store.server.ts` promete RPC Supabase, mas a implementação grava JSON. O ProductService público continua consultando Supabase/mocks, sem consumir esse estado. A aplicação Netlify não pode depender desse arquivo como banco compartilhado e durável.

### P1 — Sandbox administrativo não restrito a desenvolvimento

**Status: RESOLVIDO em 07/12/2026.** A constatação acima descreve a implementação examinada na auditoria original e não o estado atual. `getAdminOperatorContext()` chama `assertLocalAdminSandbox()` antes de conceder qualquer persona local; a asserção exige ambiente de desenvolvimento (ou runner de teste), `ADMIN_LOCAL_SANDBOX=true` e origem `localhost`, `127.0.0.1` ou `[::1]`. Sem essas condições, o fluxo lança erro e não concede papel. Com Supabase configurado, o contexto exige sessão verificada no servidor e registro ativo em `catalog_operators`. `tests/unit/admin-corrections.test.ts` cobre opt-in ausente, falta de configuração e bloqueio de produção; `tests/unit/admin-login-auth.test.ts` confirma que cookie local ausente resulta em persona anônima. A homologação do fluxo remoto de CRUD/publicação continua pendente e é um gate separado.

### P1 — Conferência e domínio não garantidos no backend

`reviewOfferDraftOp` grava os checks sem exigir os obrigatórios verdadeiros; o domínio de prontidão confere tempo/versão, não o conteúdo dos checks. Fonte e destino exigem HTTPS sem vínculo à loja. Probe da revisão anterior reproduziu `readyToPublish: true` com checks falsos, referência vazia e `example.org` associado à Amazon. Cupom também pode preservar `validatedAt` após mudanças comerciais, pois `saveAdminCouponOp` reaproveita a data existente sem evidência por versão. Não atende 5.1, 5.3 e aceite 13.

### P1 — Vinculação automática por marca+título

`src/services/admin-operations.server.ts:949` calcula chave de marca+nome e `:952` reutiliza automaticamente o produto de mesma chave. Não exige GTIN, modelo, variante ou decisão humana. O detector de duplicidades sinaliza candidatos corretamente, mas a publicação ignora essa cautela. Contraria a proibição explícita de mesclar apenas por título do item 3.5; variantes diferentes podem compartilhar produto base incorretamente.

### P1 — Erros de leitura podem virar perda silenciosa

`src/services/admin-store.server.ts:258` captura qualquer erro de leitura/JSON e devolve estado inicial. A operação seguinte escreve esse estado vazio. Probe com arquivo temporário contendo JSON inválido retornou catálogo vazio sem erro. A ausência inicial do arquivo deve ser distinguida de corrupção, permissão e falha de I/O. Não atende “não perder informações após falhas”.

### P2 — Rejeição de sugestão de IA não rejeita o valor

`src/services/admin-store.server.ts:510` apaga a procedência do campo rejeitado, sem restaurar/limpar o valor. Probe puro: rejeitar `name` retornou sucesso, manteve “Titulo sugerido por IA” e removeu sua proveniência. Não atende sugestão identificável e passível de rejeição; pode ocultar a origem automática do conteúdo.

## Segurança externa e custos: implementação parcial

Há proteções úteis de SSRF e limites. Contudo, `assertSafeOutboundUrl` resolve/verifica IPs e `safeFetchHtml` chama fetch pelo hostname sem vincular a conexão ao IP validado. A prova de “DNS rebinding” no teste cobre DNS já privado, não a troca entre validação e conexão. Não declarar proteção completa sem resolver/testar esse intervalo e o destino efetivamente conectado. Não foram realizadas tentativas contra serviços internos.

O classificador permite extração em domínio desconhecido (`extractionAllowedByStore: true` quando não há loja). Defaults de lojas também ligam extração, sem registro comprovado de permissão. O prompt permite aquisição de fontes autorizadas; configuração permissiva não substitui autorização.

A captura guarda itens locais e aguarda o lote inteiro no mesmo request; resultados finais só são escritos depois de todos os workers. Não há prova de retomada automática após morte do processo ou garantia de idempotência de captura concorrente: a chave é gravada no fim, sem reserva atômica inicial. Isso pode repetir registros/custos em requests simultâneos. Não é necessário introduzir uma infraestrutura distribuída para corrigir; é necessário explicitar e testar o contrato de recuperação/idempotência.

Na versão inspecionada, IA já inclui oito provedores. Há schema de sugestões, payload compacto, limites, sinalização e preservação de campos manuais. Isso é trabalho real, mas amplia o P1 enquanto o P0 está aberto. Endpoint customizado é rotulado `free`, ativável sem opt-in explícito quando configurado, e o estimador retorna zero para tiers free/local. A aplicação não comprova que qualquer endpoint/modelo customizado seja gratuito. Orçamento atual usa estimativas/contador local e não foi demonstrado como teto atômico sob concorrência. Não houve chamada paga nesta avaliação.

Indicadores são calculados sobre operações locais; não foram encontrados custo total por oferta válida publicada, medição real de tempo de cadastro/revisão ou experimento de produtividade com Graziela. A contagem “duplicidades evitadas” conta capturas com candidatos encontrados; isso não demonstra que uma duplicação foi efetivamente evitada. Não atribuir ganho de produtividade comprovado a sinais de interface.

## Design e prioridade

Identidade Solaris mantida; operações agrupadas e vazio honesto. O painel vai além de CRUD. A visão geral usa muitos cartões grandes/arredondados; no mobile fica longa e com menor densidade. A referência a produtos SaaS maduros não está comprovada por aparência: falta medir esforço, cliques, entendimento e tempo com a operadora. Editor possui seções contextuais e “Salvar e próximo”; não exigir autosave como obrigatório, porque o prompt pede avaliá-lo. Acessibilidade integral, teclado/modal/foco e leitor de tela não foram homologados nesta revisão.

## Evidências e limites dos testes

Revisão anterior na mesma conversa: TypeScript, lint, build client/SSR passaram; 18 testes unitários e 8 Playwright desktop/mobile passaram em sandbox temporário isolado, sem backend real e IA desativada. A suíte de browser testa publicação seguida de distribuição interna, não presença da oferta na vitrine pública.

Nesta análise de aderência, a suíte unitária atual foi repetida: **23/23 passaram** (dois arquivos). O conjunto já inclui novos casos de adaptadores HTML; por isso a contagem é maior que a da passagem anterior. Build e browser não foram repetidos após essas evoluções de fonte. Os probes de corrupção e rejeição rodaram apenas com arquivos temporários próprios/estado em memória; não gravaram no Supabase. As demais observações são análise de código, sem alegar exploração remota.

Não realizados: homologação com fontes comerciais reais autorizadas; integrações IA vivas; simulação completa de interrupção/concorrência/RLS/RPC; regressão integral do aplicativo; auditoria completa de acessibilidade; medição de produtividade/custo total com operadora. Nenhuma nova dependência foi instalada nesta avaliação.

## Classificação da entrega e ordem recomendada

- IMPLEMENTADO E TESTADO: automações determinísticas e jornadas explicitamente delimitadas ao ambiente local na matriz.
- IMPLEMENTADO PARCIALMENTE: central completa como produto operacional, inteligência contextual, uploads/privacidade, autorização, custos e manutenção.
- NÃO IMPLEMENTADO: integração efetiva da escrita/publicação administrativa ao banco/vitrine; métricas comprovadas de custo total por oferta válida e produtividade humana.
- BLOQUEADO PARA PRODUÇÃO: aceite até resolver persistência, acesso e integridade; fontes comerciais e infraestrutura autorizadas continuam pendências externas.
- PREPARADO PARA EVOLUÇÃO FUTURA: contratos internos, SQL e módulos de extração. OCR/extensão/agentes/automação distribuída podem permanecer fora da entrega, conforme prompt.

Ordem recomendada: (1) fechar segurança e backend compartilhado; (2) corrigir conferência, identidade de produto, rejeição e recuperação; (3) provar captura→rascunho→revisão→oferta pública→retirada por duas identidades; (4) testar falhas/concorrência/regressões e acessibilidade; (5) medir fluxo com Graziela; (6) só então ampliar provedores/automação. Não há justificativa para reescrever toda a interface: preservar os componentes e parsers úteis e concluir as fronteiras faltantes.

## Rechecagem corretiva do código — 05/12/2026

Esta seção atualiza os defeitos de código encontrados acima. As classificações abaixo distinguem correção local de homologação remota; não substituem nem apagam a evidência histórica de 03/12.

- **P1 de identidade, publicação e revisão — corrigido no código local.** A publicação não mescla por título. Uma captura só se vincula a produto canônico após escolha explícita; caso contrário, cria um novo produto base. Checklist, versão e referência de permissão são validadas no backend, e URL de origem/destino precisa corresponder aos domínios cadastrados da loja. SQL repete esses controles antes de projetar a versão publicada.
- **Cupom sem evidência versionada — corrigido no código local e no SQL.** O snapshot guarda as condições comerciais revistas e referência; mudanças invalidam o snapshot e publicação sem revisão atual é rejeitada.
- **Perda silenciosa de JSON — corrigido.** Apenas arquivo ausente inicia estado vazio. Corrupção, estrutura incompatível, permissão e I/O falham sem sobrescrever o arquivo; há regressão que verifica os bytes inválidos preservados.
- **Rejeição de sugestão de IA — corrigida.** Rejeitar limpa o valor sugerido e remove sua procedência. O teste confirma ambos os resultados.
- **DNS rebinding/extração sem permissão — corrigidos no código local.** O transporte conecta ao IP público validado mantendo o hostname para TLS; cada redirect é novamente validado. Domínios desconhecidos e lojas sem extração/referência registrada não fazem fetch. Lojas iniciais e lojas novas vêm bloqueadas por padrão. Testes não acessam rede externa.
- **Repetição da captura — corrigida no código local.** A chave é reservada antes do processamento; a repetição idêntica retoma a resposta e o mesmo identificador com payload diferente conflita. O estado persistente em produção depende dos RPCs e da migration ainda não aplicada.
- **Integração compartilhada — implementada no código/SQL, ainda não homologada.** Há RPC server-only com controle de role e revisão otimista e projeção transacional para as tabelas que a vitrine já consulta. A instalação bloqueia se encontrar dados no protótipo normalizado antigo. O código remoto só funcionará após configuração e aplicação autorizada de `db/admin-workspace.sql` e `db/admin-storage.sql`.
- **Custos — parcialmente atendidos.** IA exige opt-in e o endpoint customizado é declarado como potencialmente pago. Orçamentos guardam estimativas; não são um hard cap de cobrança do fornecedor. Não há ensaio com provedor real nem custo total por oferta válida.
- **Resultado técnico em 05/12.** TSC, lint e build passaram; Vitest serial 30 arquivos/192 testes passou; PGlite cobre publicação/cupom/idempotência/preflight legado. A suíte visual completa terminou com 146/154: todos os 32 casos administrativos passaram em desktop e mobile; os 8 erros ficaram nos testes de conta/cadastro (login desabilitado sem configuração Supabase e seletor de cadastro esperando `Criar conta`, enquanto a interface mostra `Criar minha conta`). Os extremos responsivos 280 px e 1920 px passaram. A suíte global não está aprovada. Uma primeira rodada visual usou `.local-admin-data/operations.json`; o arquivo não foi limpo porque pode conter trabalho preexistente. O runner foi alterado para usar estado temporário isolado e evitar mutações admin quando o destino Supabase/URL é explícito.

### Pendências reais de aceite

- Confirmar fonte e direitos comerciais/editoriais. O papel `owner` já tem registro ativo e a sessão abriu o painel no dev server local; migrations, buckets, RLS/RPC e grants foram aplicados/verificados. Ainda falta configurar a chave server-only no host Netlify autorizado e homologar gravação/revisão/publicação/retirada/leitura anônima, além de vincular o deploy ao commit e documentar rollback.
- Validar extração apenas por loja com autorização documentada e checar direitos das imagens. Nenhum método local prova os termos de uso de uma fonte específica.
- Repetir o fluxo com a operadora, medir tempo/cliques/erros e estabelecer baseline de custo real. Telemetria estimada e métricas locais não comprovam produtividade.
- A regressão visual integral passou 194/194 em desktop, mobile e extremos 280/1920 px; a prévia local da conta passou 6/6 e redireciona na build de produção. Completar leitor de tela real e a homologação de autenticação de usuário final/roles na origem publicada.

**Status atualizado em 07/12/2026:** os P1 de código descritos nesta análise estão corrigidos localmente e cobertos por testes; o sandbox administrativo agora falha fechado fora de localhost/desenvolvimento. Migrations e buckets estão aplicados, grants confirmados, e o owner foi autenticado no dev server local. A Central permanece **IMPLEMENTADA PARCIALMENTE / BLOQUEADA PARA PRODUÇÃO** enquanto faltarem fonte/direitos aprovados, segredo no host autorizado, CRUD e leitura pública remotos homologados, e vínculo do deploy ao commit de release.
