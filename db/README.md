# Banco independente do PescaOferta

Projeto Supabase direto `rgheplnxfngudbezgykg`, chamado **app1 Projects**, na organização **App ToLiso**. Conta de infraestrutura indicada pelo usuário: `app1@grupometha.com.br`. Nenhum recurso do Lovable deve ser usado.

## Estado implantado (atualizado em 07/12/2026)

- Catálogo: `stores`, `categories`, `products` e `coupons`.
- Contas: `profiles`, `user_favorites` e `user_recent_views`.
- RLS habilitada nas sete tabelas de catálogo/conta; após as migrations administrativas, também em `catalog_operators` e `admin_private.workspace`. Dados privados exigem identidade e propriedade da linha; visitantes não têm acesso às tabelas privadas.
- Grants das tabelas privadas revisados: `authenticated` não pode mais executar `TRUNCATE`, criar triggers ou criar referências; cada tabela recebe apenas as operações usadas pelo app. Perfis não podem ser apagados pela API pública.
- Revisão somente de leitura em 02/12/2026 detectou grants extras `TRUNCATE`, `REFERENCES` e `TRIGGER` para `anon` e `authenticated` nas quatro tabelas públicas do catálogo. Em 07/12/2026, `restrict-catalog-table-privileges.sql` foi aplicada como migration `restrict_catalog_table_privileges_20261207`. A verificação posterior confirmou somente `SELECT` para ambos os papéis nessas quatro tabelas e nenhum grant padrão para `anon`/`authenticated` em futuras tabelas criadas por `postgres` no schema `public`.
- Histórico recente: inserção/atualização direta foi removida; somente funções controladas podem gravar, com até 12 produtos publicados e ainda válidos. Leitura e exclusão continuam limitadas ao próprio usuário.
- Referências: duas lojas e seis categorias. Não são ofertas, acordos de afiliação ou parceria declarada.
- Zero ofertas/cupons reais publicados. Nenhum mock foi importado como oferta real.
- Função `record_recent_view` registra horário no servidor, deduplica e limita o histórico a 12 itens.
- Função `import_recent_views` importa até 12 itens de histórico local em uma chamada, respeita a ordem e as regras públicas do catálogo, e só pode ser executada por usuários autenticados.
- Checagem REST das quatro tabelas do catálogo passou.
- Verificação transacional de dois usuários passou: isolamento, tentativas de escrita alheia, exclusão alheia, ordenação, limite, acesso anônimo e ausência de grants amplos. Os fixtures são revertidos por ROLLBACK.

## Arquivos

| Arquivo | Finalidade |
| --- | --- |
| `schema.sql` | Schema, grants e RLS do catálogo |
| `index-catalog-foreign-keys.sql` | Índices nas chaves estrangeiras de cupons, favoritos e histórico |
| `seed-reference.sql` | Lojas/categorias sem ofertas fictícias |
| `user-accounts.sql` | Perfil, favoritos, histórico, índices e RLS |
| `restrict-account-table-privileges.sql` | Remove privilégios de tabela excedentes e restringe operações de perfil |
| `restrict-catalog-table-privileges.sql` | Remove grants excedentes das tabelas públicas e restringe defaults do papel de migration `postgres` |
| `import-guest-history.sql` | Importação explícita do histórico local de visitante para a conta |
| `harden-recent-history-writes.sql` | Migration para limitar gravações do histórico a funções que validam visibilidade e retenção |
| `fix-recent-history-import-order.sql` | Preserva a ordem e a prioridade do histórico local importado |
| `restrict-internal-trigger.sql` | Restrição de EXECUTE da função interna de RLS presente neste projeto |
| `verify-user-isolation.sql` | Teste transacional com rollback integral |
| `catalog-manifest.example.json` | Exemplo de entrada para preparar SQL editorial local |
| `admin-workspace.sql` | RPCs server-only, operador administrativo, workspace privado e projeção editorial transacional |
| `admin-workspace-reference-read.sql` | Permite ao `service_role` ler as quatro referências reais durante o bootstrap do workspace |
| `admin-workspace-authenticated-rpc.sql` | RPCs de workspace para sessões Supabase verificadas, sem aceitar ID de ator do cliente |
| `admin-affiliates.sql` | Runtime de afiliação com credenciais criptografadas pela aplicação, quota e controle de versão com acesso exclusivo server-side |
| `credit-ledger.sql` | Ledger de créditos no servidor (`user_credit_entries`, RPCs `wallet_list_entries` e `wallet_add_entries`). PENDENTE de aplicação no Supabase; até lá o app não grava saldo |
| `admin-storage.sql` | Buckets privado editorial e público para imagens já aprovadas |

