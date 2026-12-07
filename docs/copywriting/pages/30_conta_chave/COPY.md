# 30 — Conta anônima e chave — futura | Copy oficial proposta

**Rota/superfície:** `/ativar-creditos e /entrar-com-chave (propostas)`  
**Prioridade/estado:** P2 · MVP documentado, conflitante com auth atual  
**Objetivo:** Preparar redação para eventual fluxo por chave, sem migrar autenticação.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

## Ativação (somente após aprovação e implementação)
**H1:** Ative sua Conta Tô Liso.  
**Texto:** Participe do Clube e acompanhe seus créditos e benefícios disponíveis.  
**CTA:** Ativar minha Conta Tô Liso.  
**Nota:** Sem cadastro tradicional, somente se arquitetura aprovada não exige dados pessoais de cadastro. Não afirmar anonimato absoluto de navegação.

## Chave gerada
**H1:** Guarde sua Chave Tô Liso.  
**Texto:** Ela é necessária para acessar seus créditos em outro dispositivo. Sua chave é secreta. Não compartilhe com ninguém.  
**Alerta:** Se perder a chave e não tiver uma sessão válida, você poderá perder o acesso à conta. A recuperação por e-mail ou telefone não está disponível neste fluxo, se essa for a regra vigente.  
**Ações:** Copiar chave / Salvar chave (se implementado de forma segura) / Continuar.  
**Sucesso:** Chave copiada. Guarde-a em local seguro.  
**Confirmação:** Entendi que preciso guardar minha chave (se exigido pelo fluxo aprovado).

## Entrar com chave
**H1:** Acesse sua Conta Tô Liso.  
**Campo:** Chave Tô Liso.  
**CTA:** Entrar.  
**Erro:** Não foi possível acessar a conta. Confira sua chave e tente novamente.  
**Loading:** Verificando acesso...  
**Link:** Ativar conta (somente fluxo existente).  
**SEO:** noindex em rotas de acesso/chave e áreas privadas.

## Regra crítica
Não implementar esta página como consequência da reestruturação de copy. A branch consultada usa e-mail/senha. A migração exige decisão do produto, segurança, estratégia de contas existentes, testes e autorização específica. Não mostrar chave em URL, logs, analytics, link de convite ou compartilhamento. Nunca inventar forma de recuperação. Não alterar cadastro atual.

## Critérios específicos

- [ ] Fluxo atual intacto; nova rota só após decisão e segurança validadas; segredo nunca exposto.
