# 11 — Confirmar e-mail | Copy oficial proposta

**Rota/superfície:** `/confirmar-email`  
**Prioridade/estado:** P1 · existente  
**Objetivo:** Concluir a confirmação sem ambiguidade.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

**Eyebrow:** SUA CONTA  
**H1:** Confirme seu e-mail.  
**Texto:** Digite o e-mail do cadastro e o código recebido para ativar sua conta.  
**Campos:** E-mail · Código de confirmação.  
**CTA:** Confirmar e-mail.  
**Ajuda:** Não encontrou o código? Confira o spam. · Reenviar código (se ação disponível, respeitar limite real).  
**Loading:** Confirmando...  
**Erro:** Não foi possível confirmar. Confira o código e tente novamente.  
**Sucesso:** E-mail confirmado. Continue para acessar sua conta. (Somente confirmação real.)  
**Link:** Voltar para entrar.

**SEO:** Confirmar e-mail | Tô Liso; manter noindex.

## Critérios específicos

- [ ] Código inválido/expirado, loading e confirmação real tratados; noindex mantido.
