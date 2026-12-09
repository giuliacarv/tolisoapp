# Templates de autenticação por código

**Ativação do cadastro público (09/12/2026).** O novo template Magic Link envia um link de ativação para a origem de Auth configurada e mantém o código do painel e da exclusão. Confirm Sign Up atende cadastros anteriores ainda pendentes por link. Consulte os [requisitos de configuração](../README.md#auth-antes-de-liberar-usuários-finais). Os modelos ainda precisam ser aplicados e homologados no ambiente alvo.

Diagnóstico de autenticação, Message-ID e teste real de entrega de 03/12/2026: [evidências SMTP](smtp-delivery-diagnostic.md). Autenticação passou; recuperação chegou em INBOX nesta caixa. A correção do cabeçalho ausente aguarda acesso administrativo SMTP. Isso não representa solução global de spam.

Aplicar `confirm-signup.html` em Confirm sign up, `recovery.html` em Reset password, `magic-link.html` em Magic Link or OTP e `reauthentication.html` em Reauthentication no Supabase do ambiente alvo, somente quando o fluxo correspondente estiver ativo. A exclusão da conta usa um OTP de login para o e-mail confirmado, sem criar conta; por isso depende do modelo Magic Link or OTP. A função reauthenticate envia um nonce voltado à troca segura de senha e não é o método genérico de validação usado pela exclusão.

O modelo `magic-link.html` é necessário para o login sem senha por código em `/admin/login` (que usa `signInWithOtp` por e-mail): o template **Magic Link** do Supabase precisa exibir `{{ .Token }}` para que o usuário existente receba o código numérico de acesso em vez de depender apenas de link clicável. Em 04/12/2026, com solicitação explícita da responsável, `magic-link.html` foi aplicado ao modelo **Magic link or OTP** no projeto `rgheplnxfngudbezgykg` (assunto `Código de acesso ao painel EconomizAI`, contendo `{{ .Token }}` e sem `{{ .ConfirmationURL }}`) e conferido após recarregar o painel.

Em 07/12/2026, uma conferência somente de leitura no projeto `rgheplnxfngudbezgykg` confirmou que o assunto e o corpo de **Magic link or OTP** já estavam com a copy genérica correspondente a `magic-link.html`: `Código de acesso à sua conta Tô Liso`, contendo `{{ .Token }}` e sem link exclusivo do painel ou `{{ .ConfirmationURL }}`. Nenhuma alteração foi salva nesta continuação. O template atende tanto o OTP de consumidor quanto o login administrativo; isso não comprova entrega de e-mail ou homologação da exclusão, que ainda exigem uma conta controlada.

Na homologação de 03/12/2026, a página pública já exigia código, mas o e-mail real ainda continha somente o link legado. Com autorização da responsável, o conteúdo de `recovery.html` foi aplicado ao modelo **Reset password** em produção e conferido após recarregar o painel. O corpo salvo contém `{{ .Token }}` e um link direto para `/redefinir-senha`. A homologação ainda exige uma nova solicitação na página pública, a troca em uma conta controlada e o login com a nova senha.

O código usa `{{ .Token }}`. O link contém apenas a página do app. Configurar Site URL com a origem HTTPS correta, confirmação de e-mail habilitada, expiração e limites de tentativa/envio. Desabilitar rastreamento de links no provedor SMTP.

Em 03/12/2026, após pedido do usuário para corrigir a entrega, o template de confirmação foi aplicado no projeto `rgheplnxfngudbezgykg` e conferido após recarregar o painel. Inclui código e mantém o link de confirmação. O template anterior continha apenas `{{ .ConfirmationURL }}`, sem código.

Diagnóstico anterior: confirmações localizadas no spam do Gmail; o Gmail depois exibiu a conversa movida para a caixa de entrada e aviso de que próximos e-mails desse remetente serão recebidos nela. A Site URL foi corrigida para `https://economizai-i6yg.netlify.app`.

Atualização em 03/12/2026: a responsável confirmou que o código de cadastro chega ao e-mail e compartilhou uma captura do painel autenticado no site ativo. Isso confirma o fluxo inicial por relato e acesso observado, mas não a entrega de código de recuperação, novo login, refresh ou logout. O template remoto de recuperação ainda precisa de confirmação no ambiente autorizado. Não guardar endereço de e-mail, código, senha ou credenciais neste registro.
