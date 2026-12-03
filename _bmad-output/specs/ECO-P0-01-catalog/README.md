# ECO-P0-01 — Conteúdo comercial verificável

**Status:** BLOQUEADA por fonte comercial e decisões do responsável.  
**Produto:** EconomizAI / catálogo público.  
**Data da evidência:** 02/12/2026.

## Objetivo

Publicar somente produtos ou cupons cuja origem, autorização de uso, disponibilidade, preço/condições, destino e validade foram conferidos. Visitantes devem receber os itens reais vigentes ou um estado vazio explícito. Fixtures de teste e dados de demonstração nunca podem aparecer como ofertas.

## Fatos e limites

- Supabase `app1 Projects`: 2 lojas, 6 categorias, 0 produtos e 0 cupons, em consulta administrativa somente de leitura.
- Este checkout não tem `.env.local`; `bun run catalog:check` não conseguiu provar a leitura REST anônima. Não copiar credenciais de outra pasta.
- O manifesto atual já possui validação estrutural, preço, URLs, loja/categoria, disponibilidade e janela temporal de sete dias em `src/domain/catalog-manifest-schema.ts` e `src/domain/catalog-manifest.ts`. `bun run catalog:sql` apenas gera SQL local e exige ao menos um item conferido.
- O contrato atual registra `source_url` e `destination_url`, mas não prova licença/autorização da fonte nem a aprovação editorial de cada item. A responsabilidade geral está confirmada em DEC-013; não acrescentar campos ou painel antes de o dono do produto decidir como guardar a evidência por item.
- O manifesto permite somente `str_amazon` e `str_mercado_livre` em `src/domain/catalog-manifest-schema.ts`. Produtos e cupons devem obedecer às lojas e categorias já permitidas pelo contrato; incluir KaBuM exigiria atualizar o contrato/host e alinhar o cadastro de lojas antes de qualquer item. Novas fontes afiliadas, regras de cupom e alterações de schema precisam de decisão explícita e análise separada.
- O MVP pode começar com ofertas de produtos verificadas e zero cupons (DEC-012). A interface deve indicar a ausência de cupons. A meta aproximada de volume está registrada em DEC-013.
- Por DEC-013, o usuário gerenciará, revisará, atualizará e retirará o conteúdo; a descoberta será manual com apoio de IA. A meta aproximada é 20 registros totais entre produtos com desconto e cupons, sem exigir itens não verificáveis para atingir o número.
- Nenhuma migration remota, escrita, publicação ou alteração de conta está autorizada por esta spec.

## Pesquisa de programas oficiais (02/12/2026; nenhum aprovado)

