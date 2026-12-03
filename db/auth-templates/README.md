# Templates de autenticação por código

Diagnóstico de autenticação, Message-ID e teste real de entrega de 03/12/2026: [evidências SMTP](smtp-delivery-diagnostic.md). Autenticação passou; recuperação chegou em INBOX nesta caixa. A correção do cabeçalho ausente aguarda acesso administrativo SMTP. Isso não representa solução global de spam.

Aplicar `confirm-signup.html` em Confirm sign up e `recovery.html` em Reset password no Supabase do ambiente alvo, depois de publicar as novas rotas.

O código usa `{{ .Token }}`. O link contém apenas a página do app. Configurar Site URL com a origem HTTPS correta, confirmação de e-mail habilitada, expiração e limites de tentativa/envio. Desabilitar rastreamento de links no provedor SMTP.

Em 03/12/2026, após pedido do usuário para corrigir a entrega, o template de confirmação foi aplicado no projeto `rgheplnxfngudbezgykg` e conferido após recarregar o painel. Inclui código e mantém o link de confirmação. O template anterior continha apenas `{{ .ConfirmationURL }}`, sem código. Recovery continua preparação local.

Diagnóstico anterior: confirmações localizadas no spam do Gmail; o Gmail depois exibiu a conversa movida para a caixa de entrada e aviso de que próximos e-mails desse remetente serão recebidos nela. A Site URL foi corrigida para `https://economizai-i6yg.netlify.app`.

Atualização em 03/12/2026: a responsável confirmou que o código de cadastro chega ao e-mail e compartilhou uma captura do painel autenticado no site ativo. Isso confirma o fluxo inicial por relato e acesso observado, mas não a entrega de código de recuperação, novo login, refresh ou logout. O template remoto de recuperação ainda precisa de confirmação no ambiente autorizado. Não guardar endereço de e-mail, código, senha ou credenciais neste registro.
