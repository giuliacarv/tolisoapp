# 02 — Ofertas — listagem | Copy oficial proposta

**Rota/superfície:** `/ofertas`  
**Prioridade/estado:** P1 · existente  
**Objetivo:** Converter intenção de compra em descoberta e clique qualificado.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

## Cabeçalho comercial
**Eyebrow:** GARIMPO TÔ LISO  
**H1:** Quem disse que você precisa pagar preço cheio?  
**Texto:** Explore ofertas selecionadas, confira as condições e encontre oportunidades de pagar menos pelo que você procura.  
**CTA:** Encontrar ofertas (foco na busca/lista).

**Busca:** Qual produto você está procurando? · Buscar.  
**Filtros:** Categorias · Lojas · Faixa de preço · Limpar filtros.  
**Ordenação:** Mais recentes / Maior desconto / Menor preço (somente opções implementadas e com dados consistentes).  
**Contagem:** {n} ofertas encontradas (singular/plural real; não em loading).

**Cards:** {produto}, {loja}, preço atual, referência válida e percentual quando disponíveis, “R$ {economia} a menos na compra”, “Conferido pela equipe Tô Liso em {data}”, condição de desconto, “Ver detalhes” ou “Ver oferta na loja” segundo destino, “Guardar esse achado”. Não calcular desconto por preços incomparáveis.

**Aviso:** Preços, estoque, frete e condições podem mudar na loja após a última conferência.

## Estados
| Estado | Copy e ação |
|---|---|
| Demo | Prévia dos achados · Explore produtos ilustrativos e pesquise diretamente nas lojas. Os preços não são ofertas ativas. · Pesquisar nas lojas |
| Vazio | Ainda estamos preparando os primeiros achados. · Pesquisar nas lojas |
| Sem resultados | Ainda não encontramos esse achado por aqui. Tente outro termo ou retire os filtros. · Limpar filtros |
| Erro | Não conseguimos carregar as ofertas agora. · Tentar novamente |
| Loading | Buscando os achados... |

**SEO live:** Ofertas e promoções | Tô Liso — Encontre ofertas selecionadas e confira preço, loja e condições antes de comprar.  
**SEO demo:** Pesquisa de produtos | Tô Liso — Explore uma prévia ilustrativa e consulte preços nas lojas.

## Critérios específicos

- [ ] Busca, filtros e ordenação mantêm resultado correto; estados vazios, erro e loading distintos.
- [ ] CTA abre destino correto; preço e economia condicionados; demo não parece oferta ativa.