- Amazon Associados: as políticas oficiais condicionam a exibição de preço/disponibilidade a links ou ao API de Divulgação de Produtos, restringem rastreamento de preços sem aprovação e vedam o uso de conteúdo do programa para promover produtos de outros sites. As políticas também proíbem usar esse conteúdo para desenvolver ou aprimorar modelos de linguagem. Como o EconomizAI é um catálogo multiloja e usa dados de preço, o programa não deve ser tratado como fonte padrão; qualquer uso exigiria confirmação de elegibilidade e autorização compatível com o produto. [Políticas oficiais da Amazon](https://associados.amazon.com.br/help/operating/policies).
- Shopee Afiliados: os termos incluem sites e aplicativos entre as mídias afiliadas, mas exigem que a mídia seja informada na inscrição e aprovada; a licença explícita é para exibir os links de afiliado, sem concessão geral de propriedade intelectual. **Classificação: condicional.** Confirmar aprovação do domínio EconomizAI e se nome, imagem, preço, condições e divulgação em catálogo multiloja podem ser usados. Cupons nominais de outros afiliados não podem ser compartilhados. [Termos oficiais do programa](https://help.shopee.com.br/portal/10/article/124094-Programa-de-Afiliados-da-Shopee-Termos-e-Condi%C3%A7%C3%B5es).
- KaBuM! Afiliados via Awin: a página oficial informa que o parceiro aprovado recebe na plataforma materiais de promoções, cupons e ofertas e que a inscrição informa os tipos de divulgação e depende de aprovação. O perfil público do programa (ID 17729) permite pessoa física, tem atribuição de um dia/last click, proíbe cupons que não sejam enviados pela Awin e exige, em divulgação “De/Por”, a ressalva “Oferta válida enquanto durarem os estoques” ou “Sujeito a disponibilidade de estoque”; divulgação de cupom deve indicar “Sujeito a disponibilidade do lote de cupons”. Busca paga direta/indireta é proibida. **Classificação: condicional — candidato mais forte para a primeira verificação, ainda não aprovado.** [Página do KaBuM!](https://www.kabum.com.br/hotsite/afiliados/) · [Perfil do programa na Awin](https://ui.awin.com/merchant-profile/17729).
- Escopo Awin: a documentação oficial diz que os feeds podem conter nome, descrição, preço, imagens e deep links, e são usados por comparadores, portais de compras e sites de ofertas. Imagens/logos só têm permissão quando disponibilizados pela Awin ao publisher aceito no programa correspondente; material fora do feed requer consentimento do anunciante. O material também deve ser atualizado e removido quando a parceria termina ou houver solicitação. **Limite:** não foi possível verificar sem conta aprovada se o programa específico do KaBuM oferece feed, quais campos contém, sua atualização, nem a aprovação do domínio EconomizAI. [FAQ de feeds de produto](https://success.awin.com/articles/en_US/Knowledge/Product-Data-Feed-FAQ) · [Permissão para imagens e criativos](https://success.awin.com/s/article/Can-I-use-any-images-from-the-advertiser-s-website?language=en_US) · [Termos Awin Brasil 2026](https://www.awin.com/docs.awin.com/Legal/Publisher%2BTerms/2026/BR_PT_Awin%2BBrazil%2BPublisher%2Bterms_2026.pdf).
- Atualização de termos/IA: os Termos Awin Brasil de 2026, divulgados como efetivos para publishers em 24/11/2026, incluem autorização para recolher, guardar, analisar, usar e compartilhar com anunciantes certos dados de tráfego automatizado/LLM do espaço virtual do publisher (cláusulas 3.12 e 10.6). Isso trata de bots visitando o EconomizAI, não é uma permissão para enviar dados do feed à IA para seleção de produtos. Antes de aceitar os termos ou instalar código/tag da Awin, confirmar que coleta é feita, quais ferramentas a ativam e como configurar/explicar essa medição. [Atualização oficial dos termos](https://success.awin.com/articles/en_US/Knowledge/Publisher-Terms-Update) · [Termos Awin Brasil 2026](https://www.awin.com/docs.awin.com/Legal/Publisher%2BTerms/2026/BR_PT_Awin%2BBrazil%2BPublisher%2Bterms_2026.pdf).
- Mercado Livre Afiliados e Criadores: o portal oficial oferece links de recomendação e cupons. A FAQ oficial exige informação correta e atualizada e veda compartilhar links/IDs em sites não declarados. O domínio do EconomizAI, a aprovação da conta e os direitos para reutilizar textos/imagens/dados no catálogo ainda precisam ser confirmados; a página do programa não foi considerada uma licença geral de redistribuição. [Programa oficial](https://www.mercadolivre.com.br/l/afiliados-home) · [FAQ oficial de afiliados](https://www.mercadolivre.com.br/l/primeiros-passos-perguntas-frequentes-para-afiliados).
- Mercado Livre Developers: os termos da API autorizam o uso do conteúdo dentro do escopo da licença, exigem remoção quando ele deixa de estar público e dizem que conteúdo exibido pelo desenvolvedor não deve ser combinado com conteúdo de terceiros. **Inferência:** essa licença de API parece incompatível com o catálogo multiloja; não adotar essa API sem esclarecimento/autorização escrita. Isso não decide os termos separados do programa de afiliados. [Termos oficiais para Desenvolvedores](https://developers.mercadolivre.com.br/pt_br/termos-e-condicoes).
- Compatibilidade local: além da lista fechada de lojas, o validador exige URLs de loja sem query/hash e o gerador SQL atual deixa `affiliate_url` nulo. Uma escolha que exija deep links Awin rastreados depende de decisão e revisão próprias do contrato de URLs, campo afiliado, SQL e destino público; não converter links existentes por conta própria.
- Resultado: pesquisa oficial ajuda a comparar candidatos, mas ainda não identifica uma fonte aprovada para este catálogo. Não extrair, copiar ou publicar conteúdo de varejista com base apenas na disponibilidade pública da página.

## Triagem de fontes para a pesquisa manual

1. A IA pode sugerir lojas, programas e páginas oficiais de regras. Trate toda sugestão como pista; não importe em lote, raspe páginas ou publique conteúdo automaticamente.
2. Antes de copiar dados de produto, preço, disponibilidade, imagem ou cupom, confira os termos oficiais e, se necessário, peça confirmação escrita ao varejista/programa. Registre URL e data da evidência, conta/domínio aprovado e os usos autorizados: catálogo público multiloja, campos permitidos, atribuição, links comerciais, uso em ferramentas de IA, atualização e retirada.
3. Classifique cada fonte como **candidata** (identificada, sem uso permitido), **condicional** (pendente de aprovação ou esclarecimento), **aprovada** (evidência cobre o uso e o domínio do EconomizAI) ou **em espera** (restrição aparente ou resposta pendente). Só fonte aprovada avança a um item no manifesto.
4. Depois da aprovação da fonte, o usuário confere manualmente cada candidato na página de origem: preço/condições, disponibilidade, destino, validade e data da checagem. A IA não comprova esses fatos; erro, expiração, página indisponível ou permissão ambígua mantém o item fora da publicação.
5. Defina a cadência de revisão com base nos termos e na velocidade de mudança da fonte. A janela de sete dias do validador é um limite estrutural existente, não uma garantia de que todo preço continue correto durante sete dias. Revalide antes de aprovar e retire/atualize assim que a fonte ou a autorização deixar de sustentar o item.
6. Monte a meta de aproximadamente 20 somente com itens aprovados e verificáveis; não há proporção obrigatória entre produtos e cupons. Comece com zero cupons se nenhum passar pela triagem.

**Estado atual da triagem:** Shopee Afiliados, KaBuM! via Awin e Mercado Livre Afiliados são **condicionais**. KaBuM!/Awin é o primeiro candidato para verificar por divulgar regras claras para ofertas/cupom e pelo uso de feeds Awin em portais de compras; aprovação, feed específico, campos, atualização e licença para este domínio/catálogo continuam sem comprovação. O perfil do programa prevê ressalvas visíveis para preço e cupons, e a participação exige cadastro/aceite dos termos Awin e aprovação do anunciante. Não criar conta nem aceitar termos sem decisão explícita do usuário. Mercado Livre Developers e Amazon Associados permanecem **em espera** até esclarecimento ou aprovação compatível com os usos acima. Nenhuma classificação substitui revisão dos termos vigentes ou autorização escrita.

### Perguntas para o programa KaBuM!/Awin (rascunho, não enviado)

- O domínio público do EconomizAI é elegível como site de ofertas/comparação e pode ser cadastrado como espaço publicitário para o programa KaBuM! BR (ID 17729)?
- O programa disponibiliza feed para este publisher? Quais campos e imagens podem aparecer no catálogo e qual é a cadência oficial de atualização e retirada?
- Os termos permitem exibir produtos KaBuM! junto com ofertas de outras lojas e tratar os itens manualmente com apoio de IA, mantendo a conferência e aprovação humana?
- Para cada item, o link publicado deve ser o deep link rastreado da Awin? Como ele deve ser representado no site, e quais avisos de preço/estoque/cupom são obrigatórios?
- Há restrição específica para usar os materiais aprovados em banco público, guardar cópias locais, ou depois da suspensão/término da parceria?
- Quais dados de tráfego automatizado/LLM são recolhidos pelo código de rastreamento, MasterTag ou outros recursos requeridos, para quais destinatários e com quais opções de configuração?

## Contratos e propriedade

| Conceito | Dono atual | Contrato |
| --- | --- | --- |
| Elegibilidade comercial | Dono do produto + responsável editorial | Cada registro tem fonte autorizada, responsável e evidência verificável de validade/condições. |
| Validação determinística | `src/domain/catalog-manifest.ts` | `validateCatalogManifest(input, { publish, now })` retorna `valid` ou erros estáveis. Reusar antes de criar outra validação. |
| Prévia SQL | `scripts/catalog-sql.ts` e `src/lib/catalog-sql.ts` | Gera arquivo local; jamais executa SQL no banco. |
| Leitura pública | `scripts/catalog-check.ts` e serviços Supabase do catálogo | GET com chave pública; sem configuração, incompleto, erro e resultado vazio permanecem estados distintos. |
| Apresentação | Catálogo Solaris existente | Renderiza somente registros retornados pelo serviço, sem preencher vazio com oferta de mock. |

## Ladder de trabalho

| Slice | Seam | Artefato revisável | Critério de aceite |
| --- | --- | --- | --- |
| [00 — Decisões editoriais](slices/00-decisoes-editoriais.md) | Dono do produto → requisito e responsável editorial | Decisões e fonte autorizada registradas em `decisions.md` | Todas as decisões e responsabilidades necessárias para um item real têm resposta; nenhuma é presumida. |
| [01 — Evidência do item](slices/01-evidencia-do-item.md) | Fonte autorizada → registro editorial local | Um ou mais registros fornecidos pelo responsável, com evidência e datas | A pessoa responsável aprova fonte, permissão, preço/condições, disponibilidade, destino e validade. Nenhum mock é promovido. |
| [02 — Prévia local](slices/02-previa-local.md) | Manifesto → `validateCatalogManifest` → gerador SQL | Resultado do validador e diff SQL local | Itens exatos passam validação de publicação com relógio explícito; SQL revisado e reprodutível, sem execução remota. |
| [03 — Leitura pública](slices/03-leitura-publica.md) | Banco autorizado → GET anônimo → rota existente | Resultado de REST e jornada pública com IDs, contagem, origem e data, sem segredo | Apenas registros aprovados e vigentes aparecem; vazio continua vazio; item vencido não aparece. Exige autorização própria para a escrita necessária. |
| [04 — Manutenção](slices/04-manutencao.md) | Responsável editorial → revisão/retirada | Procedimento de atualização, validade e responsável | Revisão de preço, disponibilidade, destino e validade tem responsável e cadência decididos pelo produto; itens vencidos são retirados ou ficam inelegíveis. |

## Dependências humanas

1. Qual fonte específica será usada e qual evidência confirma permissão para cada conteúdo e dado do item?
2. Qual cadência de revisão e retirada é compatível com a fonte escolhida? O usuário será o responsável editorial (DEC-013).
3. A meta de cerca de 20 registros totais (DEC-013) segue adequada após a seleção e a validação da fonte? A divisão pode variar e zero cupons continua permitido (DEC-012).
4. Depois de revisar conteúdo e SQL localmente, quem autorizará a escrita remota e em qual ambiente?
5. O acesso público ao catálogo está configurado para validar uma consulta anônima?

## Fora do escopo

Scraping, painel editorial, escolha automática de produtos, volume inventado, preço ou prazo sem verificação, links afiliados presumidos, resgate/validação operacional de cupom, escrita SQL sem autorização, mudança de schema, deploy, conta ou domínio.

## Next Agent Prompt

Retome `_bmad-output/current-state.md` e esta spec. Não pergunte novamente quem será o responsável editorial nem a meta aproximada: o usuário assumiu a gestão do conteúdo e definiu cerca de 20 registros totais (DEC-013). Siga a triagem de fontes acima e compare páginas oficiais; mantenha fonte, permissão e cadência em aberto até haver evidência. Use IA para localizar candidatos e o usuário para conferir cada item. Com fonte aprovada e permissão documentada, gere uma prévia local com o manifesto existente, faça a revisão editorial e só depois trate de autorização separada para escrita remota. Depois verifique a leitura REST e a rota pública e registre as evidências no backlog, na auditoria e no estado atual.
