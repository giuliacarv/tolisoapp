# Política de retenção e exclusão de dados — minuta interna

> **Status: minuta técnica para revisão jurídica e aprovação da responsável. Não publicar nem tratar como política aprovada.**
>
> Esta minuta registra o comportamento observado no código e a auditoria Supabase de 06/12/2026, com a atualização do template OTP e a revisão de fontes jurídicas oficiais anotadas em 07/12/2026. Ela não substitui a identificação do controlador, a revisão jurídica, nem a confirmação dos prazos dos fornecedores.

## 1. Objetivo e escopo

Definir uma regra verificável para manter e eliminar os dados pessoais usados nas funções de conta do Tô Liso. O escopo atual é limitado a cadastro/autenticação, perfil, favoritos, histórico recente e preferências guardadas no navegador. Créditos, pagamentos, resgates, marketing, análise de audiência e formulário de contato não fazem parte do fluxo ativo descrito nesta minuta.

O cadastro público de produtos e cupons é um catálogo editorial separado dos dados da conta. A exclusão da conta não deve apagar produtos públicos nem registros editoriais compartilhados. Se a pessoa também tiver acesso administrativo, a operação precisa transferir ou encerrar esse acesso antes de remover a identidade.

## 2. Regras propostas

1. Manter cada dado identificável somente enquanto necessário à finalidade documentada ou a uma obrigação específica.
2. Não usar um prazo genérico de retenção para todos os dados.
3. Após uma solicitação confirmada de exclusão, remover do ambiente ativo a identidade de autenticação e os dados de conta vinculados, salvo retenção específica validada pela área jurídica.
4. Para qualquer exceção, registrar a categoria, a finalidade, a base aplicável, quem tem acesso, o prazo e como a informação será eliminada ao final.
5. Informar com clareza quando uma exclusão não puder ser imediata por obrigação legal ou limitação técnica. Dados mantidos por exceção devem ter acesso restrito e não podem continuar disponíveis para a finalidade encerrada.
6. Não prometer eliminação imediata de logs ou backups de fornecedores sem conhecer e validar suas configurações e ciclos de expiração.
7. Não guardar senha, código de confirmação, token de sessão ou cópia desnecessária do e-mail em um registro de solicitação.

Essas regras são uma proposta operacional, não uma conclusão jurídica. A LGPD prevê o término do tratamento quando a finalidade for alcançada ou os dados deixarem de ser necessários e determina eliminação após o término, ressalvadas hipóteses legais específicas. A aprovação deve confirmar a aplicação dessas hipóteses às operações reais do serviço. [LGPD, arts. 15, 16 e 18](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm)

Essa referência não significa que toda solicitação de encerramento implique eliminar qualquer registro. O art. 18, IV, trata de dados desnecessários, excessivos ou tratados em desconformidade; o inciso VI trata da eliminação de dados pessoais tratados com consentimento, ressalvadas as hipóteses do art. 16. A versão pública deve explicar as regras aplicáveis a cada categoria depois que a entidade confirmar as bases legais e eventuais obrigações de conservação. Esta minuta não conclui que uma base legal específica se aplica a todos os dados da conta.

## 3. Inventário e matriz de retenção

