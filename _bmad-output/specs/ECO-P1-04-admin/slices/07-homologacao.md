# 07 — Homologação e entrega

Status: parcial. Suíte local e fronteiras de banco/RPC no projeto isolado foram verificadas, incluindo schema, RLS, buckets e salvar/reler/conflito transacional com claims SQL simuladas. Uma sessão Auth assinada válida e os fluxos autenticados de rascunho/autorização não estão homologados nesta evidência. Publicar, atualizar e pausar pelo app em ambiente isolado também permanecem pendentes. Contratos globais e gates: [plano](../README.md).

Contrato: a responsável consegue operar a jornada completa e os consumidores recebem somente conteúdo elegível, com evidência de cada fronteira.

Fronteira: UI→servidor→RPC/RLS→catálogo público. Ambientes: isolado para fixtures identificadas; remoto somente com autorização de dados e infraestrutura corretas. Sem copiar credenciais pessoais de outro checkout.

Entrega revisável: guia operacional, matriz de testes e capturas arquivadas nesta spec; roteiro cadastrar→salvar→reabrir→conferir→prévia→publicar→editar rascunho mantendo publicado→republicar→pausar→arquivar. Incluir erro de rede, sessão expirada, conflito entre abas e recuperação. Fixar política de retenção para eventos/evidências e acesso a essas provas antes de ativação remota; não inventar prazo jurídico. Revisar backup e ensaiar restauração em ambiente descartável; rollback do aplicativo não pode remover tabelas ou evidências produzidas pelo painel.

Verificação: todos os gates do README, REST/RPC com identidades distintas e relógio controlado; dados privados ausentes da vitrine/HTML/cache; contraste/teclado/labels, mobile e navegadores suportados; ausência de logs sensíveis. Testar limite entre verificação válida e vencida, source revogada, cache antigo e pausa concorrente. Catalog:check vivo apenas com configuração e oferta real autorizadas. Estado vazio real é aceite válido de infraestrutura, não prova da jornada comercial.

Capturar fluxo completo em 1440 e 390px, checar extremos 280 e 1920; compare-screenshots com Solaris/baselines e screenshot-critique como último gate visual. Registrar checks executados, falhas e pendências no backlog/estado atual. Não atualizar snapshot para esconder erro.

Delegado: organização do guia e probes. Mantêm-se verdes todas as jornadas existentes. Feedback que muda a fatia: falha reproduzível muda slice proprietário antes de ampliar implementação. Ativação depende de owner identificado, fonte/imagens autorizadas, grants/migrations aprovados e uso da equipe Netlify autorizada `giuliajcarva`; o site `toliso-economizai` tem deploy `ready`, mas branch/commit de origem ainda não foram comprovados. Este planejamento não autoriza publicação nem mudanças remotas.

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
