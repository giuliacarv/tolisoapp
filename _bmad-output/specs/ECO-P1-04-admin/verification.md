# Login local do painel — 04/12/2026

Defeito reproduzido: sem cookie de persona, `resolveLocalPersonaFromCookie()` retornava `owner`; uma requisição a `/admin/login` respondia `307` para `/admin`, impedindo uma sessão local nova de chegar ao formulário. A ausência de cookie agora resolve para `anonymous`. O sandbox local só concede owner depois da ação explícita na tela. A autenticação Supabase em ambientes configurados não foi alterada.

- Regressão unitária para cookie ausente: primeiro falhou (`owner` recebido, `anonymous` esperado); após o ajuste, Vitest completo passou com 26 arquivos/173 testes.
- Playwright focado `tests/visual/admin-login.spec.ts`: PASS, 10/10 em desktop/mobile, incluindo acesso sem cookie, entrada explícita no sandbox, logout, retorno negado e fluxo de código simulado. Smoke de `tests/visual/admin-operations.spec.ts` para cabeçalhos/rota protegida: PASS, 2/2 em desktop/mobile.
- Requisição local sem cookie após o ajuste: `/admin/login` retornou 200 sem `Location`, com formulário e opção de sandbox presentes. Antes, a mesma requisição retornava 307 para `/admin`.
- TypeScript (`bunx tsc --noEmit`) PASS; lint (`bun run lint`) PASS; build (`bun run build`) PASS com aviso preexistente `INEFFECTIVE_DYNAMIC_IMPORT` em `admin-repository.server.ts`; Graphify atualizado.
- A execução ampliada de três arquivos Playwright teve 6/32 casos passados. O primeiro erro foi um timeout no teste de salvamento manual aguardando o aviso de retry desaparecer (`admin-manual-product.spec.ts:83`); depois o servidor de teste encerrou e os demais casos tiveram `ECONNREFUSED`. A suíte de login isolada passou em seguida; não se declara a suíte visual completa aprovada.
- As variáveis `VITE_SUPABASE_URL` e chave pública Supabase não estão presentes no ambiente Vite deste checkout. Nenhum OTP real foi enviado/verificado. Não houve alteração de conta, dados, migration, commit, push ou deploy. Nenhuma copy foi alterada.

# Cadastro manual e proteção de dados — 04/12/2026

Escopo: [fatia 09](slices/09-cadastro-manual.md), implementada no checkout atual, sem operação remota. Testes de navegador em `http://127.0.0.1:8091`, com `ADMIN_LOCAL_SANDBOX=true`, IA desativada, variáveis públicas Supabase vazias e arquivo de estado temporário fora do repositório. Não foi usado o arquivo de operação do usuário.

