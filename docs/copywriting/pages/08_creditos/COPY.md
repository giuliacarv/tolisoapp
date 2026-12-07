# 08 — Créditos | Copy oficial proposta

**Rota/superfície:** `/creditos`  
**Prioridade/estado:** P1 · existente / benefício P2  
**Objetivo:** Explicar benefícios sem transformar créditos em promessa falsa ou moeda financeira.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

## Versão-alvo — apenas sistema transacional validado
**H1:** Sua participação pode valer descontos.  
**Texto:** Participe do Clube Tô Liso, acumule créditos pelas atividades disponíveis e use-os para desbloquear benefícios selecionados.  
**CTA:** Conhecer os benefícios / Ativar minha Conta Tô Liso (se fluxo ativo).

**Como funciona:** Faça check-in; Convide amigos; Use seus créditos em benefícios selecionados (somente ações habilitadas).
**Carteira:** Seus créditos · Saldo: {saldo confirmado} · Histórico de movimentações · Como ganhar · Como usar.
**Regras:** {custo configurado} créditos · {validade aprovada} · {condições de resgate}. Não publicar números de exemplo como regra.
**Confirmação:** Desbloquear {benefício} por {custo} créditos? · Saldo atual {saldo} · Saldo após resgate {saldo previsto} · Confirmar / Cancelar. Sucesso somente após backend. Se insuficiente: Faltam {quantidade} créditos para desbloquear esse benefício.

## Versão atual — simulação
**Eyebrow:** PRÉVIA DO CLUBE  
**H1:** Conheça a prévia dos créditos.  
**Texto:** Estamos preparando uma forma de recompensar a participação no Clube. Por enquanto, esta página é uma demonstração: não há saldo real, compra ou resgate de créditos.
**Simulador:** Veja como os créditos poderiam funcionar. · Escolha o que quer simular. · Resultado da simulação · Custo ilustrativo · Saldo ilustrativo. · Simular.  
**Aviso junto ao resultado:** Apenas uma demonstração. Nenhum crédito é debitado.
**CTA:** Voltar às ofertas / Pesquisar produtos, conforme catálogo.

## FAQ
- O que são créditos? Unidades internas previstas para desbloquear benefícios; na versão atual são apenas ilustrativas.
- Os créditos expiram? A regra ainda não está definida para uso real; será comunicada antes de qualquer operação, se aprovada.
- Posso comprar créditos? Não nesta versão. Não prometer data, pacote ou checkout.
- A compra do produto está incluída? Não. A compra acontece diretamente na loja responsável.
- Onde vejo meu saldo? Quando a carteira real estiver ativa, na conta. Hoje não há saldo transacional.

**SEO:** Créditos | Tô Liso — Entenda a prévia de benefícios do Clube (demo); substituir por descrição de regras vigentes apenas no lançamento do sistema.

## Critérios específicos

- [ ] Demonstração não altera saldo; nenhum botão comercial falso; números vêm de configuração ou backend.
- [ ] FAQ não promete compra, validade ou reembolso não definidos.
