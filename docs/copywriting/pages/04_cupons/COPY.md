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

## Estados operacionais
- Código não liberado em registro elegível: “Confira as condições dos cupons publicados. Os códigos ainda não estão disponíveis por aqui.” Não sugerir que copiar/resgatar funciona; CTA Consultar na loja, se link real.
- Lista sem cupons elegíveis, com ou sem filtros: não renderizar grade vazia, mensagem de ausência ou contagem. Manter os atalhos existentes de promoção direta nas lojas e os filtros/busca; não usar dados simbólicos de cupom.
- Erro: “Não conseguimos carregar os cupons agora.” Tentar novamente. Não substituir erro por estado vazio ou conteúdo simbólico.
- Loading: “Procurando cupons...” com skeleton acessível.

**Atalhos da loja quando não há itens elegíveis:** Ver promoções na Amazon · Ver ofertas no Mercado Livre. “As lojas podem exibir promoções sem cupom. Confirme preço, validade e condições diretamente nelas.”

**SEO:** Pesquisa de cupons e promoções | Tô Liso — Acesse páginas públicas das lojas para pesquisar cupons, promoções e condições de compra.

## Critérios específicos

- [ ] Cupons sem código não têm CTA de copiar ou resgatar; expirados claramente marcados; dados simbólicos não são exibidos.
- [ ] Sem itens elegíveis, grade/mensagem/contagem ficam ocultas; atalhos externos e filtros continuam disponíveis.
- [ ] Erro e loading são acessíveis e permanecem distintos.
