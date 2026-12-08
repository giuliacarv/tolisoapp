# 16 — Contato | Copy oficial proposta

**Rota/superfície:** `/contato`  
**Prioridade/estado:** P1 · existente  
**Objetivo:** Não induzir envio de dados a formulário demonstrativo.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

## Estado atual
**Eyebrow:** CONTATO  
**H1:** Nosso atendimento ainda não está disponível por aqui.  
**Texto:** Enquanto preparamos o canal de atendimento, consulte a Central de ajuda para tirar dúvidas sobre o Tô Liso.  
**CTA:** Ver perguntas frequentes.

Se o formulário demo precisar ser preservado: **Título:** Prévia do formulário. **Aviso antes dos campos:** Use apenas dados fictícios. Esta demonstração não envia mensagens. **CTA:** Simular envio (somente ação realmente simulada). **Resultado:** Demonstração concluída. Nenhuma mensagem foi enviada. Não usar “mensagem recebida” ou SLA.

## Estado futuro — atendimento real
**H1:** Fala com a gente.  
**Texto:** Encontrou um problema, tem uma dúvida ou quer sugerir um achado? Conte pra gente.  
**Campos:** Nome · E-mail · Assunto · Categoria · Mensagem.  
**Placeholder mensagem:** Conte o que aconteceu ou o que você precisa. Não envie senhas ou dados financeiros.  
**CTA:** Enviar mensagem.  
**Loading:** Enviando...  
**Sucesso:** Mensagem enviada. (Somente confirmação do backend.)  
**Erro:** Não conseguimos enviar sua mensagem. Tente novamente.  
**Nota:** Não inventar prazo de resposta; manter privacidade e termos.

**SEO:** Contato | Tô Liso — Consulte a disponibilidade do atendimento e a Central de ajuda.

## Critérios específicos

- [ ] Demo não envia dados nem comunica sucesso real; ajuda funciona; campos e validação mantidos.
