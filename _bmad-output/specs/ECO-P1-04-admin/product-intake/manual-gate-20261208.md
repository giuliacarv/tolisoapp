# Continuação do cadastro manual — 08/12/2026

## Resultado da suíte visual global

Após as rechecagens parciais registradas abaixo, `bun run test:visual` passou na suíte completa atual, incluindo o fixture de conta com os asserts geométricos. O `.last-run.json` indicava `passed` e nenhuma falha imediatamente após a execução; o artefato temporário não foi mantido. O gate remoto do método 1 segue pendente porque falta `SUPABASE_SECRET_KEY` QA e o runner não reutiliza contas preexistentes.

## Revalidação posterior do checkout

- O `vite.config.ts` agora ignora `.local-admin-data/**` e `graphify-out/**`. O log Vite registrou recarga após alteração de `graphify-out/graph.html`; o primeiro diretório também contém o estado gravado pelo sandbox local.
- Em servidor e arquivo de estado isolados, `getAdminContext`, `getAdminWorkspace`, criação e salvamento responderam HTTP 200, e o rascunho foi persistido sem produto público. A recarga do navegador falhou com `ERR_INSUFFICIENT_RESOURCES`; o diagnóstico não mostrou falha de gravação.
- Depois do ajuste do watcher, o recorte visual combinado passou 16/18: mobile 9/9 e desktop 7/9. As duas falhas desktop ficaram no carregamento/skeleton ao abrir o formulário nos cenários de retry após resposta perdida e retry de rede; ambos passaram em reexecução isolada. Os dois cenários desktop de persistência após recarga também passaram isoladamente. Os quatro casos que falharam no lote têm evidência isolada de aprovação, mas não houve execução combinada 18/18.
- TypeScript, lint, build, check de skills (57), Graphify, 29 testes admin focados e PGlite isolado (4/4) passaram. Vitest completo teve 271 aprovados, 4 pulados e um timeout de 30 s na inicialização PGlite.
- A leitura confirma a migration `admin_workspace_authenticated_rpc_20261208` em produção. Nesta continuação apliquei a migration equivalente `admin_workspace_authenticated_rpc_validation_20261208` somente ao QA isolado `qphnnxlrhkjpdvetwtlr`; grants lidos após aplicação respeitam `authenticated`/`service_role` e negam `anon`. O projeto contém 1 usuário Auth, 1 operador e 1 produto preexistentes; não toquei nesses registros nesta aplicação. Depois, a sessão owner criou e recuperou após recarga um rascunho privado sintético, sem publicar. A chave pública QA está presente, mas `SUPABASE_SECRET_KEY` continua ausente; o runner recusa contas preexistentes, então não executei por ele o ciclo completo. Gate do método 1 permanece **NÃO PASSOU**.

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

Esta branch prepara `db/admin-workspace-authenticated-rpc.sql`: wrappers para sessão autenticada derivam o operador por `auth.uid()` e mantêm os checks de papel das funções existentes. O repositório passou a usar `accountClient()` para carregar/gravar o workspace. O contrato passou 4/4 em PGlite. A migration consta aplicada em produção como `admin_workspace_authenticated_rpc_20261208` (versão `20261208100353`) e no QA isolado como `admin_workspace_authenticated_rpc_validation_20261208` (versão `20261208101534`); grants foram verificados em consulta somente leitura. A chave privada continua necessária para mídia, operações administrativas de Auth e runner QA.

Esse cenário está preparado e tem compilação e guardas locais; **não foi homologado remotamente sem a chave privada**. A tentativa `bun run test:admin:remote --list` parou na pré-condição antes de qualquer chamada remota. O arquivo local foi preparado apenas com configuração pública e chave privada vazia. O pedido de configuração foi apresentado à responsável, sem solicitar segredo pelo chat.

## Evidência remota somente de leitura

- Leitura inicial do projeto isolado, anterior à aplicação da migration de validação: zero usuários Auth, zero operadores, um produto anterior e workspace privado existente sem linhas. Essa contagem foi substituída pela leitura mais recente; nenhuma linha de negócio/Auth foi alterada.
- Produção: um owner ativo com e-mail confirmado correspondente à allowlist, workspace privado existente e zero produtos/cupons. Isso confirma o registro administrativo, **não** uma sessão Auth nem o ciclo de cadastro.
- Netlify: site `pescaoferta-pescaoferta`, equipe autorizada `giuliajcarva`, deploy pronto já existente. Esta consulta não associa o deploy ao código desta branch nem publica alterações.

Rechecagem local: teardown do ensaio coberto; TypeScript global, lint sem avisos, Vitest 43/275, build, Graphify e diff-check passaram. O teste PGlite do contrato administrativo passou 4/4. Cadastro manual e extremos tinham passado 18/18 cada. O fixture da conta passou 2/2 antes da inclusão dos asserts geométricos; a tentativa posterior expirou no boot do servidor e não exercitou os novos asserts. A suíte visual global não foi repetida. A pré-condição do runner continua bloqueada porque faltam as chaves exigidas e o projeto tem contas preexistentes; `--list` não iniciou servidor nem fez chamada remota. As migrations de produção e QA e seus grants já foram confirmados por leitura.

## Gate e próxima ação

O gate do método 1 permanece **NÃO PASSOU** enquanto faltarem as sessões e o ciclo real no Supabase isolado. A preparação do runner e os testes locais não o substituem. A migration já está aplicada no QA; faltam as chaves QA no arquivo local dedicado e uma fixture isolada compatível com a pré-condição que recusa contas preexistentes. Depois de resolver esses bloqueios sem reutilizar nem remover os registros existentes, executar o cenário remoto, corrigir falhas observadas e registrar cada critério em `verification.md` e `current-state.md`. A chave de serviço continua necessária para mídia/runner; a ativação/publicação de ofertas reais também depende de fonte e condições verificadas.

Branch de trabalho atual: `aprovar`, com `main` local fast-forwardada para o mesmo commit `920bb62`; as branches locais listadas são ancestrais da ponta. `origin/main` não foi atualizado. Nesta retomada, nenhuma migration adicional, promoção de acesso real ou escrita comercial remota ocorreu. Checks locais e limitações de ambiente são registrados em `verification.md`.
