# Continuação do cadastro manual — 08/12/2026

## Revalidação posterior do checkout

- O `vite.config.ts` agora ignora `.local-admin-data/**` e `graphify-out/**`. O log Vite registrou recarga após alteração de `graphify-out/graph.html`; o primeiro diretório também contém o estado gravado pelo sandbox local.
- Em servidor e arquivo de estado isolados, `getAdminContext`, `getAdminWorkspace`, criação e salvamento responderam HTTP 200, e o rascunho foi persistido sem produto público. A recarga do navegador falhou com `ERR_INSUFFICIENT_RESOURCES`; o diagnóstico não mostrou falha de gravação.
- Antes do ajuste do watcher, o recorte visual passou 16/18: mobile 9/9 e desktop 7/9. As duas falhas desktop ocorreram em recargas que ficaram no skeleton. A repetição do caso de persistência passou; não foi repetido após a mudança do watcher.
- TypeScript, lint, build, check de skills (57), Graphify, 29 testes admin focados e PGlite isolado (4/4) passaram. Vitest completo teve 271 aprovados, 4 pulados e um timeout de 30 s na inicialização PGlite.
- A leitura confirma a migration `admin_workspace_authenticated_rpc_20261208` em produção. Nesta continuação apliquei a migration equivalente `admin_workspace_authenticated_rpc_validation_20261208` somente ao QA isolado `qphnnxlrhkjpdvetwtlr`; grants lidos após aplicação respeitam `authenticated`/`service_role` e negam `anon`. O projeto já contém 1 usuário Auth, 0 operadores e 1 produto preexistente; não toquei nesses registros. A chave privada QA continua ausente e o runner recusa contas preexistentes, então nenhum fluxo Auth/persistência remoto foi executado. Gate do método 1 permanece **NÃO PASSOU**.

Pedido: continuar e executar o necessário para tornar o cadastro operacional. Escopo ativo: método 1 de ECO-P1-04. CSV, URL assistida, feed, API e seus conectores continuam pausados conforme o gate canônico.

## Falhas reproduzidas e correções

- Autorização: a aplicação concedia `owner` ao e-mail permitido sem exigir operador ativo, embora o banco negasse a operação. Cinco casos negativos falharam antes da correção. Agora exige e-mail confirmado, registro ativo e papel válido; não inventa `owner` ao faltar registro ou ao revogar acesso. Falha da consulta produz indisponibilidade, distinta de revogação. O papel `editor` conserva suas restrições. A allowlist existente foi mantida.
- Duplicidade: requisições concorrentes com chaves distintas e a mesma URL criavam dois rascunhos; o teste falhou antes da correção. A verificação ocorre na transação de criação, salvamento e publicação. Também cobre rascunhos inicialmente sem URL, cuja duplicação só aparece ao completar o cadastro; esse caso falhou antes do ajuste da edição.
- Identidade: URL exata ou identificador externo da mesma loja. Caminhos de URL sensíveis a maiúsculas continuam distintos; identificador de outra loja não colide. Nomes semelhantes não são mesclados nem bloqueados automaticamente. Editar a própria projeção publicada não conflita consigo mesma. Um conflito conserva o registro anterior e o formulário para correção.

## Ensaio Supabase preparado

Comando: `bun run test:admin:remote`. Configuração separada em `playwright.admin-validation.config.ts`; contrato de ambiente em `scripts/admin-validation-environment.ts`; cenário em `tests/admin-validation/manual-supabase.spec.ts`.

O ensaio lê somente `.env.admin-validation.local`, cujo modelo está em `.env.admin-validation.example`. Não herda a chave privada de produção. Recusa qualquer URL diferente do projeto isolado `qphnnxlrhkjpdvetwtlr`, inclusive produção; JWT legado de outro projeto/papel também é recusado. O servidor usa porta exclusiva e não reaproveita outro processo. Credenciais/sessões não são exportadas para traces, vídeos ou screenshots.