- Cadastro manual por Produtos e por Ofertas: nome obrigatório; dados comerciais opcionais; preço com vírgula; persistência antes de navegar; repetição de uma tentativa incerta usa a mesma chave/ID. Salvar continua separado de publicar.
- Editor: formulário e versão de origem preservados em refetch/concorrência; cancelamento de navegação; descarte explícito para carregar a versão concorrente; falhas de salvamento/revisão/publicação/enriquecimento liberam a interface. Escrita confirmada seguida de leitura indisponível mantém a resposta salva e o editor montado, com aviso e retry. Falha de autorização continua bloqueando acesso.
- `bunx vitest run --maxWorkers=1 --no-file-parallelism`: PASS, 24 arquivos/157 testes. A tentativa inicial concorrente terminou com 156/157 por timeout de 5s no CLI de SQL; repetição serial passou sem alterar o teste.
- TypeScript e lint globais passaram na primeira passagem. Uma passagem posterior encontrou alterações simultâneas fora desta fatia: três erros de tipos em `account-overview-section.tsx`/`account-roadmap-modules.tsx` e 36 erros de formatação em arquivos de conta. Não foram corrigidos por esta tarefa. Nenhum desses resultados autoriza afirmar que toda a árvore em edição está aprovada.
- TypeScript final (`bunx tsc --noEmit`): PASS. Uma comparação redundante no tratamento de erro do admin foi simplificada após o estreitamento do tipo introduzido nesta fatia; os erros simultâneos da área de conta também deixaram de aparecer sem intervenção desta tarefa. ESLint focalizado em todos os arquivos alterados: PASS.
- Lint global final (`bun run lint`): PASS. A falha de formatação intermediária ficou superada pelas alterações simultâneas, sem formatação da área de conta por esta tarefa.
- Build client/SSR/Netlify passou; avisos `INEFFECTIVE_DYNAMIC_IMPORT` e `PLUGIN_TIMINGS` permanecem. Não houve publicação.
- `bun run check:agent-skills`: PASS, espelho consistente. Nenhuma skill modificada.
- Playwright final: PASS, 10/10 em desktop/mobile (`admin-manual-product.spec.ts` e jornada completa de `admin-operations.spec.ts`), com arquivos de aplicação estabilizados. Inclui POST abortado, salvamento confirmado seguido de GET abortado, recuperação da leitura e preservação dos campos, além de criação por ambas as entradas, conflito, descarte e publicação anterior.
- Revisão visual independente: [relatório](visualizations/manual-critique.md). Campo de URL comprimido no mobile corrigido; selo sem preço de referência retirado apenas da prévia administrativa, com prop opcional preservando os consumidores públicos. Relatório passou pelo verificador `receipts.mjs`.
- Graphify atualizado localmente. A instalação avisa que a extração SQL não dispõe de `tree_sitter_sql`; nenhuma mudança SQL faz parte desta fatia.
- A suíte visual completa não foi executada. O recorte cobre cadastro, persistência, falhas de POST e GET, recuperação, concorrência, descarte, navegação e o fluxo anterior captura → revisão → publicação, em desktop/mobile. As tentativas intermediárias incluem falha de seletor ambíguo (corrigido), interferência de HMR e um caso de snapshot anterior após salvar (corrigido e retestado). Nenhum snapshot foi atualizado.

Limites: sem Supabase remoto, autorização real de operador, fonte comercial ou homologação no host público. Sem migration, dados reais, commit, push ou deploy. A implementação local não encerra ECO-P1-04 nem comprova a infraestrutura remota.

# Evidências do planejamento — 03/12/2026

Escopo desta verificação: documentos e protótipo HTML local. Não comprova painel administrativo implementado, autorização real ou escrita em Supabase.

- Nove arquivos Markdown da spec com links locais válidos; posição de ECO-P1-04 antes de P2 conferida no backlog canônico.
- IDs e destinos de navegação HTML sem duplicidade/alvos ausentes.
- JavaScript do protótipo compilado com `new Function` sem erro de sintaxe.
- Playwright/Chromium local: navegação, filtro sem resultado, atualização da prévia ao editar nome e mensagem de salvamento demonstrativo passaram; sem erros de página observados.
- Em 390px, largura do documento não excedeu a viewport na visão geral. Isso não equivale a revisão responsiva integral de todas as telas.
- Capturas: [desktop 1440px](visualizations/painel-desktop.png), [mobile 390px](visualizations/painel-mobile.png).
- `bun run check:agent-skills` passou: espelho de 57 skills consistente por SHA-256. Nenhuma skill foi modificada.
- TypeScript, lint, Vitest, build e regressão visual do aplicativo não foram executados: não houve alteração de código de aplicação. Os testes do protótipo acima não os substituem.
- Sem migração, dados reais, alteração de conta/acesso, commit, push ou deploy. Sem atualização do grafo por não haver alteração de código-fonte.

Revisão visual independente: primeira passagem identificou navegação mobile cortada, seta quebrada em botão e notas discretas. Corrigidos navegação em grade 2×2, botões sem quebra e notas maiores. Capturas regeneradas; largura da visão geral conferida sem overflow em 280, 390, 768, 1440 e 1920px. Segunda inspeção independente aprovou o artefato de planejamento: sem cortes/sobreposição visíveis, hierarquia legível e dados fictícios identificados. Essa inspeção não comprova acessibilidade integral nem comportamento do app futuro.

