# Usuário final — implementação do MVP

Atualizado em 02/12/2026. Escopo escolhido: **perfil + favoritos + histórico sincronizado**. Infraestrutura: Supabase direto + Netlify, com as contas do app `app1@grupometha.com.br`. Lovable é proibido em toda a solução.

## O que foi implementado

- Build com plugins oficiais, adaptador Netlify e lockfile sem dependências Lovable.
- Remoção do envio de erros ao editor antigo e das URLs Lovable fixadas nas rotas.
- Origem pública centralizada em `src/config/site.ts`.
- Cadastro, login, logout, retorno de confirmação, recuperação e redefinição por funções de servidor. Sessão em cookies HttpOnly, identidade verificada com Supabase Auth.
- Validação no servidor, retorno apenas para destinos internos e respostas genéricas para recuperação.
- `/minha-conta` protegida com perfil, favoritos e até 12 itens vistos. Layout Solaris.
- Favoritos sincronizados quando autenticado, com visitante local. Importação explícita, deduplicada e limitada a produtos públicos do banco. Erros ao carregar não deixam as ações falharem em silêncio; limpar favoritos indica carregamento e impede cliques repetidos.
- Histórico em página/modal, com horário do servidor, deduplicação, ordenação e limpeza. A limpeza sincronizada agora indica carregamento, bloqueia cliques repetidos e confirma o resultado.
- No painel, visitantes autenticados podem importar explicitamente até 12 itens vistos neste navegador. A operação preserva a ordem e a cópia local; somente produtos atualmente visíveis no catálogo público são aceitos.
- Cache privado separado por usuário, removido na saída/troca de conta. Não usa Realtime ou fila offline.
- Referências a produtos indisponíveis continuam removíveis no painel, sem revelar conteúdo que o catálogo público não permite ler.
- Revisão dos avisos de conta, FAQ, privacidade e cookies para refletir a integração.

## Backend independente verificado

Organização **App ToLiso**, projeto **app1 Projects**, ID `rgheplnxfngudbezgykg`, região `us-east-2`. Era um projeto ativo sem tabelas públicas; foi utilizado sem criar outro projeto.

Foram aplicados o catálogo, as tabelas privadas, as funções de histórico e as referências (duas lojas/seis categorias). Não foram importados dados do Cloud antigo. O catálogo segue sem ofertas/cupons reais.

As sete tabelas têm RLS. Em 02/12, a migration `harden_recent_history_writes` removeu INSERT/UPDATE direto em `user_recent_views`; as funções `record_recent_view` e `import_recent_views` usam `SECURITY DEFINER`, `search_path` vazio e replicam os critérios de visibilidade pública do catálogo antes de gravar. A leitura e a exclusão continuam limitadas ao dono. O Supabase sinaliza EXECUTE de funções SECURITY DEFINER autenticadas como aviso; essas são as duas RPCs usadas pelo app e têm validação explícita de identidade, escopo e visibilidade. A migration `restrict_account_table_privileges` também removeu grants excedentes, retirou exclusão direta de perfis e manteve apenas as operações necessárias.

`db/verify-user-isolation.sql` passou no banco remoto após o hardening. Ele testa dois usuários, isolamento, limite de 12, importação e ordem dos itens importados, revisita sem duplicação, bloqueio de INSERT/UPDATE diretos, grants anônimos e ausência de privilégios amplos. Todos os usuários/produtos de teste foram revertidos na transação.

A checagem REST do catálogo passou. A configuração pública foi salva em `.env.local`, fora do Git, sem service role.

## Auth e envio

No painel do Supabase foi confirmado:

- cadastro permitido;
- e-mail/senha habilitado;
- confirmação de e-mail exigida;
- allowlist local do callback nas portas 8080/8081 configurada;
- Site URL local corrigido para `http://127.0.0.1:8080`.