Após fornecer a chave correta, o ensaio valida a autenticação antes de criar fixtures. Recusa projeto com contas preexistentes; cria apenas contas temporárias confirmadas pela API administrativa, sem envio de e-mail. Testa sessões Auth assinadas, cookie HttpOnly, dois cadastros, resposta perdida/idempotência, reabertura em sessão nova, concorrência, conferência, publicação, leitura anônima, editor/revogação/usuário comum/visitante e retirada. Ao concluir, remove somente as contas/operadores da execução e pausa produtos da execução. O teardown volta a procurar os dois e-mails aleatórios da execução para recuperar uma conta se a criação no Auth tiver sido concluída e a resposta se perder. Preserva catálogo anterior e histórico editorial privado; não faz expurgo de auditoria.

As sessões das fixtures são obtidas pela API Auth com senha temporária aleatória e instaladas em cookies HttpOnly de contextos de navegador descartáveis. Isso permite exercitar a validação de sessão do servidor; não comprova entrega de OTP nem o login administrativo por e-mail. A comparação do catálogo anterior confere IDs, nomes, preços e estados. O cenário remoto ainda não executado precisa de revisão dos resultados antes de qualquer declaração de aceite.

Esta branch prepara `db/admin-workspace-authenticated-rpc.sql`: wrappers para sessão autenticada derivam o operador por `auth.uid()` e mantêm os checks de papel das funções existentes. O repositório passou a usar `accountClient()` para carregar/gravar o workspace. O contrato passou 4/4 em PGlite. A migration consta aplicada em produção como `admin_workspace_authenticated_rpc_20261208` (versão `20261208100353`); grants foram verificados em consulta somente leitura. Ela ainda não está no projeto QA isolado. A chave privada continua necessária para mídia, operações administrativas de Auth e runner QA.

Esse cenário está preparado e tem compilação e guardas locais; **não foi homologado remotamente sem a chave privada**. A tentativa `bun run test:admin:remote --list` parou na pré-condição antes de qualquer chamada remota. O arquivo local foi preparado apenas com configuração pública e chave privada vazia. O pedido de configuração foi apresentado à responsável, sem solicitar segredo pelo chat.

## Evidência remota somente de leitura

- Projeto isolado: ativo; zero usuários Auth, zero operadores, um produto anterior, workspace privado existente sem linhas. As migrations administrativas e Storage anteriores já estavam aplicadas; a nova migration autenticada ainda não consta no projeto QA. Consulta à produção confirmou a migration `admin_workspace_authenticated_rpc_20261208` e seus grants. Não alterei dados do catálogo/Auth nem executei migration nesta verificação.
- Produção: um owner ativo com e-mail confirmado correspondente à allowlist, workspace privado existente e zero produtos/cupons. Isso confirma o registro administrativo, **não** uma sessão Auth nem o ciclo de cadastro.
- Netlify: site `toliso-economizai`, equipe autorizada `giuliajcarva`, deploy pronto já existente. Esta consulta não associa o deploy ao código desta branch nem publica alterações.

Rechecagem local final em 08/12: teardown do ensaio coberto; TypeScript global, lint sem avisos, Vitest 43/275, build, Graphify e diff-check passaram. O teste PGlite do contrato administrativo passou 4/4. O visual focado da conta passou 2/2; cadastro manual e extremos tinham passado 18/18 cada. A suíte visual global não foi repetida. A pré-condição do runner continua bloqueada porque faltam as chaves exigidas; `--list` não iniciou servidor nem fez chamada remota. A migration está aplicada em produção, mas não no projeto QA isolado.

## Gate e próxima ação

O gate do método 1 permanece **NÃO PASSOU** enquanto faltarem as sessões e o ciclo real no Supabase isolado. A preparação do runner e os testes locais não o substituem. Após revisar e autorizar a aplicação da migration autenticada no projeto isolado e disponibilizar as chaves QA no arquivo local dedicado, executar o cenário remoto, corrigir falhas observadas e registrar cada critério em `verification.md` e `current-state.md`. A chave de serviço continua necessária para mídia/runner; a ativação/publicação de ofertas reais também depende de fonte e condições verificadas.

Branch de trabalho: `codex/admin-manual-gate-20261208`, criada sobre `main` com as alterações anteriores preservadas. Nenhum commit, push, deploy, migration, promoção de acesso real ou escrita comercial remota nesta passagem. Checks locais e limitações de ambiente são registrados em `verification.md`.
