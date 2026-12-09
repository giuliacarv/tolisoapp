# Histórico de alterações

## [2026-12-09]

### 🏷️ Nome PescaOferta

- O nome público passa a ser PescaOferta (pescaoferta.com) em textos, rodapé, painel e testes, no lugar de pescapromo.com.
- /ofertas: corrige hooks de densidade da grade que ficaram dentro de `onPatch` após a mesclagem.
- A publicação no cPanel por token de API aceita CPANEL_APP_ROOT absoluto.

### 🎛️ Densidade da grade de ofertas

- Colunas automáticas pela largura real do contêiner e por uma largura máxima de card (380 px): 2 no celular, 3 no notebook, 4 em 27" Full HD e 5 a 6 em telas maiores.
- Seletor "Colunas" em /ofertas (Auto, 1 a 6), limitado ao que cabe na tela e lembrado no navegador. A opção 1 mostra cada oferta como card em lista.
- Ofertas relacionadas e vistos recentemente usam a mesma regra automática.

### 🖥️ Home, ofertas e login em widescreen

- Home: hero na altura da tela e seções principais na altura do viewport em
  desktop. O cabeçalho fica compacto ao rolar. Categorias ganham subtítulo,
  blocos extras, ilustrações novas e CTA central. A seção de confiança ganha um
  mascote maior. Passos com o novo título. Cupons alinhados à busca. Rodapé com
  a logo 30% cortada e o selo sobre o “o”.
- Achados: carrossel infinito que avança um card por vez, card mais limpo e
  modal de produto refeito, maior.
- Faixa da home: a frase rolando deu lugar a uma faixa com os logos oficiais
  das lojas (Mercado Livre, Shopee, Amazon, Magalu, TikTok Shop, SHEIN, Casas
  Bahia e Americanas), em uma linha sem bordas, em preto a 40%, rolando sem
  fim. Os SVGs têm a margem interna recortada e cada logo é dimensionado pela
  área visual, para que nenhum pareça maior ou menor que os outros.
  A configuração da frase no admin foi removida. A função
  `public.home_ticker()`, criada no mesmo dia, ficou sem uso e aguarda remoção
  no Supabase.
- Categorias sem o círculo claro atrás das ilustrações, com mais respiro nas
  bordas e ilustrações inteiras dentro de cada card.
- Ofertas: filtros sem rolagem interna, grade de 3 colunas com 15 itens por
  página, carregamento automático até 50 itens e botão “Ver mais” a partir daí.
- “Vistos recentemente” com cards cerca de 30% menores. Login a 90% da largura.

### 💄 Ajustes de fidelidade ao pacote de design

- Ofertas: barra de filtros no tamanho e nos controles da referência.
- Cupons: busca em cápsula única e selos de loja maiores, com `data-logo-slot`.
- Menu de categorias com véu sobre a página; título final de “Como funciona”
  sem cortar o novo nome.

### ✏️ Nome do site: pescapromo.com

- Textos, títulos, metadados, FAQ, páginas legais e modelos de e-mail trocam
  “Tô Liso” por “pescapromo.com”. Logos, selos e a imagem de compartilhamento
  continuam com a marca antiga até chegarem os novos arquivos.

### 📐 Largura de 90% em desktop

- O container das telas públicas e do painel inicial do admin passa a ocupar 90% da largura da viewport a partir de 1024px, com teto de 180rem. Abaixo disso, o comportamento fluido anterior continua.
- Limites fixos de largura em ofertas foram removidos. Só layout; nenhum texto foi alterado.

### 🧪 Testes alinhados ao redesign

- Baselines Linux da home em 280 e 1920 px atualizadas. O redesign Feira só
  havia atualizado as referências win32; as Linux eram de 27/07/2026. O render
  atual tem a mesma altura e o mesmo layout das referências win32 aprovadas.
- Teste de extração via API da Steam injeta o DNS, como os demais casos, e
  não falha mais sem rede.
- Validações no commit `9ac568d`: Playwright 216/218 antes da atualização (as
  2 falhas eram essas baselines); extremos responsivos 18/18 depois. Vitest
  304/304, TypeScript, lint e build passaram no PR #12.

## [2026-12-08]

### 🐛 Hidratação da home no site publicado

- A hospedagem passou a injetar um comentário no `<head>`, e a home registrava o
  erro #418 do React, refazendo a página no navegador. O JSON-LD saiu do
  `<head>` para o corpo da home. Teste: `tests/visual/head-injection.spec.ts`.

### ✨ Redesign Feira nas telas públicas

- Tokens, fontes, marca e componentes novos; início, ofertas, cupons,
  categorias, carrinho, conta, entrar, cadastro e como funciona refeitos.
  O admin mantém o tema anterior e o alternador de tema escuro público saiu.
