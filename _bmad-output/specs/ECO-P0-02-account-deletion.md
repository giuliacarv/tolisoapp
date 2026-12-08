# ECO-P0-02 — Exclusão autogerenciada de conta

Status: implementação local corrigida; template genérico conferido em leitura; homologação end-to-end e revisão jurídica pendentes. Atualizado em 07/12/2026.

## Contrato

Na área `/minha-conta`, uma pessoa autenticada pode solicitar a exclusão da própria conta depois de validar um OTP de login enviado ao e-mail já confirmado e digitar `EXCLUIR MINHA CONTA`. O pedido do OTP desabilita a criação de usuários; a verificação ocorre em um cliente temporário, compara o ID retornado ao usuário da sessão atual e não substitui a sessão do navegador. O servidor apaga a identidade Auth com a chave administrativa privada. A interface não aceita nem envia um `userId` para essa operação.

Com a exclusão concluída, o perfil, favoritos e histórico no banco são removidos pelas referências em cascata já existentes; o navegador atual remove os dados locais vinculados àquela identidade e o cache privado da conta. Dados locais de visitante, preferências de cookies e dados locais em outros navegadores ficam fora dessa limpeza.

Falhas de configuração, verificação de e-mail, autorização administrativa ou integridade deixam a conta ativa e preservam os campos preenchidos. A conta administrativa permitida por e-mail e qualquer conta com registro ativo em `catalog_operators` são bloqueadas no fluxo de autoexclusão; falhas ao verificar o papel também bloqueiam a operação. Nenhuma chave administrativa chega ao cliente. A verificação em duas etapas existente continua obrigatória quando a conta exige AAL2.

Em 07/12/2026, `catalog_operators` foi instalada no Supabase remoto. Uma rechecagem posterior por agregação, sem consultar identidade ou dados pessoais, encontrou um registro ativo com papel `owner`. Isso confirma a existência do registro, mas não o acesso nem a sessão autenticada do owner. O serviço falha fechado para qualquer erro da consulta, inclusive `PGRST205`, que também pode indicar schema cache desatualizado. Confirmar o reconhecimento da tabela e manter a chave privada somente no servidor. A exclusão ainda não foi homologada com conta controlada.

## Retenção e limites

- A proposta de prazos e exceções está em [minuta interna de retenção e exclusão](../../../docs/legal/politica-retencao-e-exclusao-minuta.md). Ela não é política aprovada nem está pronta para publicação.
- A minuta não inventa prazos para logs ou backups. A guarda prevista no Marco Civil depende da confirmação de que os critérios legais se aplicam ao operador e aos registros efetivamente mantidos.
- A exclusão da conta não apaga individualmente cópias de backup do provedor. O ciclo de expiração de cada fornecedor precisa ser confirmado antes de publicar um prazo.
- A interface informa quando o backend recusa a exclusão por dados vinculados que precisam ser preservados. A conta e seus registros não são alterados nesse caso.
- A política de privacidade continua provisória e requer revisão jurídica. O canal para pedidos de privacidade diferentes da autoexclusão e a indicação do encarregado continuam pendentes.

## Interfaces e propriedade

- `src/domain/account.ts` valida código de 6 a 8 dígitos e a frase de confirmação.
- `src/services/account-service.ts` emite e valida OTP de login por POST, compara a identidade e executa a exclusão no servidor.
- `src/services/account.server.ts` fornece o cliente Auth privilegiado exclusivamente no servidor e exige `SUPABASE_SECRET_KEY` (com a variável legado de servidor existente como compatibilidade).
- `src/config/admin-identity.ts` centraliza a identidade administrativa permitida e a regra de bloqueio da autoexclusão.
- `src/components/account/account-deletion-dialog.tsx` contém o fluxo acessível de confirmação e limpeza de estado local após sucesso.
- `src/lib/account-deletion-client.ts` apaga somente dados locais associados ao usuário atual.
- `db/user-accounts.sql` é a fonte das cascatas já existentes; esta fatia não cria migration.

## Critérios de aceite

- [x] A solicitação do OTP exige sessão autenticada, e-mail confirmado e AAL2 quando aplicável; não cria contas.
- [x] Código inválido, identidade divergente, frase incorreta, chave privada ausente, conta administrativa ou falha ao verificar acesso administrativo não apagam a conta.
- [x] A exclusão usa o ID obtido da sessão e uma chave privada do servidor.
- [x] Falha por FK preserva a sessão e exibe erro sem expor detalhes internos.
- [x] Sucesso limpa o estado local apenas para a conta removida e encerra a sessão atual.
- [x] Uma minuta interna documenta retenção, backups e dados locais em outros dispositivos sem declarar prazos desconhecidos como fatos.
- [ ] Homologação com usuário de teste controlado, entrega real do e-mail e chave privada no servidor. Em 07/12/2026, uma conferência somente de leitura confirmou que o template Magic Link or OTP já continha a copy genérica e `{{ .Token }}`; nenhuma alteração foi salva nesta continuação.
- [ ] Confirmar que sessão e operações protegidas recusam JWTs emitidos antes da exclusão, até expirarem.

## Verificação local

Validação local executada em 06/12/2026: `bunx tsc --noEmit` e `bun run lint` passaram; `bunx vitest run` passou com 33 arquivos e 209 testes; `bun run build` concluiu para client e SSR Netlify; `graphify update .` concluiu. A última suíte visual local passou 122/122 em desktop, mobile, largura de 280 px e desktop largo; o override de porta isolada excluiu os testes de escrita administrativa. A suíte completa anterior passou 154/154 antes dos dois testes unitários adicionais. Na validação de 07/12, o aviso `INEFFECTIVE_DYNAMIC_IMPORT` já havia sido removido.

Rechecagem direcionada em 07/12/2026: `bunx tsc --noEmit` e `bun run lint` passaram; 6 arquivos/51 testes unitários de conta passaram. Build e visual não foram reexecutados nesta rodada.

Os testes são locais e não homologam uma conta autenticada nem a entrega real do e-mail. A validação end-to-end permanece pendente com conta controlada e chave privada disponível somente no servidor. Em 07/12/2026, o template **Magic link or OTP** genérico foi aplicado e confirmado após recarregar o Dashboard Auth. Nenhuma conta real foi usada ou apagada.

## Pesquisa primária

- [Lei nº 13.709/2018 (LGPD), arts. 15, 16 e 18](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm): término do tratamento, eliminação, exceções e direitos do titular.
- [Marco Civil da Internet, art. 15](https://planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12965.htm): guarda de registros de acesso para provedores enquadrados no dispositivo.
- [Supabase Auth — signInWithOtp](https://supabase.com/docs/reference/javascript/auth-signinwithotp) e [verifyOtp](https://supabase.com/docs/reference/javascript/auth-verifyotp): OTP de login e validação de e-mail.
- [Supabase Auth — reauthenticate](https://supabase.com/docs/reference/javascript/auth-reauthenticate): nonce destinado ao fluxo de alteração segura de senha; não é usado para validar a exclusão.
- [Supabase Auth Admin — deleteUser](https://supabase.com/docs/reference/javascript/auth-admin-deleteuser): exclusão exige chave privada e deve ocorrer no servidor.