## Revisão da fatia 08 — `/admin/ia` — 04/12/2026

- Defeito: a interface permitia acionar o teste de conexão para editor, embora o servidor já exigisse owner. O botão agora também usa `operator.canManageSettings`.
- Defeito de segurança: o corpo de erro HTTP do provedor era inserido no retorno ao navegador, tanto no teste de conexão quanto no enriquecimento que o editor mostra. Ambos os caminhos agora mostram somente provedor/modelo, status HTTP e orientação fixa; o conteúdo remoto não é refletido.
- Fraqueza de segurança adicional: registros persistidos de falhas antigas ainda podiam conter mensagens brutas. O snapshot agora sanitiza histórico persistido e de runtime antes de enviá-lo à interface.
- Defeito de estado: variáveis detectadas com `AI_PROVIDER` inválido ou sem adaptador ativo eram descritas como se nenhuma configuração existisse. A tela agora distingue “Nenhum provedor ativo” e orienta revisar a seleção/variáveis.
- Defeito de diagnóstico: falha de enriquecimento do app aparecia como falha de teste manual. O rótulo agora reflete a origem do registro.
- Defeito de feedback: erro ao atualizar o snapshot depois de um teste/salvamento confirmado era tratado como se a operação tivesse falhado. A rota agora preserva o resultado confirmado; o layout mantém o snapshot anterior e mostra a ação de recarregar.
- Defeito de referência: cartão de endpoint compatível apontava “Documentação do provedor” para a lista comunitária. O link agora leva à referência oficial OpenAI Chat API; a lista comunitária permanece como descoberta, separada dos links operacionais.
- Governança: rota `/admin/ia` não tinha entrada no mapa nem par `COPY.md`/`PROMPT.md`. Criado o par 36 como inventário da implementação atual, marcado explicitamente como não aprovado; texto visível preservado.
- Validação atual: `bunx tsc --noEmit` PASS; `bun run lint` PASS; Vitest PASS (26 arquivos, 173 testes); build PASS com avisos `INEFFECTIVE_DYNAMIC_IMPORT` e `PLUGIN_TIMINGS`; ESLint/Prettier focados PASS. O teste Playwright do fluxo de API key, ativação e recarga após falha simulada do snapshot passou isoladamente em desktop e mobile (2/2).
- A execução integral `bun run test:visual` iniciou 152 casos e foi interrompida após o caso 92, depois de timeouts consecutivos de 1,5 minuto em fluxos administrativos móveis. Outros casos também expiraram em `/entrar`, cadastro, busca e configurações. O teste LLM desktop também teve timeout nessa execução ampla, mas a repetição isolada passou desktop/mobile (2/2); não se declara aprovação da suíte completa.
- Nenhum provedor real, cobrança ou cota foi acionado; respostas externas e falhas foram simuladas. Não verifiquei leitor de tela real nem contraste por medição. O inventário editorial da superfície permanece pendente de aprovação. Sem deploy, migration, commit ou push.

## Correções de integridade, segurança e isolamento — 05/12/2026

