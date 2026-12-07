# 04 — Cupons — listagem | Copy oficial proposta

**Rota/superfície:** `/cupons`  
**Prioridade/estado:** P1 · existente  
**Objetivo:** Capturar intenção de checkout com informações aplicáveis.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

**Eyebrow:** ANTES DE FINALIZAR O CARRINHO  
**H1:** Antes de pagar, procura um cupom.  
**Texto:** Já sabe o que vai comprar? Encontre cupons por loja e confira as condições para pagar menos.  
**CTA:** Encontrar meu cupom (foco na busca).

**Busca:** Qual loja você está procurando? · Buscar.  
**Filtros:** Lojas · Tipo de desconto · Status · Limpar filtros, conforme suporte real.  
**Card:** {loja} · {desconto} · {título} · {compra mínima} · Válido até {data} (se informada) · Conferido em {data}.  
**CTA:** Ver cupom e condições; “Ver cupom” apenas código acessível; “Consultar na loja” para destino externo.  
**Nota:** Confira as regras, a validade e o valor mínimo antes de finalizar a compra.

## Variantes obrigatórias
- Código não liberado: “Confira as condições dos cupons publicados. Os códigos ainda não estão disponíveis por aqui.” Não sugerir que copiar/resgatar funciona; CTA Consultar na loja, se link real.
- Demo: “Uma prévia dos cupons” / “Os cupons desta demonstração são fictícios e não podem ser usados. Consulte as lojas para condições atuais.” CTA de consulta às lojas, não de resgate.
- Vazio: “Ainda não temos cupons publicados nesta seleção.” Ver ofertas, se disponíveis.
- Filtro vazio: “Não encontramos cupons para essa busca.” Limpar filtros.
- Erro: “Não conseguimos carregar os cupons agora.” Tentar novamente.
- Loading: “Procurando cupons...”

**SEO live:** Cupons de desconto | Tô Liso — Confira cupons publicados, validade e condições de uso. **Demo:** Prévia de cupons | Tô Liso — Exemplos ilustrativos; consulte condições nas lojas.

## Critérios específicos

- [ ] Cupons sem código não têm CTA de copiar ou resgatar; expirados claramente marcados; demo inequívoca.
- [ ] Busca, filtros, links e estados continuam funcionando.