- Carrinho e resgate com créditos guardados no navegador, por conta. Visitantes
  precisam de uma conta para resgatar. Não há regra de crédito no servidor.
- Pendências: logos oficiais das lojas, compra de créditos e backend de créditos.

### Affiliate Link Engine

- O editor oferece detecção de marketplace, geração de link, inserção manual e cadastro sem monetização. O salvamento recupera gerações compatíveis e invalida a associação quando a origem muda.
- A Shopee usa o protocolo oficial da Affiliate Open API. O Mercado Livre mantém os identificadores editáveis e gera URLs em modo de teste enquanto a automação comercial aguarda homologação. Após ativar a integração, a operação pode valer só para novas ofertas ou preparar a atualização de todas ou de uma seleção de ofertas existentes.
- Configurações, criptografia, limitação de chamadas e diagnóstico usam separação de papéis. A migration aditiva está versionada em `db/admin-affiliates.sql`.

### 🔧 Correção do runtime administrativo

- Dependência `@tanstack/router-core` declarada diretamente para tornar
  explícito o runtime usado pelo empacotamento SSR no Netlify.
- Deploy de produção `6b18253f19f3ecfbe3e7db0f` validado com login owner e
  abertura do workspace administrativo. A jornada de publicação de ofertas
  segue sem homologação remota.
- Validações: build, TypeScript e lint passaram; 203/208 testes visuais
  passaram, com uma falha transitória do painel aprovada em repetição isolada
  e quatro diferenças de homepage/snapshot mantidas sem atualizar baselines.

### ✨ Navegação e tema — lote preservado

- Navegação global, busca integrada ao catálogo, gaveta de itens salvos,
  alternador de tema e ajustes dos shells de conta/Auth preservados das
  sessões de implementação, junto à especificação e testes visuais focados.
- Fonte de dados, regras comerciais e homologações remotas mantêm os limites
  documentados; o estado de implementação não é promovido a concluído apenas
  pelo envio ao GitHub. Gates e resultado constam no PR correspondente.

### 📝 Republicação das evidências de QA

- Exemplo de ambiente QA documenta `ADMIN_SECRETS_ENCRYPTION_KEY` vazia,
  sem chave preenchida e sem alterar o ambiente remoto.

- Registros de magic links, troca PKCE, limites de envio e configuração
  Netlify atualizados pelas sessões de homologação e preservados para revisão.
- Nenhum código, segredo, dado comercial ou configuração remota alterado
  nesta republicação. Login real e gate administrativo continuam pendentes;
  publicar esses registros não comprova a conclusão das jornadas.

### 🔧 Versionamento

- Autorização condicional da Giulia para agentes incorporarem melhorias ou
  correções de `aprovar` em `main` por PR, preservando histórico e exigindo
  gates aprovados; checagem de ancestralidade adicionada ao workflow.
- `aprovar` deve conter a `main` atual e ser sincronizada após cada merge;
  igualdade é permitida até a próxima evolução.

- Repositório público preservado no plano gratuito por decisão da Giulia,
  mantendo os bloqueios remotos sem contratar GitHub Pro.
- Política exclusiva de branches `main` e `aprovar`; proibidas branches de
  agentes, tarefas, sessões ou novos worktrees com branches adicionais.
- Regras remotas configuradas para impedir criação/atualização de branches
  extras, exigir PR na `main` e preservar histórico das branches permitidas.
- Hooks locais de commit/push, padrões de proteção de segredos, modelo de PR
  e verificação contínua na `aprovar` preparados.
- Acesso de escrita do Lovable ao `tolisoapp` retirado e verificado no GitHub.
  A instalação foi salva com 52 outros repositórios selecionados, conforme
  orientação da Giulia de encerrar a seleção. Novos repositórios não ganham
  acesso automático; este projeto permanece fora da seleção.
- Lote publicado em `aprovar`; `main` remota preservada para aprovação humana.
  Branches antigas preservadas e bloqueadas para novas atualizações.

### ✨ Lote anterior preservado para revisão

- Atualizações locais de administração, autorização, RPCs autenticadas,
  proteção contra duplicidade e runner de homologação isolada.
- Refinamentos existentes de conta, favoritos, catálogo, interface e testes.
- Documentação canônica e evidências das sessões anteriores preservadas.

### ⚠️ Limites do lote

- A suíte visual global não foi reexecutada nesta tarefa de versionamento:
  outro runner está usando o checkout. Dois snapshots já estavam modificados
  antes desta tarefa e continuam sem aprovação de baseline.
- Cadastro remoto, fluxos autenticados e publicação de produção não estão
  homologados por este registro. Não houve deploy, migration nem escrita
  comercial nesta tarefa. Status detalhado em `_bmad-output/current-state.md`.