- Persistência administrativa: com Supabase configurado, o servidor usa `admin_load_workspace` e `admin_commit_workspace` com chave privada apenas no backend; o RPC controla papel, revisão otimista e projeção transacional para `public.products`/`public.coupons`. O JSON local fica restrito ao sandbox local. `db/admin-workspace.sql` aborta antes de migrar se encontrar linhas em tabelas do protótipo normalizado antigo e revoga suas interfaces diretas. A migration e `db/admin-storage.sql` foram revisadas/testadas localmente, mas não aplicadas no Supabase.
- Revisão/publicação: o servidor valida a checklist, versão do rascunho, referência de permissão e correspondência de domínio da loja; SQL repete os controles de publicação e monotonicidade da versão pública. Cupons recebem snapshot de validação vinculado às condições comerciais e à referência; mudança comercial invalida a validação anterior. Publicação exige snapshot atual.
- Identidade e dados: capturas sugerem duplicidades, mas só vinculam a produto canônico quando o operador seleciona o ID; sem vínculo explícito, a publicação cria produto canônico próprio. Arquivo JSON ausente pode iniciar vazio; JSON corrompido, estrutura inválida e falha de leitura retornam erro e bloqueiam escrita, preservando o arquivo. Rejeitar sugestão de IA limpa o valor do campo e sua procedência.
- Captura e extração: captura reserva o `requestId` antes do processamento e impede repetição concorrente com payload diferente. Extração desconhecida/desautorizada fica bloqueada por padrão; a conexão HTTPS usa os IPs públicos previamente validados e revalida cada redirecionamento. Limites de corpo e tempo permanecem ativos.
- IA: enriquecimento continua desligado por padrão e todo provedor requer opt-in explícito. Endpoint customizado é tratado como custo dependente/potencialmente pago. A resposta é limitada a 256 KiB, redirects do provedor são recusados para impedir encaminhar credenciais, e os testes não chamam provedores externos. Os limites do painel são estimativas; não constituem teto de cobrança do provedor.
- Regressões: adicionada cobertura para bloquear domínio desconhecido sem requisição. Em PGlite, a suíte cobre migração idempotente, pré-condição que preserva dados legados, revisão/publicação de cupom e controle de versão. Captura concorrente, arquivo corrompido, rejeição de IA e permissões também têm testes.
- Isolamento visual: Playwright agora usa arquivo de estado exclusivo em diretório temporário e não reutiliza servidor local já aberto; ao indicar `PW_BASE_URL` ou `PW_LIVE_BACKEND=1`, ignora os arquivos de teste administrativo que escrevem estado. Os testes de configurações e chave LLM passaram 2/2 no desktop e 2/2 no mobile. Não houve chamada a API de IA.
- Validação integrada em 05/12: `bunx tsc --noEmit` PASS; `bun run lint` PASS; Vitest serial PASS (30 arquivos, 192 testes); `bun run build` PASS (client e SSR Netlify), com aviso `INEFFECTIVE_DYNAMIC_IMPORT` em `admin-repository.server.ts`; `bun run check:agent-skills` PASS (57); `git diff --check` PASS; Graphify atualizado. A suíte visual completa terminou com 146/154 casos aprovados. Os 32 casos administrativos passaram (16 desktop, 16 mobile), incluindo captura, cadastro, revisão, publicação, distribuição, permissões, configurações e fluxo de chave de IA; os extremos responsivos de 280 px e 1920 px também passaram. As 8 falhas restantes pertencem a conta/cadastro: dois testes de login esperavam botão habilitado sem configuração Supabase, e seis testes de cadastro não localizaram o rótulo esperado `Criar conta` (a interface apresenta `Criar minha conta`). Não foram alterados fluxos de conta compartilhados com outra execução. A suíte visual global permanece NÃO APROVADA.
- Rechecagem desta retomada: `bun run test:visual tests/visual/admin-operations.spec.ts --project=desktop --project=mobile` passou 14/14. Os casos cobrem cabeçalhos privados, jornada operacional, permissão local, rotas secundárias, captura, persistência de configurações, gestão da chave LLM e recarga após falha de snapshot. A falha observada em 04/12 no teste LLM dentro da suíte ampla não se reproduziu com o estado de teste isolado.
- Efeito colateral local: antes de descobrirmos o isolamento insuficiente, a primeira rodada visual executou mutações administrativas no sandbox `.local-admin-data/operations.json`, fora do Supabase. O arquivo não foi lido nem limpo porque pode conter dados de trabalho e não é possível distinguir com segurança registros prévios de fixtures dos testes. As repetições posteriores usaram caminho temporário isolado.
- Limites: sem autorização comercial das fontes; sem autenticação/role Supabase real, migrations ou Storage remoto; sem prova de catálogo público vivo; sem teste de imagem com direitos confirmados; sem teste de custo real ou medição de produtividade com Graziela; sem auditoria integral de acessibilidade/leitor de tela. O workspace remoto único é JSONB com limite de 15 MB e retries de concorrência; suficiente para validar a operação pequena, mas deve ser normalizado se a carga crescer. Sem novas dependências.
- Estado: P0 local funcional, porém ECO-P1-04 permanece PARCIAL e BLOQUEADO PARA HOMOLOGAÇÃO/PRODUÇÃO até provisionamento e validação autorizados. Nenhuma migration, mudança de acesso, escrita remota, commit, push ou deploy foi iniciado por esta correção.

