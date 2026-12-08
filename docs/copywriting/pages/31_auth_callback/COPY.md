# 31 — Callback de autenticação | Copy oficial proposta

**Rota/superfície:** `/auth/callback (confirmar rota gerada)`  
**Prioridade/estado:** P0 · interna  
**Objetivo:** Manter autenticação segura com mensagens de retorno estritamente funcionais.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

Sem headline comercial. Se houver UI durante callback: “Confirmando seu acesso...” / “Não foi possível concluir o acesso. Volte para entrar.” / “Voltar para entrar”. Sucesso apenas após sessão válida, seguindo redirect aprovado. Não expor token, código, e-mail ou segredo na tela, URL de destino, logs ou analytics. Preservar noindex/redirect e tratamento de erro vigentes. Se rota não renderiza UI, não criar tela para copy.

**Fluxo Google:** trocar o código PKCE por sessão somente no servidor, registrar o aceite de termos vindo do início da jornada e redirecionar apenas para caminho interno validado. Em falha, retornar à tela de origem sem repassar código, erro do provedor ou dados pessoais.

## Critérios específicos

- [ ] Callback intacto; nenhum dado sensível exposto; se não há copy, registrar sem alteração.