As alterações foram aplicadas por migrations no projeto independente. Em outro ambiente, revisar o destino, instalar o catálogo antes das tabelas de conta e conferir a existência da função interna antes de aplicar sua restrição. Aplicar `restrict-account-table-privileges.sql` após `user-accounts.sql` para remover grants padrão excedentes; em seguida aplicar `harden-recent-history-writes.sql` para restringir gravações diretas do histórico. Aplicar `index-catalog-foreign-keys.sql` para indexar as colunas de chaves estrangeiras e acelerar junções e exclusões em cascata. Não substituir políticas públicas para tornar rascunhos ou ofertas expiradas acessíveis.

Aplicar `import-guest-history.sql` depois de `user-accounts.sql`; a função é isolada por usuário, usa `SECURITY DEFINER` com `search_path` vazio e valida a mesma política pública do catálogo antes de importar. A migration `harden-recent-history-writes.sql` aplica essa proteção a instalações já existentes, e `fix-recent-history-import-order.sql` atualiza o espaçamento temporal do histórico local importado.

### Grants públicos e defaults

O SQL remoto de leitura confirmou que `anon` e `authenticated` tinham `SELECT`, `TRUNCATE`, `REFERENCES` e `TRIGGER` nas quatro tabelas do catálogo. A correção revoga os grants de `PUBLIC`, `anon` e `authenticated` nessas tabelas e concede apenas `SELECT` aos dois papéis da API. Também remove os grants padrão do esquema `public` para futuras tabelas criadas por `postgres`.

O ACL padrão do papel gerenciado `supabase_admin` também aparece amplo, mas o papel de sessão `postgres` não é membro dele. Execute novas migrations da aplicação como `postgres` e mantenha grants explícitos para cada objeto.

Em 02/12/2026, um banco descartável PGlite (PostgreSQL 19.0) validou instalação limpa, aplicação sobre o schema anterior e reaplicação da migration. Os dois papéis ficaram com apenas `SELECT` nas quatro tabelas. Uma nova tabela criada por `postgres` não recebeu grants automáticos para esses papéis. As políticas continuaram permitindo apenas lojas e categorias ativas e produtos e cupons publicados e vigentes nos casos ensaiados. Em 07/12/2026, a migration foi aplicada ao projeto Supabase independente; grants, ACL padrão e policies foram conferidos em leitura. `bun run catalog:check` confirmou a leitura REST pública das tabelas esperadas, com produtos/cupons vazios e sem escrita.