O SMTP próprio foi preenchido conforme a configuração fornecida pelo usuário: host `mail.grupometha.com.br`, porta `465` com SSL/TLS, usuário/remetente `app1@grupometha.com.br` e nome `pescaoferta.com`. O usuário preencheu a senha diretamente no painel. A persistência da ativação foi confirmada em outra aba, sem ler a senha. Um cadastro real foi aceito e permanece sem confirmação (`email_confirmed_at` nulo; `confirmation_sent_at` preenchido). O Auth retornou sucesso; o código do Supabase grava `confirmation_sent_at` após o envio do e-mail retornar sem erro ([fonte](https://github.com/supabase/auth/blob/master/internal/api/mail.go)). Isso indica que o relay SMTP aceitou o envio, mas não comprova entrega final na caixa do destinatário.

Na revisão mais recente dos alertas do projeto, as verificações de segurança, desempenho e saúde estavam completas. Foi apontado um aviso: proteção contra senhas vazadas desativada. A tela de Auth informa que o recurso só está disponível no plano Pro ou superior; a organização atual está no Free. Habilitá-lo exige upgrade pago, que não foi iniciado ([documentação](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)).

Em 02/12/2026, DNS público mostrou MX, SPF e uma chave DKIM para `grupometha.com.br`; DMARC está em modo de monitoramento (`p=none`). `mail.grupometha.com.br:465` respondeu com TLS 1.3 e saudação Exim. GoTrue usa `gopkg.in/gomail.v2` ([dependência](https://github.com/supabase/auth/blob/master/go.mod#L185)), cujo discador habilita SSL implícito na porta 465 ([código](https://github.com/go-gomail/gomail/blob/master/smtp.go#L635-L655)); não há evidência para trocar a porta. Não foram testados usuário/senha SMTP nem a entrega ao destino. Na etapa inicial desta investigação não houve reenvio; a tentativa posterior está registrada abaixo. A entrega final depende do rastreamento de saída do provedor.

O aceite dos termos é registrado nos metadados do cadastro; esses metadados não são uma trilha imutável de auditoria nem são usados para autorizar acesso.

## Validação

A validação foi executada também em uma cópia temporária no disco local, pois a instalação no Drive estava demorando. As mudanças e o lockfile pertencem ao projeto original; nenhum deploy foi feito.

Resultados da validação:

- 59 testes em 10 arquivos passaram.
- Build final independente de cliente e servidor passou; artefato SSR da Netlify gerado.
- TypeScript passou após gerar a árvore das novas rotas e ajustar os parâmetros de busca.
- REST e isolamento de dados passaram no backend independente.
- Inspeção de segurança do Supabase: sem avisos após a restrição da função interna.
- Primeira tentativa de navegador falhou porque o emulador Deno da Netlify derrubou o dev server. A emulação de Edge Functions e banco Netlify foi desativada: o app usa servidor Node e Supabase.
- Lint final passou com zero erros e 11 avisos de Fast Refresh em componentes existentes.
- Os 10 testes focados de conta e busca passaram em desktop/mobile, sem chamadas Lovable ou falha de hidratação nos cenários verificados.
- Outros seis cenários de conta passaram com o backend independente configurado (sem sessão): proteção da rota, callback inválido e acesso ao login, em desktop/mobile. Eles não substituem o teste de cadastro/confirmar e-mail/entrar com uma conta real.
- Respostas de login, páginas privadas e funções de servidor não podem ser armazenadas em cache compartilhado. O cabeçalho `private, no-store` foi conferido por HTTP e no teste da rota protegida.
- Na suíte visual completa, 19 de 28 testes passaram. Houve cinco referências Windows ausentes, três diferenças de imagem e uma falha de foco na busca. A busca foi corrigida depois e passou na reexecução focada; as oito pendências de snapshots permanecem. A suíte visual completa não está aprovada.
- As oito verificações de ausência de overflow em 280px/1920px passaram na suíte completa.
- Snapshots não foram atualizados para esconder diferenças.

### Revalidação da revisão local — 01/12/2026

A árvore atual foi copiada para `C:\Users\Usuário\AppData\Local\Temp\pescaoferta-validation-20261201-netlify`, sem copiar `.env.local`. `bun install --frozen-lockfile` instalou 810 pacotes em 74,29 s nessa cópia local. Na árvore original, o backend padrão do Bun ficou lento no Google Drive; `bun install --frozen-lockfile --offline --backend=symlink` reparou os links e instalou os 13 pacotes pendentes em 78,40 s.

- Na árvore original: importação do adaptador Netlify, `bunx tsc --noEmit` e `bun run build` passaram. O build gerou os artefatos de cliente e servidor com saída SSR Netlify.
- `bun run lint` na árvore original: passou sem erros, com 11 avisos existentes de Fast Refresh.
- `bun run catalog:check` na árvore original: passou. As quatro consultas GET foram aceitas; stores/categories têm linhas visíveis e products/coupons não têm linhas visíveis. A consulta agregada confirmou contagens 2/6/0/0, com RLS habilitada.
- Esta revalidação não executou suítes automatizadas nem repetiu a inspeção visual do navegador. Os resultados anteriores permanecem discriminados acima.
- As 34 URLs de tarballs do mirror Lovable no lockfile foram substituídas pelos caminhos equivalentes do registro npm; todos responderam HTTP 200 e as versões/hashes não mudaram.
- Inventário somente leitura confirma o Supabase direto ativo, com 2 lojas, 6 categorias, 0 produtos e 0 cupons. Busca somente leitura na Netlify por `economiz` e `pescaoferta.com` não encontrou site correspondente. Nenhum site ou deploy foi criado.

## Pendências para liberação

1. SMTP configurado e ativação persistida. Cadastro e reenvio receberam HTTP 200 do Auth e atualizaram `confirmation_sent_at`; falta conferir no Track Delivery se o relay entregou, adiou ou rejeitou a mensagem. Nenhuma senha SMTP foi lida ou armazenada no repositório.
2. Validar cadastro, confirmação, login, refresh, logout e troca de senha com uma conta real controlada pelo usuário.
3. Conectar a conta Netlify do app. O conector consultado ainda aponta para uma conta anterior, portanto não foi usado para criar site ou publicar.
4. Definir origem pública, configurar variáveis na Netlify, Site URL e callback de produção no Supabase.
5. Validar sessão e cookies no host definitivo, isolamento em dois navegadores e responsividade com conta autenticada.
6. Conferir conteúdo real antes de anunciar ofertas. Créditos, pagamentos, resgates e alertas automáticos ficam fora do escopo.
7. Decidir sobre upgrade para Pro se a proteção contra senhas vazadas for requisito de liberação; ela não está disponível no plano atual.
8. Resolver sync antigo antes de qualquer push; preservar histórico e alterações locais anteriores.

Implementação local na branch `codex/auth-confirmation-resend`. Nenhum commit, push ou publicação pública foi realizado.

Prévia local atual: `http://127.0.0.1:8080/entrar`, servida pela cópia de validação no disco local e conectada ao Supabase independente. É uma prévia de desenvolvimento, não um deploy público. A comparação de fontes confirmou equivalência funcional com o diretório original; a diferença restante é apenas um comentário do catálogo.

### Continuidade do envio de confirmação — 02/12/2026

- O reenvio de confirmação foi adicionado à conclusão do cadastro e à tela de login. No login, basta informar o e-mail; a senha não é necessária para pedir o reenvio. O Auth limita novas tentativas e a interface apresenta feedback de carregamento, sucesso e limite de frequência.
- A prévia de `http://127.0.0.1:8081/entrar` estava servindo uma cópia temporária anterior. Os três arquivos de Auth foram sincronizados para essa cópia e o build foi refeito. HTTP local retornou 200 e o bundle de login contém a ação de reenvio.
- A inspeção do navegador encontrou o motivo do formulário bloqueado na prévia antiga: o processo SSR em 8081 manteve o manifesto anterior em memória e referenciou um bundle removido (404). O build atualizado foi iniciado em 8080, uma porta já permitida no callback do Supabase; página e bundle retornam 200, a hidratação terminou, e o botão de reenvio ficou visível e habilitado.
- TypeScript, lint e build passaram depois dessas alterações. Não foram executados testes automatizados nesta continuidade.
- Após o usuário pedir continuidade, foi solicitado um reenvio pela tela de login para o cadastro pendente. O Auth registrou POST `200` às `2026-12-02 04:39:38 UTC`; `confirmation_sent_at` atualizou às `04:39:36 UTC` (`01:39`, horário de Brasília). A caixa de entrada não foi acessada; a entrega final segue sem confirmação do provedor/destinatário.
- O painel cPanel do domínio exige autenticação e não havia sessão aberta; nenhuma credencial foi inserida. Falta consultar `Track Delivery` no horário acima para distinguir entrega, deferimento ou rejeição.
- A conta Netlify conectada não lista um projeto pescaoferta.com. Não foi criado site nem publicado deploy em uma conta que pode não ser a conta do app.
- Próximo diagnóstico de entrega: consultar no provedor SMTP o status/bounce do destinatário e horário do cadastro/reenvio. Não compartilhar senha nem conteúdo da caixa de entrada.
- Na revisão seguinte, TypeScript, lint e build passaram na árvore atual; testes automatizados não foram executados. Os 25 arquivos de `src/` com alteração rastreada foram sincronizados para a cópia temporária da prévia e os hashes coincidem. `/minha-conta` respondeu HTTP 200; isso só confirma que a rota está servida, não substitui a validação visual nem o fluxo autenticado.
- Configuração ausente agora é distinguida de URL/chave incompleta ou inválida nas telas de conta; só erros de conexão oferecem nova tentativa, com a causa apresentada ao usuário. TypeScript, lint e build passaram após a alteração; sem testes automatizados.

### Continuidade da revisão local — 01/12/2026

- Cabeçalhos de navegação deixaram de exibir um saldo numérico sem contexto. O link agora abre `/creditos` e identifica a explicação como demonstrativa.
- A página `/creditos` informa que contas salvam perfil, favoritos e itens vistos, mas não existe saldo ou extrato de créditos.
- A Política de Privacidade foi alinhada ao escopo técnico: conta autenticada, cookies HttpOnly, RLS, catálogo público, formulário de contato inativo e pendências de SMTP/publicação. Ela continua provisória e ainda precisa de revisão jurídica antes de ser publicada.
- Capturas de referência foram guardadas fora do repositório em três larguras (390, 1440 e 1920 px), nos temas claro e escuro, para a página inicial, créditos e privacidade. Depois das mudanças, as três páginas também foram capturadas e inspecionadas em desktop e celular; os arquivos continuam fora do repositório.

### Complemento de QA visual — 02/12/2026

- TypeScript, lint, 75 testes unitários em 14 arquivos e build passaram após a correção. O único erro do lint, uma quebra de linha em `criar-conta.tsx`, foi corrigido.
- Formulários de login, recuperação, redefinição de senha e perfil agora expõem `aria-busy` durante hidratação e envio; os textos de carregamento, erros e confirmações existentes foram preservados.
- Playwright focado: cadastro 8/8 desktop/mobile. Nos testes de login/recuperação, 16/18 passaram inicialmente; as duas falhas eram seletores globais ambíguos diante do aviso de configuração do Auth e do erro do formulário. Após escopar o seletor ao formulário, os dois cenários afetados passaram. Todas as chamadas foram interceptadas; isso não substitui a validação de Auth/SMTP real.
- O formulário de contato agora usa POST e mantém campos/ação desabilitados até a hidratação, evitando que um envio nativo exponha dados em parâmetros de URL. Playwright com JavaScript desativado confirmou botão desabilitado e URL sem parâmetros; com JavaScript ativo, a validação exibiu o aviso de indisponibilidade sem criar requisições de contato. TypeScript, lint, 75 testes unitários e build passaram após essa alteração.
- As buscas reutilizadas por ofertas e cupons agora também ficam desabilitadas até a hidratação, evitando uma navegação GET acidental antes do JavaScript; `aria-busy` informa esse estado.
- Validação repetida após a correção da busca: `bunx tsc --noEmit`, `bun run lint`, `bunx vitest run` (75/75) e `bun run build` passaram. `bun run catalog:check` confirmou conexão REST e leitura pública de lojas/categorias, mas nenhuma oferta ou cupom real visível. A tentativa atual de `bun run test:visual` não iniciou o servidor Vite em cerca de 50 segundos e foi interrompida; a suíte visual anterior continua registrada abaixo.
- O teste de navegação da busca não usava `gotoStable`, então o banner de cookies interceptava os cliques mobile. A preparação passou a registrar o consentimento apenas para cookies necessários antes de navegar. Os quatro testes focados passaram. Na suíte completa em servidor local já ativo (`PW_BASE_URL=http://127.0.0.1:8084 bun run test:visual`), 88/90 passaram; os dois restantes são apenas de screenshot: altura da home em 280 px difere 11 px do baseline atual e não há baseline Windows para 1920 px. Nenhum snapshot foi atualizado. O arranque do Vite no diretório sincronizado continua excedendo o timeout de 120 s.
- Erros de leitura agora mantêm ações de retry com estado visível: durante o refetch o botão fica desabilitado, sinaliza `aria-busy` e mostra “Tentando novamente…”/“Conectando…”. Isso cobre catálogo e detalhes de ofertas/cupons, favoritos, perfil e conexão de sessão; os erros da home também usam `role="alert"`. TypeScript, lint, 75 testes unitários e build passaram após a alteração.
- As mutações de Minha conta também identificam a ação pendente — logout, importação, limpeza ou remoção — com rótulo visível e `aria-busy`; rótulos acessíveis acompanham o estado de remoção.
- As ações de remoção e limpeza de favoritos/histórico agora confirmam sucesso somente após a lista ser atualizada do servidor. `bunx tsc --noEmit`, `bun run lint` e `bun run build` passaram; testes automatizados não foram executados nesta continuidade.
- Se a gravação do histórico recente da conta falhar, o aviso agora oferece “Tentar novamente” diretamente; uma nova falha mantém a ação disponível. Para visitantes, o histórico segue local e síncrono. TypeScript, lint, 75 testes unitários e build passaram; o clique real do aviso não foi exercitado com uma sessão autenticada nesta execução.
- A suíte visual completa na cópia temporária terminou com 6 aprovados e 22 falhas; houve falhas de navegação fria, snapshots Windows ausentes e encerramento do servidor de desenvolvimento. Snapshots não foram atualizados.
- Playwright manual em `/`, `/creditos` e `/privacidade` retornou HTTP 200 em 390 e 1440 px, temas claro e escuro; não encontrou overflow horizontal. O link para `/creditos` navegou corretamente. Capturas em `C:\Users\Usuário\AppData\Local\Temp\pescaoferta-review-after-20261201`.
- A FAQ de créditos foi trocada de botão React por `<details>/<summary>` nativo para funcionar mesmo antes da hidratação. No código-fonte sincronizado, Playwright confirmou em desktop e celular que a pergunta abre (`open: true`) e a resposta fica visível. Capturas após a correção em `C:\Users\Usuário\AppData\Local\Temp\pescaoferta-review-faq-20261202`.
- O BrowserSkill não pôde iniciar porque o runtime Omowright não estava preparado (`omowright is not staged`); a tentativa do navegador integrado também falhou por transporte fechado. A verificação Playwright foi usada porque `test:visual` está previsto nas instruções do projeto.

### Diagnóstico Auth e prévia — 02/12/2026

- Projeto Supabase `rgheplnxfngudbezgykg` está `ACTIVE_HEALTHY`. Os checks de segurança, desempenho e saúde estão disponíveis; permanece o aviso de proteção contra senhas vazadas desativada. A configuração confirma que o recurso exige plano Pro ou superior, e a organização está no Free.
- Logs Auth das últimas 24 horas mostram duas ações `user_confirmation_requested`, uma tentativa de login rejeitada como `email_not_confirmed` e nenhuma entrada de nível `error`. Isso confirma pedidos de confirmação e a barreira de login, mas os logs não registram resultado de entrega SMTP; não é evidência de que a mensagem chegou à caixa.
- A conferência visual do Auth confirmou `Site URL` em `http://127.0.0.1:8080`, os três callbacks locais documentados (8080/localhost/8081) e o template padrão “Confirm sign up” com `{{ .ConfirmationURL }}`. Nenhuma configuração foi alterada; a entrega final ainda depende do rastreamento SMTP.
- A prévia local em `http://127.0.0.1:8080` respondeu HTTP 200 para `/entrar`, `/minha-conta` e `/favoritos`. Isso não substitui validação visual ou sessão autenticada.
- A migration `import_guest_recent_history` foi aplicada ao Supabase independente. Consulta somente leitura confirmou a função `import_recent_views(text[])` como `SECURITY INVOKER`, sem EXECUTE para `anon` e com EXECUTE para `authenticated`. O catálogo ainda não tem produtos publicados, então nenhum item local pode ser importado até existirem produtos públicos.
- Para esta mudança, TypeScript e lint passaram na árvore principal. O build falhou ao limpar `dist/client/assets` no Google Drive (`EPERM`); após sincronizar os arquivos alterados para `C:\Users\Usuário\.codex\tmp\pescaoferta-validation-20261201`, o build completo cliente/servidor passou. Testes automatizados não foram executados.
- O campo de nome do perfil agora acompanha alterações recentes vindas do servidor quando não há edição local, sem sobrescrever uma edição em andamento ou apagar o valor quando o salvamento falha. TypeScript e lint passaram na árvore principal; build completo passou na cópia temporária depois da sincronização do componente.
- Os templates “Confirm sign up” e “Reset password” foram traduzidos para português no painel, mantendo `{{ .ConfirmationURL }}` e um link alternativo em texto; ambos foram recarregados e conferidos após salvar. Nenhum e-mail foi enviado nesta revisão, então isso não comprova entrega SMTP. A entrega final continua dependendo de consultar `Track Delivery`; a conta Netlify correta e a publicação pública também seguem pendentes.
- A conexão Netlify foi verificada novamente: o perfil autenticado não corresponde à conta de infraestrutura indicada para o app, a única equipe visível não contém projeto pescaoferta.com/Pescaoferta e as buscas por esses nomes retornam vazias. Não criar site, configurar variáveis ou publicar por essa conexão; reconectar a conta Netlify correta primeiro.

### Continuidade da validação local — 02/12/2026

- `bunx tsc --noEmit`, `bun run lint`, `bunx vitest run` (75 testes em 14 arquivos) e `bun run build` passaram na árvore principal. `bun run catalog:check` confirmou as consultas REST públicas; stores/categories têm linhas, products/coupons seguem sem linhas visíveis.
- `PW_BASE_URL=http://127.0.0.1:8084 bun run test:visual` terminou com 88/90 aprovações. Os oito testes de overflow em 280 px e 1920 px passaram. Em 280 px, a captura da home mede 11 px a mais que o baseline e difere em 11% dos pixels; em 1920 px falta um baseline Windows. Nenhum snapshot foi alterado.
- O servidor Vite da árvore principal teve inicialização instável: numa execução não abriu a porta em 120 s; em outra abriu, mas não respondeu às requisições HTTP. Um teste controlado com a mesma instalação e Vite programático confirmou que, mudando somente a raiz de `G:` para `C:`, `/@vite/client` passou de timeout a HTTP 200 em 80 ms. O Vite da cópia local em `8084` também respondeu; o Node HTTP simples no mesmo host respondeu. Para este ambiente, a raiz no Drive é a causa reproduzida. Cache e arquivos diagnósticos temporários foram removidos; use um clone local para desenvolvimento.
- Uma execução visual inicial contra `vite preview` foi interrompida depois de timeouts em fluxos de funções de servidor; não foi considerada validação do fluxo completo. A execução completa acima usou o servidor de desenvolvimento temporário.
- Nenhum commit, push ou deploy foi realizado. Permanecem os bloqueios externos já listados: produtos/cupons verificáveis, confirmação da entrega SMTP, conta Netlify correta e validação de Auth com usuário real.

### Transparência nas categorias — 02/12/2026

- Os cards da home exibiam contagens fixas dos mocks como “24 ofertas”, embora esses números fossem apenas ilustrativos. No modo demonstrativo, a contagem numérica foi substituída pelo rótulo “Exemplo”. No catálogo conectado, a contagem derivada das linhas públicas aparece como “N produtos”, sem sugerir que sejam ofertas ou promoções verificadas.
- Testes visuais focados passaram em desktop e mobile no modo demonstrativo e em desktop no build conectado ao Supabase. A consulta live confirmou seis categorias e zero produtos; o teste foi somente leitura.
- TypeScript, lint, 75 testes unitários e build passaram depois da alteração. Nenhum snapshot foi atualizado.
- A faixa de lojas também passou a identificar a lista como “Exemplos de lojas” quando usa mocks e “Lojas cadastradas” quando vem do catálogo público. Os quatro cenários demonstrativos em desktop/mobile e os dois cenários live em desktop passaram; nenhuma consulta alterou dados.

### Hardening do banco e baselines visuais — 02/12/2026

- A migration `restrict_account_table_privileges` removeu grants padrão excedentes das três tabelas privadas. `authenticated` não tem mais `TRUNCATE`, `TRIGGER` ou `REFERENCES`; exclusão de perfil e atualização direta de favoritos também não são permitidas.
- A migration `harden_recent_history_writes` removeu INSERT/UPDATE direto no histórico. As RPCs `record_recent_view` e `import_recent_views` validam identidade, produto publicado/atual, disponibilidade e loja/categoria ativas antes de gravar; o limite de 12 itens e a ordem de importação são mantidos. A validação remota confirmou SELECT/DELETE permitidos, INSERT/UPDATE/TRUNCATE negados e `search_path` vazio nas funções. O linter do Supabase mantém o aviso esperado para duas RPCs `SECURITY DEFINER` executáveis por usuários autenticados; ambas são necessárias ao app e restringidas aos critérios acima.
- A migration `fix_recent_history_import_order` reduziu o espaçamento sintético entre visualizações importadas de 1 ms para 1 µs. Assim, o item local mais recente fica acima das visualizações da conta gravadas imediatamente antes da importação, preservando também a ordem dos demais itens.
- A migration `index_catalog_foreign_keys` adicionou índices para `coupons.store_id`, `user_favorites.product_id` e `user_recent_views.product_id`. O aviso de chaves estrangeiras sem índice desapareceu; o linter agora os marca como não usados porque as tabelas relacionadas estão vazias. Esses índices foram mantidos para junções e exclusões em cascata futuras.
- `db/verify-user-isolation.sql` passou após as migrations, com verificação de grants, isolamento entre usuários, limite, item importado no topo e bloqueio de escrita direta no histórico; os fixtures foram revertidos.
- TypeScript, lint, 75 testes unitários, build e checagem REST do catálogo passaram. A suíte visual completa passou em 94/94 após sincronizar a cópia temporária de validação com `src/` e atualizar, após inspeção, os baselines Windows da home em 280 px e 1920 px.
- O relatório do Supabase mantém um aviso de segurança para proteção contra senhas vazadas desativada e cinco avisos informativos de índices sem uso. A proteção de senhas requer plano pago; três índices referem-se às novas chaves estrangeiras e dois à busca de produtos, todos mantidos porque o catálogo ainda não tem linhas.

### Contraste do tema Solaris — 02/12/2026

- O laranja de ação e os cinzas secundários tinham contraste abaixo do nível AA em alguns textos e botões. Os tokens foram ajustados e textos brancos em faixas laranja passaram a usar opacidade total.
- As razões medidas agora são 5,10:1 para branco sobre o laranja principal, 4,63:1 para o laranja sobre o fundo lavanda e 4,78:1 para o texto secundário sobre lavanda.
- As capturas em 1440 px e 390 px foram revisadas; snapshots Windows de 280 px e 1920 px foram atualizados para refletir a paleta aprovada. TypeScript, lint, 75 testes unitários, build e suíte visual completa (94/94) passaram.

### Desenvolvimento local no Google Drive — 02/12/2026

- `bun run dev` agora inicia o Vite pela API dentro do Bun. No caminho `G:\Meu Drive`, o watcher usa polling a cada segundo e ignora pastas auxiliares; fora desse caminho, permanece com a configuração padrão.
- A rota `/` respondeu HTTP 200 em 14,3 s na primeira requisição e em 4,3 s após o aquecimento. O comando Vite CLI padrão, antes da correção, deixava as requisições sem resposta nesse workspace.
- TypeScript, lint, 75 testes unitários e build passaram. A navegação/FAQ visual passou em desktop e mobile (2/2) usando o servidor no próprio `G:`. O servidor de desenvolvimento foi encerrado após a validação.

### Continuidade de Auth no host público — 03/12/2026

- A responsável confirmou que recebe o código de cadastro e que consegue entrar na conta; a captura mostra o painel autenticado no host público. Isso não comprova ainda reset, login após logout, refresh ou logout.
- Smoke HTTP somente leitura no host retornou 200 nas rotas de conta e confirmou `private, no-store`/`no-referrer` nas respostas privadas. O build ativo não informa o commit de origem.
- A conexão Netlify do agente mostra uma equipe pessoal de um membro, incompatível com a conta de infraestrutura do app. O site está ativo, porém não foi alterado nem redeployado por essa conexão.
- Leitura de esquema/contagens do Supabase confirmou `ACTIVE_HEALTHY`, sem produtos/cupons e sem linhas de perfil/favoritos/histórico. A verificação SQL de isolamento A/B com rollback já havia passado; a homologação de duas sessões na UI ainda requer duas contas controladas e, para favoritos/histórico, produtos reais ou ambiente isolado.
- Não foram realizadas alterações de código, banco, Auth, deploy, commit ou push nesta retomada. TypeScript, lint, Vitest/build e os quatro testes visuais dedicados haviam passado na implementação anterior; os quatro visuais usam respostas simuladas e não comprovam SMTP/Auth real.
- Próxima dependência: reconectar o Netlify sob `app1@grupometha.com.br`; depois concluir os fluxos de reset, login, refresh e logout com conta controlada. Nenhuma senha/código deve ser enviado no chat.
