# 10 — Entrar | Copy oficial proposta

**Rota/superfície:** `/entrar`  
**Prioridade/estado:** P1 · existente  
**Objetivo:** Acesso claro e seguro, com pouco ruído comercial.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

**H1:** Bem-vindo de volta.  
**Texto:** Entre na sua conta para acessar seus favoritos, perfil e histórico.  
**Campos:** E-mail · Senha.  
**CTA:** Entrar.  
**Links:** Esqueci minha senha · Criar minha conta · Confirmar e-mail, conforme fluxo.  
**Ações acessíveis:** Mostrar senha / Ocultar senha.

**Acesso com Google:** Continuar com Google. Antes do redirecionamento, exigir o mesmo aceite de termos e privacidade usado no cadastro, porque o provedor pode criar uma conta nova.  
**Erro no Google:** Não foi possível entrar com o Google. Tente novamente.

**Erro:** Não foi possível entrar. Confira os dados ou tente novamente. Usar mensagem neutra conforme retorno, sem revelar existência de conta.  
**Confirmação pendente:** Siga as instruções de confirmação do seu e-mail (somente quando permitido pelo fluxo seguro).  
**Loading:** Entrando...  
**Sessão expirada:** Sua sessão terminou. Entre novamente para continuar.

**SEO:** Entrar | Tô Liso. Preserve robots/noindex vigente.

## Critérios específicos

- [ ] Login, erro, sessão expirada, confirmação e loading preservados; sem exposição de credenciais.
- [ ] O Google usa POST, PKCE, callback com destino interno seguro e aceite de termos; e-mail/senha continuam disponíveis.
