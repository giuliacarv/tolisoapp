# 09 — Criar conta | Copy oficial proposta

**Rota/superfície:** `/criar-conta`  
**Prioridade/estado:** P1 · existente  
**Objetivo:** Dar motivo concreto para criar conta sem alterar autenticação.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

## Fluxo atual (e-mail/senha)
**Eyebrow:** SEU ESPAÇO NO TÔ LISO  
**H1:** Guarde seus achados. Leve com você.  
**Texto:** Crie sua conta para sincronizar seu perfil, favoritos e histórico nos dispositivos em que entrar. (Somente quando comprovado.)  
**Campos:** Nome (se existente e exigido), E-mail, Senha, demais campos existentes.  
**CTA:** Criar minha conta.  
**Acesso com Google:** Continuar com Google. Reutilizar o aceite obrigatório dos termos e da política de privacidade já presente no formulário.  
**Já tem conta?** Entrar.  
**Consentimento:** Preserve texto e links legais vigentes; não acrescentar consentimento implícito ou remover campo obrigatório.

**Confirmação enviada, após resposta válida:** Confira seu e-mail. Digite o código recebido para confirmar seu cadastro. Confira também o spam. · Confirmar e-mail.  
**Erro:** Não foi possível criar sua conta. Confira os campos indicados e tente novamente.  
**Erro no Google:** Não foi possível entrar com o Google. Tente novamente.  
**Loading:** Criando sua conta...  
**Se entrega não validada:** não promover cadastro como pronto; preservar gate e informar “A confirmação de conta ainda não está disponível por aqui.” conforme comportamento real.

## Variante futura (não implementar por esta tarefa)
Conta anônima por chave: “Ative sua Conta Tô Liso.”; “Guarde sua Chave Tô Liso. Ela é necessária para acessar seus créditos em outro dispositivo.” Detalhes na superfície 30; depende de decisão de produto e implementação segura.

**SEO:** Criar conta | Tô Liso — Guarde favoritos e histórico na sua conta, se sincronização ativa.

## Critérios específicos

- [ ] Validação, campos, confirmação, erros e rotas funcionam como antes; dados não expostos.
- [ ] O Google usa o mesmo aceite de termos, callback OAuth com PKCE e destino interno seguro; o retorno de erro preserva uma ação recuperável.
- [ ] Nenhuma promessa de anonimato ou crédito no fluxo atual.