Referências: [Supabase — verificar e ajustar privilégios de tabelas](https://supabase.com/kb/troubleshooting/database-api-42501-errors), [Supabase — defaults gerenciados por `supabase_admin`](https://supabase.com/kb/troubleshooting/cant-change-the-default-privileges-of-supabase_admin-in-the-public-schema-448af9) e [PostgreSQL — ALTER DEFAULT PRIVILEGES](https://www.postgresql.org/docs/current/sql-alterdefaultprivileges.html).

### Painel administrativo — aplicado em 07/12/2026

`admin-workspace.sql` foi aplicado como migration `toliso_admin_workspace_20261207`; `admin-storage.sql`, como `toliso_admin_storage_20261207`. A leitura posterior confirmou `catalog_operators` e `admin_private.workspace` vazias, RPCs acessíveis somente a `service_role`, leitura da própria linha ativa em `catalog_operators` e os buckets `catalog-editorial` (privado) e `catalog-published` (público), com limite de 5 MiB e MIME JPEG/PNG/WebP. Nenhum operador, produto, cupom ou objeto de mídia foi criado.

Diagnóstico e correção em 07/12/2026: `/admin` falhava no primeiro bootstrap porque `loadRemoteOperationsState` consulta `stores`, `categories`, `products` e `coupons` com o cliente de servidor, mas o papel `service_role` não tinha `SELECT` nessas tabelas. O teste PGlite reproduziu `permission denied for table stores`. A migration aditiva `admin-workspace-reference-read.sql` foi aplicada ao Supabase ativo como `admin_workspace_reference_read_20261207`. A consulta read-only confirmou `SELECT` para `service_role` nas quatro tabelas, grants anteriores de `anon`/`authenticated` mantidos e RLS habilitada. Nenhuma linha foi alterada.

A migration não provisiona o owner nem configura `SUPABASE_SECRET_KEY` no host. O dev server local carrega essa variável, sem prefixo `VITE_`, de `.env.local` somente no processo servidor. Neste checkout, a chave foi configurada no arquivo ignorado e a sessão owner carregou `/admin` após reiniciar o servidor. A publicação e o teste de gravação/revisão/retirada ainda dependem da conta Netlify autorizada e de um operador controlado. O bucket público destina-se a imagens de ofertas publicadas; ainda não contém objetos.

Em 08/12/2026, `admin-workspace-authenticated-rpc.sql` foi aplicada como migration `admin_workspace_authenticated_rpc_20261208`. As sobrecargas `admin_load_workspace()` e `admin_commit_workspace(bigint,jsonb)` são executáveis por `authenticated`, derivam o ator de `auth.uid()` e delegam a autorização e validação às RPCs originais. As funções antigas com parâmetro de ator continuam acessíveis apenas a `service_role`; `anon` não pode executar as novas funções. A validação read-only confirmou os grants efetivos e nenhuma linha foi alterada. O servidor usa o cliente da sessão para ler e gravar o workspace; a chave privada continua necessária para operações Auth admin e mídia privada.

## Integração

Exclusão autogerenciada usa `auth.admin.deleteUser` somente no servidor. Configure a chave privada para operações Auth admin e mídia privada como `SUPABASE_SECRET_KEY`; o workspace editorial usa RPCs vinculadas à sessão autenticada. Nunca exponha a chave em `VITE_*`. A confirmação por e-mail usa OTP de login no template Auth **Magic link or OTP**, com `{{ .Token }}` em `auth-templates/magic-link.html`. Sem a chave privada, a API de exclusão falha de forma segura e não apaga dados.

As variáveis públicas em `.env.local` já apontam para o projeto independente. No host, configurar os mesmos nomes antes do build. Nunca usar service role ou chave secreta no frontend.

```sh
bun run catalog:check
```

O comando usa GET com chave pública, não imprime credenciais e não grava no banco. Resultado sem linhas é válido para catálogo vazio e não deve ser substituído por mocks.

Para preparar ofertas, revisar fontes e validade na loja, usar o schema de manifesto e os scripts locais `scripts/catalog-sql.ts`/`scripts/catalog-check.ts`. O gerador produz SQL e não o executa. Não publicar produtos falsos nem renovar validade sem nova verificação.

## Auth antes de liberar usuários finais

O novo cadastro público depende de [`consumer-account-activation.sql`](consumer-account-activation.sql) e da chave `SUPABASE_SECRET_KEY` no servidor. A migration limita o cadastro por IP pseudonimizado e permite que somente `service_role` registre uma ativação. A confirmação nativa do Supabase permanece habilitada. O cadastro provisório é provisionado pelo servidor e o estado da ativação fica separado em `app_metadata`.

Para homologar o novo fluxo, aplicar a migration e os templates [`confirm-signup.html`](auth-templates/confirm-signup.html) e [`magic-link.html`](auth-templates/magic-link.html) no ambiente de teste. Alinhar `VITE_SITE_URL` e a Site URL do Auth à mesma origem sem barra final e permitir `/confirmar-email` e `/confirmar-email?ativacao=1` nos redirects. O template Magic Link mantém o código para o admin e para exclusão e envia o link de ativação quando o redirect é `/confirmar-email?ativacao=1`. Testar entrega e consumo real do link, ativação com WhatsApp, carteira e login do admin antes da publicação. A migration e os templates remotos ficam pendentes neste lote.

E-mail/senha e confirmação estão habilitados. Site URL local: `http://127.0.0.1:8080`. Allowlist:

- `http://127.0.0.1:8080/auth/callback**`
- `http://localhost:8080/auth/callback**`
- `http://127.0.0.1:8081/auth/callback**`

Na implantação, substituir o Site URL pela origem final e adicionar somente o callback dessa origem. O app usa PKCE e cookies processados no servidor. Os templates “Confirm sign up” e “Reset password” estão em português e mantêm `{{ .ConfirmationURL }}`.

O SMTP próprio foi salvo e sua ativação foi conferida no painel: `mail.grupometha.com.br:465`, usuário/remetente `app1@grupometha.com.br`. O teste local de certificado/TLS passou. Não guardar credenciais SMTP neste repositório nem enviá-las no chat.

### Homologação reportada e observada — 03/12/2026

- A responsável confirmou que recebe o código de cadastro. A captura anexada mostra o painel `/minha-conta` aberto numa sessão autenticada em `https://economizai-i6yg.netlify.app`. Isso comprova a entrega do código inicial e acesso atual ao painel segundo relato/captura; não comprova reset, novo login, renovação ou logout.
- A leitura do Netlify encontrou o site e deploy ativos, mas a conexão disponível ao agente é de uma equipe pessoal de um membro, diferente da conta de infraestrutura autorizada `app1@grupometha.com.br`. Nenhuma alteração remota foi feita. Reconectar à conta autorizada antes de mexer em projeto, variáveis ou deploy.
- A leitura atual do Supabase confirma projeto `ACTIVE_HEALTHY`; produtos, cupons, perfis, favoritos e histórico estão sem linhas. A verificação SQL transacional A/B registrada acima passou com `ROLLBACK`; a prova visual A/B permanece pendente. Não criar produtos de teste no catálogo ativo.
- Próximas verificações: confirmar/resetar senha com a responsável em conta controlada; testar login, refresh e logout; validar isolamento visual com duas contas. Favoritos e histórico na UI dependem de catálogo verificável ou ambiente isolado com fixtures temporárias.
