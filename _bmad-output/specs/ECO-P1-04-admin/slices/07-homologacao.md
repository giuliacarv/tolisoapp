# 07 — Homologação e entrega

## Rechecagem de ambiente — 08/12/2026

- .env.local aponta para o projeto principal rgheplnxfngudbezgykg; .env.admin-validation.local aponta para o projeto isolado qphnnxlrhkjpdvetwtlr. O servidor aberto inicialmente em 8099 carregou .env.local e originou quatro requisições Auth POST /otp HTTP 200 no projeto principal. As mensagens não foram abertas, não há confirmação independente de entrega, o servidor foi encerrado e não houve escrita comercial.
- A sessão local isolada em 8118 recebeu a URL e a chave pública de QA, sem chave privada/service role. A sessão owner existente abriu /admin e recuperou após recarga o rascunho sintético privado drf_b275dce1-f69. A revisão listou dez bloqueios e deixou confirmação/publicação desativadas; a janela foi fechada sem alterações.
- A emissão de um novo OTP não foi homologada nesta rodada. O segredo de QA continua ausente e o runner automatizado segue bloqueado. Não usar o segredo do projeto principal. O gate de publicação exige uma oferta real e evidência comercial autorizada; não criar dados fictícios para contornar as pendências.

## Tentativa do magic link QA — 08/12/2026

- A responsável aceita o link enviado por e-mail se ele concluir o login. O Auth do projeto isolado registrou `login` às 13:15:32 UTC com user-agent Chrome/iPhone após o envio às 13:14:29 UTC; isso não confirma que o callback `127.0.0.1:8118` tenha aberto a aplicação. A abertura posterior da mensagem encontrou link de uso único expirado.
- A janela de envio foi atingida e novas solicitações retornaram 429. A próxima prova deve usar uma única solicitação e abrir imediatamente o link mais recente no mesmo Edge usado para solicitar, preservando o verificador PKCE. O template padrão envia magic link; editar modelo requer SMTP customizado, que não foi configurado.
- A responsável informou ter criado `SUPABASE_SECRET_KEY` no Netlify. Captura posterior mostra a variável no site `pescaoferta-pescaoferta` com cadeado, todos os escopos e valor comum a todos os contextos; a API Netlify também a lista, mas informa `is_secret=false`, divergência não resolvida. Nenhum valor foi inspecionado e o projeto Supabase de origem não foi confirmado. Mudanças precisam de novo deploy; sem deploy nesta etapa. O segredo QA exclusivo continua ausente em `.env.admin-validation.local`, mantendo o runner remoto bloqueado.
- Estado: sessão owner preexistente e retomada do rascunho sintético seguem comprovadas; login por novo link, retorno do callback e execução remota do runner não comprovados. Sem mudança de dados/migration/deploy.

Status: parcial. Suíte local e fronteiras de banco/RPC no projeto isolado foram verificadas, incluindo schema, RLS, buckets e salvar/reler/conflito transacional com claims SQL simuladas. Sessão Auth autenticada, autorização owner e persistência/reabertura de rascunho manual foram comprovadas no projeto isolado. Revisão comercial, publicação, edição mantendo a versão pública, pausa e leitura pública após a publicação ainda não foram demonstradas pelo app em sessão isolada. Contratos globais e gates: [plano](../README.md).

Contrato: a responsável consegue operar a jornada completa e os consumidores recebem somente conteúdo elegível, com evidência de cada fronteira.

Fronteira: UI→servidor→RPC/RLS→catálogo público. Ambientes: isolado para fixtures identificadas; remoto somente com autorização de dados e infraestrutura corretas. Sem copiar credenciais pessoais de outro checkout.

Entrega revisável: guia operacional, matriz de testes e capturas arquivadas nesta spec; roteiro cadastrar→salvar→reabrir→conferir→prévia→publicar→editar rascunho mantendo publicado→republicar→pausar→arquivar. Incluir erro de rede, sessão expirada, conflito entre abas e recuperação. Fixar política de retenção para eventos/evidências e acesso a essas provas antes de ativação remota; não inventar prazo jurídico. Revisar backup e ensaiar restauração em ambiente descartável; rollback do aplicativo não pode remover tabelas ou evidências produzidas pelo painel.

Verificação: todos os gates do README, REST/RPC com identidades distintas e relógio controlado; dados privados ausentes da vitrine/HTML/cache; contraste/teclado/labels, mobile e navegadores suportados; ausência de logs sensíveis. Testar limite entre verificação válida e vencida, source revogada, cache antigo e pausa concorrente. Catalog:check vivo apenas com configuração e oferta real autorizadas. Estado vazio real é aceite válido de infraestrutura, não prova da jornada comercial.

Capturar fluxo completo em 1440 e 390px, checar extremos 280 e 1920; compare-screenshots com Solaris/baselines e screenshot-critique como último gate visual. Registrar checks executados, falhas e pendências no backlog/estado atual. Não atualizar snapshot para esconder erro.