## Reavaliação dos achados P1 da revisão histórica — 06/12/2026

- O relatório de 03/12 continua preservado como histórico. No checkout atual, o repositório administrativo chama `admin_load_workspace` e `admin_commit_workspace` quando há configuração Supabase; sem configuração, o acesso local exige desenvolvimento, `ADMIN_LOCAL_SANDBOX=true` e origem localhost.
- A validação de publicação exige checks comerciais e uma conferência ainda válida para o payload atual. O SQL verifica o payload conferido; alterações divergentes são rejeitadas. O teste PGlite aplica `db/admin-workspace.sql` duas vezes e cobre RLS/leitura anônima, papéis, conflito de revisão, aprovação e rejeição de payload alterado.
- Validação focada em 06/12: `bunx vitest run tests/unit/admin-workspace-database.test.ts tests/unit/admin-login-auth.test.ts tests/unit/admin-domain-and-operations.test.ts tests/unit/admin-extraction-security.test.ts` PASS, 4 arquivos/49 testes.
- Isso comprova o caminho local com PostgreSQL descartável, não a conta Supabase real. `db/admin-workspace.sql` e `db/admin-storage.sql` não foram aplicados; operador, leitura pública do host e persistência entre instâncias Netlify continuam pendentes de autorização e homologação.
- Nenhuma migration, alteração de acesso/dados remotos, commit, push ou deploy foi feita.

## Correção de chunk do repositório admin — 06/12/2026

- `src/services/admin-store.server.ts` trocou os imports dinâmicos por import estático de `admin-repository.server.ts`. As rotas/storage já importavam esse módulo estaticamente, então o `import()` não produzia chunk separado e gerava `INEFFECTIVE_DYNAMIC_IMPORT`.
- Validação em 06/12: TypeScript, lint, Vitest (33 arquivos/207 testes), build, Graphify e suíte visual (154/154) passaram. O build não emitiu `INEFFECTIVE_DYNAMIC_IMPORT`.
- Isso valida apenas o checkout local. Nenhuma migration, alteração de dados ou acesso Supabase, commit, push ou deploy foi realizada.

## Teste de provedor LLM antes da ativação — 07/12/2026

- `/admin/ia` permite ao owner testar credencial configurada enquanto o enriquecimento global está desativado. O botão só aparece para operador autorizado e provedor configurado; a ação reserva orçamento e não altera a configuração de ativação.
- O teste unitário reproduziu a rejeição anterior (`validation`) e passou após a correção. `bunx tsc --noEmit`, `bun run lint`, Vitest (33 arquivos/209 testes), build, Graphify e suíte visual (154/154) passaram. A suíte incluiu `/admin/ia` em desktop e mobile. Um build também reportou `PLUGIN_TIMINGS`.
- Revisão do consumo: o painel persiste chamadas e reserva configurável (padrão US$ 0,02 por chamada não local); tokens retornados e estimativas por token não entram no total. “Est.” é reserva local, não fatura, e endpoints customizados não têm tarifa confirmada.
- Nenhuma chamada a provedor real, migration, alteração de dados/acesso Supabase, commit, push ou deploy foi realizada.
