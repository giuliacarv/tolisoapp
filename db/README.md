# Banco independente do EconomizAI

Projeto Supabase direto `rgheplnxfngudbezgykg`, chamado **app1 Projects**, na organização **App ToLiso**. Conta de infraestrutura indicada pelo usuário: `app1@grupometha.com.br`. Nenhum recurso do Lovable deve ser usado.

## Estado implantado em 02/12/2026

- Catálogo: `stores`, `categories`, `products` e `coupons`.
- Contas: `profiles`, `user_favorites` e `user_recent_views`.
- RLS habilitada nas sete tabelas. Dados privados exigem identidade e propriedade da linha; visitantes não têm acesso às tabelas privadas.
- Grants das tabelas privadas revisados: `authenticated` não pode mais executar `TRUNCATE`, criar triggers ou criar referências; cada tabela recebe apenas as operações usadas pelo app. Perfis não podem ser apagados pela API pública.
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
| `import-guest-history.sql` | Importação explícita do histórico local de visitante para a conta |
| `harden-recent-history-writes.sql` | Migration para limitar gravações do histórico a funções que validam visibilidade e retenção |
| `fix-recent-history-import-order.sql` | Preserva a ordem e a prioridade do histórico local importado |
| `restrict-internal-trigger.sql` | Restrição de EXECUTE da função interna de RLS presente neste projeto |
| `verify-user-isolation.sql` | Teste transacional com rollback integral |
| `catalog-manifest.example.json` | Exemplo de entrada para preparar SQL editorial local |

As alterações foram aplicadas por migrations no projeto independente. Em outro ambiente, revisar o destino, instalar o catálogo antes das tabelas de conta e conferir a existência da função interna antes de aplicar sua restrição. Aplicar `restrict-account-table-privileges.sql` após `user-accounts.sql` para remover grants padrão excedentes; em seguida aplicar `harden-recent-history-writes.sql` para restringir gravações diretas do histórico. Aplicar `index-catalog-foreign-keys.sql` para indexar as colunas de chaves estrangeiras e acelerar junções e exclusões em cascata. Não substituir políticas públicas para tornar rascunhos ou ofertas expiradas acessíveis.

Aplicar `import-guest-history.sql` depois de `user-accounts.sql`; a função é isolada por usuário, usa `SECURITY DEFINER` com `search_path` vazio e valida a mesma política pública do catálogo antes de importar. A migration `harden-recent-history-writes.sql` aplica essa proteção a instalações já existentes, e `fix-recent-history-import-order.sql` atualiza o espaçamento temporal do histórico local importado.

## Integração

As variáveis públicas em `.env.local` já apontam para o projeto independente. No host, configurar os mesmos nomes antes do build. Nunca usar service role ou chave secreta no frontend.

```sh
bun run catalog:check
```

O comando usa GET com chave pública, não imprime credenciais e não grava no banco. Resultado sem linhas é válido para catálogo vazio e não deve ser substituído por mocks.

Para preparar ofertas, revisar fontes e validade na loja, usar o schema de manifesto e os scripts locais `scripts/catalog-sql.ts`/`scripts/catalog-check.ts`. O gerador produz SQL e não o executa. Não publicar produtos falsos nem renovar validade sem nova verificação.

## Auth antes de liberar usuários finais

E-mail/senha e confirmação estão habilitados. Site URL local: `http://127.0.0.1:8080`. Allowlist:

- `http://127.0.0.1:8080/auth/callback**`
- `http://localhost:8080/auth/callback**`
- `http://127.0.0.1:8081/auth/callback**`

Na implantação, substituir o Site URL pela origem final e adicionar somente o callback dessa origem. O app usa PKCE e cookies processados no servidor. Os templates “Confirm sign up” e “Reset password” estão em português e mantêm `{{ .ConfirmationURL }}`.

O SMTP próprio foi salvo e sua ativação foi conferida no painel: `mail.grupometha.com.br:465`, usuário/remetente `app1@grupometha.com.br`. O teste local de certificado/TLS passou. **Pendente:** verificar autenticação e entrega de confirmação/recuperação e validar uma sessão real completa. Não guardar credenciais SMTP neste repositório nem enviá-las no chat.