Delegado: organização do guia e probes. Mantêm-se verdes todas as jornadas existentes. Feedback que muda a fatia: falha reproduzível muda slice proprietário antes de ampliar implementação. Ativação depende de owner identificado, fonte/imagens autorizadas, grants/migrations aprovados e uso da equipe Netlify autorizada `giuliajcarva`; o site `pescaoferta-pescaoferta` tem deploy `ready`, mas branch/commit de origem ainda não foram comprovados. Este planejamento não autoriza publicação nem mudanças remotas.

## Evidência da retomada — 07/12/2026

- `bun run test:visual` passou 202/202 em desktop, mobile, 280 px e 1920 px após correções pontuais dos testes; TypeScript, ESLint, Vitest (41 arquivos/250 testes) e build Netlify também passaram.
- A consulta remota final foi somente leitura: workspace na revisão 3, sem rascunhos, ofertas publicadas, produtos, cupons ou registros visuais de teste. Não houve migration, publicação ou deploy.
- Permanecem pendentes a jornada de publicação/pausa em branch isolado e a confirmação do vínculo entre deploy Netlify e commit/branch. O branch Supabase não foi criado por exigir confirmação explícita do custo horário.

## Homologação administrativa isolada — 07/12/2026

- A criação de branch foi recusada no plano Free; nenhum custo ou upgrade foi autorizado. Foi usado o projeto de validação já existente `toliso-favorites-validation` (`qphnnxlrhkjpdvetwtlr`), sem cópia de dados de produção.
- Aplicadas e listadas no histórico: `admin_workspace_validation_20261207`, `admin_storage_validation_20261207` e `admin_workspace_reference_read_validation_20261207`. O schema administrativo foi criado; os buckets editorial (privado) e publicado (público) limitam imagens a 5 MiB e JPEG/PNG/WebP.
- `anon` e `authenticated` não executam `admin_load_workspace`/`admin_commit_workspace` nem têm acesso direto ao workspace privado. Chave pública recebeu 401 no RPC administrativo; PostgREST recusou o schema `admin_private` com 406/PGRST106. A leitura anônima da REST pública retornou 1 produto elegível de teste.
- RPC validado transacionalmente: carregar revisão 0, salvar/reler revisão 1 e recusar revisão velha com `WORKSPACE_CONFLICT`. Fixtures Auth/operador/workspace foram removidas na mesma operação; contagens finais confirmam zero dessas linhas, 1 produto e 0 cupons.
- Produção ficou somente leitura nesta etapa. Nenhuma migration em produção, publicação, deploy, commit ou push. A publicação/edição/pausa via interface não foi demonstrada.
- Para concluir a jornada pelo app é necessário um host de homologação isolado configurado com a chave secreta específica do projeto de teste. A `SUPABASE_SECRET_KEY` de produção já cadastrada na Netlify não autentica outro projeto. O conector Supabase não disponibiliza segredos; não tentei substituir nem expor a chave de produção. O plano Free não permite criar branch; não foi feito upgrade.
- Advisories restantes registrados em [estado atual](../../../current-state.md): init plan opcional para `auth.uid()`, avisos de funções SECURITY DEFINER do histórico (com checagem de titularidade) e proteção contra senhas vazadas desabilitada em produção; o bloqueio RLS sem policy no workspace privado é intencional.

## Sessão e cadastro manual autenticados — 08/12/2026

- No projeto isolado `toliso-favorites-validation` (`qphnnxlrhkjpdvetwtlr`), a sessão owner abriu `/admin` no host local. O endereço de retorno do magic link usado nesta sessão foi corrigido manualmente para o callback local permitido; portanto, a sessão real foi demonstrada, mas a emissão de um novo link já respeitando a configuração local ainda não foi comprovada. A nova solicitação ficou limitada por rate limit.
- O atalho do cabeçalho, a ação rápida da visão geral e `Cadastro manual` na Central de Captura abriram o mesmo formulário, sem erro de validação prematuro. A página de captura salvou um rascunho exclusivamente sintético (`QA HOMOLOGAÇÃO NÃO COMERCIAL`), navegou ao editor e o conteúdo foi recuperado após recarregar. O registro permaneceu privado, sem preço, loja, validade ou URL comercial e sem publicação.
- O editor indicou as pendências necessárias para revisão/publicação; a prévia privada informou que visitantes não veem o rascunho. A homologação não cobre revisão e publicação pelo app nesta rodada.
- Validações locais: TypeScript, ESLint, Vitest (43 arquivos/275 testes), build Netlify, Graphify e Playwright visual completo (208/208; desktop, mobile, 280 px e 1920 px) passaram. Os snapshots não foram atualizados.
- `bun run test:admin:remote` terminou antes de iniciar servidor ou chamar a rede: faltam `VITE_SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_SECRET_KEY` do projeto isolado no arquivo local dedicado `.env.admin-validation.local`. O ensaio foi ajustado para usar e-mails aleatórios `.invalid` e limpar apenas usuários que ele mesmo cria; nenhuma chave foi copiada da Netlify.
- Produção permaneceu intocada: sem migrations, publicação, alterações de dados, deploy, commit ou push.
