# 05 — Cupom — detalhe | Copy oficial proposta

**Rota/superfície:** `/cupons/$slug`  
**Prioridade/estado:** P1 · existente  
**Objetivo:** Eliminar surpresa no uso do cupom, antes da compra.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

**H1:** {título do cupom}  
**Loja:** {loja}  
**Benefício:** {desconto informado}  
**Título de condições:** O que você precisa saber para usar esse cupom.  
**Campos:** Tipo de desconto · Valor ou percentual · Compra mínima · Produtos elegíveis · Validade · Última verificação · Status · Condições adicionais (somente dados disponíveis).

**Código liberado e válido:** “Seu cupom” + {código} + “Copiar meu cupom”. Sucesso: “Cupom copiado! Agora é só conferir as condições na loja.” CTA secundário Ir para a loja, se destino real.

**Código não liberado:** “O código ainda não está disponível por aqui. Confira as condições na loja.” CTA Consultar na loja (apenas link válido).

**Resgate com créditos real:** “Desbloquear por {custo} créditos” + confirmação com custo e saldo real antes da operação; só após validação transacional.

**Status:** Conferido em {data} / Aguardando verificação / Expirado. Não usar “funciona garantido”.  
**Expirado:** Esse cupom perdeu a validade. Confira outras oportunidades.  
**Demo:** Este cupom é um exemplo fictício. Não pode ser usado na loja. Se simulador disponível, “Simular resgate” + “Nenhum crédito real será debitado.”  
**Não encontrado:** Não encontramos esse cupom. · Voltar aos cupons.  
**Erro:** Não conseguimos carregar este cupom agora. · Tentar novamente.  
**Relacionado:** Outros cupons de {loja}.

**SEO:** {título real} | Tô Liso; meta factual, sem prometer código válido quando não liberado.

## Critérios específicos

- [ ] Não vaza código privado; não simula resgate real; sucesso somente confirmado.
- [ ] Validade, status e condições exibidos corretamente e CTA coerente.
