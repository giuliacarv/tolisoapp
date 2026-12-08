# 35 — Carteira, check-in e missões | Copy oficial proposta

**Rota/superfície:** `área de conta / créditos (proposta)`  
**Prioridade/estado:** P2 · condicional  
**Objetivo:** Recompensar participação sem desviar da economia.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

**Carteira:** Seus créditos · {saldo confirmado} créditos · Histórico de movimentações.  
**Subheadline:** Acompanhe o que ganhou e onde usou seus créditos.  
**Movimentações:** Bônus inicial · Check-in · Indicação válida · Benefício desbloqueado · Ajuste (rótulos de origem conforme transação real).  
**Check-in:** Faça seu check-in. · Ganhe {recompensa configurada} créditos, se elegível. · Fazer check-in.  
**Sucesso:** Check-in feito! Seus créditos chegaram.  
**Já realizado:** Você já fez seu check-in neste período.  
**Missões:** Pequenas ações, novas possibilidades de economizar. · {missão real} · {recompensa} · {condições} · Ver missão.  
**Resgates:** Benefícios disponíveis · {custo} créditos · Desbloquear benefício.  
**Confirmação:** Usar {custo} créditos para desbloquear {benefício}? · Confirmar / Cancelar.  
**Sucesso:** Benefício desbloqueado (somente confirmação real).  
**Saldo insuficiente:** Faltam {quantidade} créditos para desbloquear esse benefício.  
**Erro:** Não conseguimos concluir agora. Seu saldo será exibido conforme o registro do sistema. · Tentar novamente, se seguro contra duplicidade.  
**Vazio:** Nenhuma movimentação registrada. / Nenhum benefício disponível no momento.  
**Inativo:** ocultar funcionalidade real. Se simulador mantido, usar copy demo da página Créditos.

Não usar “dinheiro”, “cashback” ou “saque” como sinônimo de crédito. Não inventar quantidade, prazo, regra ou recompensa; nunca atualizar saldo apenas no frontend.

## Critérios específicos

- [ ] Saldo e eventos confirmados; nenhum crédito fictício, nenhuma regra hardcoded ou transação nova sem escopo.
