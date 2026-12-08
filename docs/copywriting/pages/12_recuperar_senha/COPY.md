# 12 — Recuperar senha | Copy oficial proposta

**Rota/superfície:** `/recuperar-senha`  
**Prioridade/estado:** P1 · existente  
**Objetivo:** Reduzir ansiedade sem expor existência da conta.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

**H1:** Esqueceu sua senha?  
**Texto:** Informe o e-mail da sua conta para solicitar instruções de redefinição.  
**Campo:** E-mail.  
**CTA:** Solicitar código de recuperação.  
**Link:** Voltar para entrar.  
**Resposta neutra:** Se este e-mail estiver associado a uma conta, siga as instruções enviadas. Confira também o spam.  
**Link após resposta:** Já tenho o código (se rota existente).  
**Erro genérico:** Não foi possível concluir a solicitação. Tente novamente.  
**Loading:** Solicitando...

**SEO:** Recuperar senha | Tô Liso. Preserve robots/noindex.

## Critérios específicos

- [ ] Resposta não permite enumerar contas; erro e loading mantidos; link de redefinição válido.
