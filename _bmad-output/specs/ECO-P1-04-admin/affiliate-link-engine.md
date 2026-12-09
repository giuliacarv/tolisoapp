# Affiliate Link Engine

Extensão do editor de ofertas de [ECO-P1-04](../../backlog.md#eco-p1-04--painel-administrativo-do-catálogo). Requisitos REQ-ADM-01/03, REQ-ADM-06 e REQ-ADM-09. Os fluxos de importação, captura e sincronização seguem o plano de cadastro existente.

## Operação

1. Em **Admin → Configurações → Integrações de afiliados**, use o perfil Gestor para configurar o provedor. Se a loja estiver ausente ou sem os domínios de afiliação necessários, use a ação da própria seção para registrar esses dados no cadastro existente.
2. Em Produtos ou Ofertas, inicie um rascunho manual ou edite uma oferta. Cole a **URL original do produto**. O editor sugere a loja correspondente se o domínio identificar uma única loja ativa. Você pode confirmar a sugestão ou selecionar a loja.
3. Escolha **Gerar automaticamente**, **Inserir link oficial manualmente** ou **Cadastrar sem monetização**, conforme as capacidades da loja. Um link de teste do Mercado Livre aparece em um campo próprio.
4. Em modo automático, o editor aguarda uma pausa na digitação, valida a origem e gera o link. O salvamento normal também gera ou recupera o resultado no servidor. Se houver falha, teste outra origem, tente novamente, use um link oficial ou salve um rascunho sem gerar link. Um rascunho automático sem link fica pendente na revisão.
5. Confirme o produto, vendedor, variante e destino na revisão editorial existente. A equipe pode pausar ou corrigir uma oferta previamente publicada pelos controles existentes.

## Arquitetura e persistência

```mermaid
flowchart LR
  Editor["Editor de ofertas"] --> Admin["Funções administrativas TanStack Start"]
  Config["Configurações de afiliados"] --> Admin
  Admin --> Engine["Affiliate Link Engine"]
  Engine --> Registry["Registro e validação por provedor"]
  Registry --> Shopee["Shopee Affiliate Open API"]
  Registry --> ML["Parametrização local Mercado Livre"]
  Engine --> Runtime["Supabase: configuração, quota, auditoria e deduplicação"]
  Admin --> Workspace["Workspace editorial e revisão"]
  Workspace --> Catalog["Projeção pública existente"]
```

- `src/domain/admin/affiliates.ts` concentra domínios, formatos de produto, identificadores de rastreamento, contratos e mensagens. A detecção usa hosts exatos para provedores conhecidos. Outras lojas usam os domínios cadastrados.
- `affiliate-engine.server.ts` autoriza, resolve origens, seleciona o provedor, vincula a geração à loja e à revisão da configuração, e verifica essa evidência antes da publicação pela aplicação. `affiliate-providers.server.ts` implementa os protocolos.
- `destinationUrl` e `affiliateUrl` continuam no rascunho/oferta, com projeção para `destination_url` e `affiliate_url`. `sourceUrl` continua como a fonte da conferência. Quando um link curto é resolvido, `affiliateOriginalUrl` guarda o endereço fornecido e `destinationUrl` guarda o produto resolvido. A configuração, data e prova criptografada da geração ficam privadas no workspace. Produtos canônicos e ofertas legadas conservam o modelo e o fluxo anteriores.
- A migration [admin-affiliates.sql](../../../db/admin-affiliates.sql) cria um registro privado de runtime em uma tabela Supabase com RLS e grants exclusivos de leitura/atualização ao servidor. A revisão do registro usa comparação e troca para impedir atualizações perdidas e reservas concorrentes. No sandbox, o motor usa o arquivo administrativo isolado. Não há alteração nas tabelas de catálogo.
- A quota local conservadora é de cinco novas operações por provedor e workspace por minuto. Resultados compatíveis são reutilizados durante 24 horas, com até 100 resultados recentes. Uma reserva impede gerações simultâneas equivalentes. Alterações de credencial ou configuração invalidam o cache. A Shopee exige uma prova da configuração atual para publicar. No Mercado Livre, uma configuração ativa permite manter os links anteriores já comprovados até uma atualização explícita do cadastro. A desativação de provedor afeta novas gerações e publicações. Ofertas já publicadas continuam sob revisão, pausa e validade editorial.
- Segredos e provas usam AES-256-GCM pelo mecanismo administrativo existente. Adote `ADMIN_SECRETS_ENCRYPTION_KEY` protegida e estável no servidor e `SUPABASE_SECRET_KEY` do projeto autorizado para o runtime. A troca de App Secret ocorre no painel Gestor. Se a chave mestra mudar, será necessário reaplicar as credenciais e regerar as provas com a nova chave.
- A resolução de encurtadores conhecidos segue até quatro saltos HTTPS, somente entre hosts do mesmo provedor. Cada conexão resolve e fixa endereços públicos, sem credenciais. `404` e `410` no encurtador indicam indisponibilidade. A validação estrutural de uma URL completa é separada da conferência de estoque, validade e elegibilidade comercial.

## Shopee

O [Explorer oficial brasileiro](https://open-api.affiliate.shopee.com.br/explorer/v2) confirma `POST /graphql`, a mutação `generateShortLink(input: ShortLinkInput!)`, `originUrl: String!`, a lista opcional de até cinco Sub IDs e a resposta `shortLink`. O código do Explorer calcula SHA-256 sobre App ID, timestamp em segundos, corpo JSON exato e App Secret, nessa ordem. Affiliate ID adicional não faz parte dessa operação. O limite de 64 caracteres por Sub ID e o alfabeto alfanumérico com ponto, hífen e sublinhado são restrições conservadoras do formulário. Os limites de tráfego e as permissões específicas da conta ainda precisam de confirmação no portal autenticado.

1. Acesse [Shopee Afiliados → Open API](https://affiliate.shopee.com.br/open_api) e entre com a conta aprovada. Abra **Open API** e confira a liberação. Se o portal apresentar **Solicitar acesso**, conclua o pedido por lá.
2. Em uma instância autorizada com a migration aplicada, abra **Integrações de afiliados → Shopee Afiliados** como Gestor. Insira App ID e App Secret no campo protegido. Salve a configuração, confira os Sub IDs e mantenha as credenciais no painel.
3. Insira uma URL original de produto elegível e clique em **Testar conexão**. O diagnóstico registra horário, código de resultado e o link oficial retornado. Se a opção de habilitação estiver marcada, um teste bem-sucedido com a configuração atual libera a geração. A confirmação comercial posterior usa os relatórios oficiais de cliques e conversões legítimas.

A aplicação testa o domínio do link na resposta e preserva o destino para conferência editorial. HTTP 429, falhas GraphQL em HTTP 200, timeouts e rejeições são tratados sem retransmitir a resposta sensível. HTTP 502, 503 e 504 sem `Retry-After` admitem uma retentativa. A integração usa o endpoint oficial fixo com redirecionamento desabilitado. Consulte a [orientação oficial de links](https://help.shopee.com.br/portal/10/article/128461-Passo-a-Passo-para-Gerar-Seus-Links-de-Afiliado) e o [guia de Sub IDs](https://help.shopee.com.br/portal/10/article/127556-Saiba%20como%20Customizar%20Links%20Utilizando%20o%20%22Sub_id%22).

## Mercado Livre

O programa orienta gerar links curtos ou completos no portal, escolhendo uma etiqueta. O [perfil social informado](https://www.mercadolivre.com.br/social/giuliajca) e os dois identificadores fornecidos são valores iniciais editáveis. As páginas do programa consultadas não documentam a aplicação de `matt_word` e `matt_tool` em URLs construídas fora do portal nem disponibilizam uma API pública de afiliados para esta conta. A API de desenvolvedores para vendedores tem outra finalidade. As referências complementares sobre a cláusula 1.8 apontam restrições para editar e encurtar Links Especiais. O texto integral dos termos oficiais não retornou no acesso público automatizado desta sessão. Confirme a redação vigente e o canal pescaoferta.com na conta do programa. [Primeiros passos](https://www.mercadolivre.com.br/l/afiliados-primeiros-passos) · [Gerador oficial](https://www.mercadolivre.com.br/l/afiliados-gerar-link) · [Termos do programa](https://www.mercadolivre.com.br/ajuda/30228) · [Análise técnica complementar](https://eduardo-rangel.com/ganhar-dinheiro-online/mercado-livre-afiliados-webhooks-automacoes/) · [Implementação comunitária](https://github.com/DeivianDS/mercadolivre-afiliados).

O conversor local reconhece URLs de catálogo e anúncios individuais. Preserva parâmetros de item, vendedor, variação e fragmentos da URL de entrada. Os parâmetros do perfil social, incluindo `ref`, `forceInApp`, `skipInApp`, `matt_ignore` e `#origin=copy_link`, não são copiados para a configuração nem inseridos nas URLs. A função desses valores opacos não foi comprovada para URLs de produtos. Entradas com rastreamento existente são identificadas. O ensaio local substitui somente identificadores reconhecidos no resultado de teste. O caminho comercial exige a URL original sem afiliação. Um teste local não valida elegibilidade, clique ou comissão.

Para a comparação real, copie a URL de um anúncio elegível. No **Gerador de link**, cole esse endereço, selecione sua etiqueta e escolha **Link completo → Gerar link**. Registre a URL oficial em Configurações e compare caminho, anúncio, vendedor, variação, rótulos e parâmetros com a sua URL original e o resultado do teste. Como alternativa operacional, cole o link oficial da oferta manualmente e preserve sua redação completa. Use o link curto oficial emitido pelo portal quando um link longo for indistinguível de uma parametrização experimental. Somente uma amostra pública oficial e relatórios de tráfego e conversões legítimas, quando disponíveis, podem esclarecer o funcionamento; a permissão para gerar links pelo método próprio exige confirmação expressa do programa para essa conta e canal.

A opção comercial exige simultaneamente uma referência oficial, uma referência de evidência e a aprovação do Gestor, além de `PESCAOFERTA_MERCADOLIVRE_AUTO_APPROVED=true` no servidor. Mantenha a opção do servidor ausente enquanto a geração própria estiver sem autorização comprovada. Se o programa não permitir a parametrização, mantenha a operação pelo Gerador oficial e inserção manual. Os testes locais e o acesso usual ao produto não justificam ativação comercial.

### Alcance de alterações de Matt Word e Matt Tool

**Somente novas ofertas** é o padrão. Salve os identificadores na integração. O motor usa os novos valores nas gerações seguintes. Ofertas antigas sem automação continuam com a modalidade anterior quando abertas. Um rascunho com link automático anterior preserva sua prova em uma edição que não altera a origem nem solicita geração.

**Selecionar ofertas existentes** permite marcar quais rascunhos ou ofertas do Mercado Livre devem receber os identificadores novos. **Todas as ofertas existentes** inclui rascunhos independentes, publicadas e pausadas dessa loja, exceto arquivadas. Após salvar e homologar os valores, clique em **Preparar atualização de links**. Ofertas com edição em andamento usam o rascunho mais recente sem sobrescrever conteúdo editorial. Uma publicada sem rascunho recebe um novo rascunho vinculado. A versão pública continua vigente até a nova revisão e publicação.

A operação em lote é restrita ao Gestor, usa a configuração salva exibida no painel e converte somente endereços diretos de produto compatíveis. O resultado apresenta quantas ofertas foram preparadas, já estavam atualizadas ou têm pendência de origem ou versão. Você pode tratar as pendentes no editor. As opções de alcance ficam visíveis durante o teste administrativo, e a preparação de rascunhos em lote exige a ativação comercial.

## Homologação e extensão

- Ensaios automatizados usam dados sintéticos. O Playwright isolado intercepta somente a URL fixa da API Shopee e fornece respostas de sucesso e rejeição.
- Para um novo provedor, adicione a identificação, validação de URLs e estratégia de geração ao registro. Um futuro módulo de lotes pode chamar a mesma fronteira servidor por item, com permissões apropriadas, reutilização, quota e controle de concorrência. Este trabalho não inclui um importador.
- Homologação de produção e aplicação remota da migration dependem de autorização. O ensaio comercial da Shopee depende das credenciais e da permissão da conta. A ativação comercial do Mercado Livre depende de autorização e evidência independente.
