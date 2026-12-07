# 13 — Redefinir senha | Copy oficial proposta

**Rota/superfície:** `/redefinir-senha`  
**Prioridade/estado:** P1 · existente  
**Objetivo:** Concluir redefinição segura.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

**Eyebrow:** SEGURANÇA  
**H1:** Escolha uma nova senha.  
**Texto:** Informe seu e-mail, o código de recuperação e sua nova senha.  
**Campos:** E-mail · Código de recuperação · Nova senha · Confirme a senha (se existente).  
**Ajuda da senha:** Conforme regra atual (código observado exige pelo menos 8 caracteres; revalidar).  
**CTA:** Redefinir senha.  
**Link:** Solicitar outro código.  
**Loading:** Atualizando senha...  
**Erro:** Não foi possível redefinir sua senha. Confira os dados e tente novamente.  
**Sucesso confirmado:** Senha atualizada. Entre com sua nova senha. · Entrar.

**SEO:** Redefinir senha | Tô Liso; manter noindex.

## Critérios específicos

- [ ] Sucesso somente confirmado, erros de campo claros, noindex e segurança preservados.