| Categoria | Onde aparece hoje | Regra proposta | Confirmação pendente |
| --- | --- | --- | --- |
| Identidade de conta, e-mail e credenciais protegidas | Supabase Auth | Enquanto a conta estiver ativa. Após a exclusão confirmada, remover o usuário do Auth, sem exclusão lógica intencional. Não reter senha em texto aberto. | Testar em conta controlada o fluxo de desafio, exclusão, sessões e tratamento de JWT já emitido. |
| Perfil | public.profiles | Enquanto a conta estiver ativa; remover junto com a identidade após exclusão confirmada, salvo exceção documentada. | Confirmar o resultado em homologação depois da correção do fluxo. |
| Favoritos e histórico recente | public.user_favorites e public.user_recent_views | Enquanto a conta estiver ativa; remover junto com a identidade após exclusão confirmada, salvo exceção documentada. | Confirmar o resultado em homologação depois da correção do fluxo. |
| Preferências e itens mantidos localmente | Armazenamento do navegador | Remover apenas os dados de conta que o fluxo local consegue identificar no navegador em que a pessoa concluiu a exclusão. Preferências de visitante e outros dispositivos não são alcançados por essa ação. | Validar a lista completa de chaves locais e documentar a ação para outros navegadores/dispositivos. |
| Logs de autenticação e segurança | Supabase Auth e demais provedores | Não definir prazo nesta minuta. Confirmar quais logs existem, seus dados, acesso, exportação e expiração antes de publicar um prazo. | Consultar plano/configuração dos provedores e revisão jurídica. |
| Logs de API e banco acessíveis no Supabase Studio | Supabase Logs in Studio | No plano Free observado, a documentação informa retenção de 1 dia para logs de API e banco. Esse prazo não deve ser estendido a logs de Auth, a todos os dados internos do provedor ou a registros legais de acesso. | Plano Free observado no Dashboard em 07/12/2026; prazo API/banco confirmado na [documentação de logs do Supabase](https://supabase.com/docs/guides/observability/logs?product=functions). Confirmar quais tipos de evento específicos estão disponíveis. |
| Logs de execução de Functions | Netlify | A Netlify documenta pelo menos 24 horas de logs de funções e até 7 dias em determinados planos. Isso não prova retenção de access logs HTTP nem o plano da equipe do site de produção. | Política publicada em [Function logs](https://docs.netlify.com/build/functions/logs/); confirmar conta, equipe, plano e configuração do site de produção. |
| Registros de acesso à aplicação | Provedor de hospedagem e infraestrutura | Identificar se existem, quais campos contêm e quem os controla. Aplicar prazo legal somente após confirmar o enquadramento do operador e se os registros efetivamente mantidos se enquadram na obrigação. O Marco Civil prevê seis meses para os provedores de aplicações constituídos como pessoa jurídica que exerçam a atividade profissionalmente, de forma organizada e com fins econômicos. | Confirmar entidade operadora, modelo de operação e access logs efetivamente coletados. [Marco Civil, art. 15](https://planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12965.htm) |
| Backups e restauração | Banco e provedores de hospedagem | O Dashboard do projeto Supabase informa plano Free sem backups programados; PITR aparece como recurso do Pro. Isso não confirma ausência de cópias técnicas internas nem informa retenção de Netlify. Não prometer prazo ou eliminação individual até confirmar a política dos provedores e o processo para reaplicar exclusões após restauração. | Observado em leitura no Supabase Dashboard em 07/12/2026. Confirmar retenção de infraestrutura do Supabase, logs/backups da Netlify e política de restauração. |
| Dados de acesso administrativo | Supabase Auth e futura tabela catalog_operators | Transferir a responsabilidade operacional antes de remover um operador. O fluxo de autoexclusão deve bloquear contas administrativas ativas. | Validar a regra com a responsável e testar após implantação da tabela administrativa. |
| Pedidos de privacidade e canal de contato | Não há hoje um canal geral publicado nem registro de atendimento verificado | Definir um canal oficial e responsável pelo atendimento, com acesso e retenção mínima. Não registrar códigos de confirmação ou conteúdo excessivo. | Confirmar a entidade controladora e o canal. Avaliar se a indicação de encarregado é obrigatória ou se a entidade pode usar a dispensa regulamentar aplicável a agentes de pequeno porte; mesmo nessa hipótese, deve haver canal para titulares. |

Prazo conhecido não significa que todos os registros desse tipo sejam coletados: a documentação do plano Free informa 1 dia para logs de API e banco do Supabase Studio; a Netlify informa pelo menos 24 horas para logs de funções, com extensão a 7 dias em alguns planos. O plano do site Netlify de produção, os logs de Auth e segurança, access logs HTTP, evidências de pedidos e cópias técnicas internas seguem sem confirmação. Nenhum prazo deve ser extrapolado para preencher essas lacunas.

## 4. Fluxo proposto para exclusão da conta

1. A pessoa entra na própria conta e inicia a exclusão.
2. O servidor verifica a sessão e exige confirmação de identidade por um método de e-mail funcional, com criação de conta desabilitada.
3. O servidor confirma que a identidade não possui acesso administrativo ativo.
4. Após a confirmação explícita, o servidor exclui a identidade no Supabase Auth usando credencial privada exclusivamente no servidor.
5. As linhas de perfil, favoritos e histórico vinculadas à identidade são removidas pelas chaves estrangeiras configuradas com cascata no banco.
6. O navegador em uso limpa as chaves locais de conta que o app controla. A pessoa deve receber instrução para remover manualmente dados equivalentes em outros dispositivos, se desejar.
7. O texto público informa separadamente qualquer retenção legal ou técnica que ainda exista; não declara apagamento imediato de cópias de backup ou de tokens já emitidos.

### Bloqueio técnico encontrado e correção local

O fluxo anterior chamava Supabase Auth reauthenticate e depois tentava validar o código com verifyOtp usando o tipo reauthentication. A documentação atual descreve esse código como nonce destinado ao fluxo updateUser de troca de senha, e não como um OTP genérico de login. O código local foi alterado para emitir um OTP de login para o e-mail já confirmado, com criação de usuário desabilitada, validá-lo em um cliente temporário, comparar a identidade recebida com a sessão atual e só então excluir a conta. A exclusão de contas administrativas ativas também é bloqueada. Essas alterações ainda precisam passar pelos testes de integração e pelo teste de e-mail em conta controlada. [Supabase: reauthenticate](https://supabase.com/docs/reference/javascript/auth-reauthenticate) e [segurança de senha](https://supabase.com/docs/guides/auth/password-security).

O modelo local de e-mail Magic link or OTP foi atualizado para texto genérico de acesso ao Tô Liso. Em 07/12/2026, o assunto e o corpo equivalentes foram salvos no projeto Supabase `rgheplnxfngudbezgykg` e confirmados após recarregar o Dashboard. O template contém `{{ .Token }}` e não inclui link exclusivo do painel. A alteração está aplicada; ainda faltam teste de entrega e validação do fluxo com uma conta controlada. O painel administrativo e a conta de consumidor compartilham esse modelo de autenticação.

O Supabase informa que excluir um usuário remove sessões e impede a emissão de novos tokens de acesso, mas um JWT já emitido pode continuar válido até expirar. O produto deve validar esse comportamento no seu caminho de autorização e não prometer revogação retroativa instantânea. [Supabase: gestão de usuários](https://supabase.com/docs/guides/auth/managing-user-data#deleting-users).

## 5. Revisão das políticas RLS existentes

Foi feita uma consulta somente de leitura ao projeto Supabase configurado, sem alteração de schema ou dados, em 06/12/2026.

- RLS está ativa em profiles, user_favorites e user_recent_views.
- As três políticas limitam leitura ao user_id autenticado; perfil permite inserir/atualizar a própria linha; favoritos permitem inserir/apagar a própria linha; histórico permite apagar a própria linha e registrar novas visualizações pelo procedimento autorizado.
- Grants observados não dão acesso às tabelas privadas para anon; atualização direta de favoritos/histórico também não está liberada.
- As quatro tabelas públicas de catálogo possuem políticas de leitura restritas a lojas/categorias ativas e produtos/cupons publicados, disponíveis, atuais e relacionados a referências ativas.
- Em 07/12/2026, as migrations do workspace administrativo foram aplicadas ao projeto Supabase; `catalog_operators` existe, mas está sem operadores. A policy administrativa permite a leitura apenas da própria linha ativa e as RPCs de workspace ficam restritas ao servidor. Isso não comprova que um owner foi provisionado, que o host está configurado ou que o fluxo foi homologado.

Conclusão: as políticas RLS atuais para contas e catálogo atendem ao isolamento observado; não foi criada uma política duplicada. A política RLS administrativa deve ser revisada e validada no projeto de desenvolvimento antes de uma futura implantação do schema administrativo.

## 6. Bloqueios para publicar a política de privacidade

Preencher e validar todos estes itens antes de substituir o conteúdo público de /privacidade:

- Razão social e CNPJ da entidade controladora; endereço de contato quando aplicável.
- Canal oficial para solicitações de titulares e pessoa/equipe responsável pelo atendimento. Não publicar o e-mail interno da conta de infraestrutura como contato sem autorização.
- Avaliar e documentar a obrigação de indicar encarregado. A regra geral do art. 41 da LGPD prevê a indicação e a divulgação de seus dados de contato; a Resolução CD/ANPD nº 2/2022 dispensa determinados agentes de pequeno porte, que ainda devem disponibilizar canal de comunicação aos titulares. Não presumir que a entidade se enquadra nessa dispensa sem verificar os requisitos e riscos da operação. Se a indicação for exigida ou adotada, confirmar nome e contato para publicação.
- Confirmar a base legal e as exceções de conservação por categoria de dados; o pedido de encerramento da conta, por si só, não define o tratamento de todos os registros associados.
- A redação local de `/privacidade` foi corrigida em 07/12/2026 para condicionar os seis meses do art. 15 aos critérios legais do provedor de aplicações e esclarecer que o prazo não se estende automaticamente a todos os logs. O enquadramento do serviço e os registros efetivamente mantidos seguem sem confirmação; obter validação jurídica antes de aprovar ou publicar a política.
- Lista final dos dados e provedores efetivamente usados em produção.
- Prazo e procedimento de retenção para logs de Supabase e Netlify, backups, restaurações e eventos de segurança.
- Validação jurídica do enquadramento no Marco Civil e das bases legais por finalidade.
- Teste de ponta a ponta do desafio de e-mail, exclusão, cascata, sessão, dados locais e tratamento de conta administrativa.
- Revisão jurídica da minuta e aprovação editorial da versão pública.

Até esses itens serem confirmados, a página pública deve continuar identificando com precisão o que ainda não está disponível, mas não deve apresentar esta minuta como política aprovada nem afirmar prazos que não foram verificados.

## 7. Fontes oficiais e técnicas

- [Lei nº 13.709/2018 — LGPD, Planalto](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm)
- [Lei nº 12.965/2014 — Marco Civil da Internet, Planalto](https://planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12965.htm)
- [Direitos dos titulares, ANPD](https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados/direito-dos-titulares)
- [Resolução CD/ANPD nº 2/2022 — agentes de tratamento de pequeno porte, ANPD](https://www.gov.br/anpd/pt-br/acesso-a-informacao/institucional/atos-normativos/regulamentacoes_anpd/resolucao-cd-anpd-no-2-de-27-de-janeiro-de-2022)
- [Resolução CD/ANPD nº 18/2024 — publicação no Diário Oficial da União](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · [índice oficial de regulamentações da ANPD](https://www.gov.br/anpd/pt-br/acesso-a-informacao/institucional/atos-normativos/regulamentacoes_anpd/)
- [Supabase Auth: reauthenticate](https://supabase.com/docs/reference/javascript/auth-reauthenticate)
- [Supabase Auth: password security](https://supabase.com/docs/guides/auth/password-security)
- [Supabase Auth: managing user data](https://supabase.com/docs/guides/auth/managing-user-data)
- [Supabase: retenção de logs no Studio](https://supabase.com/docs/guides/observability/logs?product=functions)
- [Supabase: backups do banco](https://supabase.com/docs/guides/platform/backups)
- [Netlify: retenção de logs de Functions](https://docs.netlify.com/build/functions/logs/)
