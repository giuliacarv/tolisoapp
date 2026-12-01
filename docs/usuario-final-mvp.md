# Usuário final — implementação do MVP

Atualizado em 01/12/2026. Escopo escolhido: **perfil + favoritos + histórico sincronizado**. Infraestrutura: Supabase direto + Netlify, com as contas do app `app1@grupometha.com.br`. Lovable é proibido em toda a solução.

## O que foi implementado

- Build com plugins oficiais, adaptador Netlify e lockfile sem dependências Lovable.
- Remoção do envio de erros ao editor antigo e das URLs Lovable fixadas nas rotas.
- Origem pública centralizada em `src/config/site.ts`.
- Cadastro, login, logout, retorno de confirmação, recuperação e redefinição por funções de servidor. Sessão em cookies HttpOnly, identidade verificada com Supabase Auth.
- Validação no servidor, retorno apenas para destinos internos e respostas genéricas para recuperação.
- `/minha-conta` protegida com perfil, favoritos e até 12 itens vistos. Layout Solaris.
- Favoritos sincronizados quando autenticado, com visitante local. Importação explícita, deduplicada e limitada a produtos públicos do banco.
- Histórico em página/modal, com horário do servidor, deduplicação, ordenação e limpeza.
- Cache privado separado por usuário, removido na saída/troca de conta. Não usa Realtime ou fila offline.
- Referências a produtos indisponíveis continuam removíveis no painel, sem revelar conteúdo que o catálogo público não permite ler.
- Revisão dos avisos de conta, FAQ, privacidade e cookies para refletir a integração.

## Backend independente verificado

Organização **App ToLiso**, projeto **app1 Projects**, ID `rgheplnxfngudbezgykg`, região `us-east-2`. Era um projeto ativo sem tabelas públicas; foi utilizado sem criar outro projeto.

Foram aplicados o catálogo, as tabelas privadas, a função de histórico e as referências (duas lojas/seis categorias). Não foram importados dados do Cloud antigo. O catálogo segue sem ofertas/cupons reais.

As sete tabelas têm RLS. A função de histórico é SECURITY INVOKER. Um alerta sobre EXECUTE público de uma função interna já existente foi corrigido; a inspeção de segurança depois dessa correção retornou sem avisos.

`db/verify-user-isolation.sql` passou no banco remoto. Ele testa dois usuários, leitura/escrita/exclusão alheia, limite de 12, revisita sem duplicação, ordenação e grants anônimos. Todos os usuários/produtos de teste foram revertidos na transação.

A checagem REST do catálogo passou. A configuração pública foi salva em `.env.local`, fora do Git, sem service role.

## Auth e envio

No painel do Supabase foi confirmado:

- cadastro permitido;
- e-mail/senha habilitado;
- confirmação de e-mail exigida;
- allowlist local do callback nas portas 8080/8081 configurada;
- Site URL local corrigido para `http://127.0.0.1:8080`.

O SMTP próprio foi preenchido conforme a configuração fornecida pelo usuário: host `mail.grupometha.com.br`, porta `465` com SSL/TLS, usuário/remetente `app1@grupometha.com.br` e nome `EconomizAI`. O usuário preencheu a senha diretamente no painel. A persistência da ativação foi confirmada em outra aba, sem ler a senha. Uma conexão local verificou certificado válido, TLS 1.3 e saudação SMTP; isso não valida autenticação SMTP nem entrega a destinatários. Ainda existem zero usuários. A entrega de e-mails e o ciclo real de confirmação/recuperação permanecem pendentes do primeiro cadastro real.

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

A árvore atual foi copiada para `C:\Users\Usuário\AppData\Local\Temp\economizai-validation-20261201-netlify`, sem copiar `.env.local`. `bun install --frozen-lockfile` instalou 810 pacotes em 74,29 s nessa cópia local. Na árvore original, o backend padrão do Bun ficou lento no Google Drive; `bun install --frozen-lockfile --offline --backend=symlink` reparou os links e instalou os 13 pacotes pendentes em 78,40 s.

- Na árvore original: importação do adaptador Netlify, `bunx tsc --noEmit` e `bun run build` passaram. O build gerou os artefatos de cliente e servidor com saída SSR Netlify.
- `bun run lint` na árvore original: passou sem erros, com 11 avisos existentes de Fast Refresh.
- `bun run catalog:check` na árvore original: passou. As quatro consultas GET foram aceitas; stores/categories têm linhas visíveis e products/coupons não têm linhas visíveis. A consulta agregada confirmou contagens 2/6/0/0, com RLS habilitada.
- Esta revalidação não executou suítes automatizadas nem repetiu a inspeção visual do navegador. Os resultados anteriores permanecem discriminados acima.
- As 34 URLs de tarballs do mirror Lovable no lockfile foram substituídas pelos caminhos equivalentes do registro npm; todos responderam HTTP 200 e as versões/hashes não mudaram.
- Inventário somente leitura confirma o Supabase direto ativo, com 2 lojas, 6 categorias, 0 produtos e 0 cupons. Busca somente leitura na Netlify por `economiz` e `toliso` não encontrou site correspondente. Nenhum site ou deploy foi criado.

## Pendências para liberação

1. SMTP configurado e ativação persistida; conferir autenticação e entrega efetiva de confirmação/recuperação por meio de um cadastro real. Nenhuma senha SMTP foi lida ou armazenada no repositório.
2. Validar cadastro, confirmação, login, refresh, logout e troca de senha com uma conta real controlada pelo usuário.
3. Conectar a conta Netlify do app. O conector consultado ainda aponta para uma conta anterior, portanto não foi usado para criar site ou publicar.
4. Definir origem pública, configurar variáveis na Netlify, Site URL e callback de produção no Supabase.
5. Validar sessão e cookies no host definitivo, isolamento em dois navegadores e responsividade com conta autenticada.
6. Conferir conteúdo real antes de anunciar ofertas. Créditos, pagamentos, resgates e alertas automáticos ficam fora do escopo.
7. Resolver sync antigo antes de qualquer push; preservar histórico e alterações locais anteriores.

Implementação na branch `codex/independent-user-accounts`. Nenhum commit, push ou publicação foi realizado.

Prévia local deixada em execução: `http://127.0.0.1:8081/entrar`, servida pela cópia de validação no disco local e conectada ao Supabase independente. É uma prévia de desenvolvimento, não um deploy público. A comparação de fontes confirmou equivalência funcional com o diretório original; a diferença restante é apenas um comentário do catálogo.

### Continuidade da revisão local — 01/12/2026

- Cabeçalhos de navegação deixaram de exibir um saldo numérico sem contexto. O link agora abre `/creditos` e identifica a explicação como demonstrativa.
- A página `/creditos` informa que contas salvam perfil, favoritos e itens vistos, mas não existe saldo ou extrato de créditos.
- A Política de Privacidade foi alinhada ao escopo técnico: conta autenticada, cookies HttpOnly, RLS, catálogo público, formulário de contato inativo e pendências de SMTP/publicação. Ela continua provisória e ainda precisa de revisão jurídica antes de ser publicada.
- Capturas de referência foram guardadas fora do repositório em três larguras (390, 1440 e 1920 px), nos temas claro e escuro, para a página inicial, créditos e privacidade. As capturas após as mudanças e a execução das validações estão pendentes.
