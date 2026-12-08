# 03 — Oferta — detalhe | Copy oficial proposta

**Rota/superfície:** `/ofertas/$slug`  
**Prioridade/estado:** P1 · existente  
**Objetivo:** Reduzir dúvida imediatamente antes de sair para a loja.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

## Bloco principal
**Breadcrumb:** Ofertas / {categoria} / {produto} (apenas links existentes).  
**H1:** {produto}  
**Loja:** Disponível em {loja} (somente disponibilidade registrada; senão “Loja: {loja}”).  
**Preço:** {preço atual} · De {referência válida} · {percentual} OFF · R$ {economia} a menos na compra.  
**Condição:** {condição de preço/pagamento/cupom}, se aplicável.  
**CTA primário:** Ver oferta na loja.  
**CTA secundário:** Guardar esse achado.  
**Compartilhar:** Compartilhar esse achado.

## Prova e condições
**Título:** O que você precisa saber antes de comprar.  
**Rótulos:** Loja responsável · Preço conferido · Última verificação · Validade · Condições · Cupom relacionado (se existente).  
**Status:** Conferido pela equipe Tô Liso em {data}, se comprovado.  
**Aviso:** O preço pode ter mudado desde a última conferência. Confira frete, estoque e condições na loja. A compra, o pagamento e a entrega acontecem na loja responsável.

**Disclosure, somente link afiliado real:** Podemos receber uma comissão por compras elegíveis feitas por este link, sem custo adicional para você.

## Conteúdo e descoberta
**Título:** Sobre esse achado.  
Descrição factual do produto/oferta, sem inventar características.  
**Relacionadas:** Outras oportunidades em {categoria}. · Ver outras ofertas.

## Estados especiais
- Fallback visual: produtos simbólicos já existentes podem aparecer sem rótulo de demonstração. Não tratar seus campos como prova de preço, disponibilidade, parceria ou condição comercial atual; manter a ação externa condicionada à validade do registro e do destino.
- Expirada: “Essa oportunidade já passou. Bora encontrar outra?” CTA Ver outras ofertas.
- Indisponível: “Essa oferta não está disponível no momento.” CTA Ver outras ofertas.
- Não encontrada: “Não encontramos esse achado.” CTA Voltar às ofertas.
- Link ausente: “Link da loja indisponível.” sem CTA externo.
- Falha: “Não conseguimos carregar este achado agora.” Tentar novamente.
- Loading: “Buscando os detalhes do achado...”

**SEO:** {produto} | Tô Liso (se dado real); descrição factual da oferta, sem garantia de disponibilidade. Não inserir schema Offer com mock ou dado inválido.

## Critérios específicos

- [ ] Status, data, moeda e condição seguem os dados disponíveis; ausência de referência omite desconto e o fallback não recebe rótulo nem alegação comercial real.
- [ ] Links válidos, favoritos e compartilhamento mantidos; expiração e erro tratados.
