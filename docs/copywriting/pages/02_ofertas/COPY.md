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
**Contagem:** {n} ofertas encontradas (singular/plural, somente quando houver resultados; ocultar quando não houver correspondência).

**Cards:** {produto}, {loja}, preço atual, referência válida e percentual quando disponíveis, “R$ {economia} a menos na compra”, “Conferido pela equipe Tô Liso em {data}”, condição de desconto, “Ver detalhes” ou “Ver oferta na loja” segundo destino, “Guardar esse achado”. Não calcular desconto por preços incomparáveis.

**Aviso:** Preços, estoque, frete e condições podem mudar na loja após a última conferência.

## Estado público vigente

- **Vitrine:** quando o catálogo não estiver configurado ou uma consulta bem-sucedida não retornar produtos, usar somente os produtos simbólicos já existentes como fallback visual. Não exibir rótulo DEMO/LIVE_EMPTY, aviso de pré-lançamento ou ausência de ofertas; não criar/alterar registros nem tratar seus campos como prova de preço, disponibilidade, parceria ou condição comercial real.
- **Sem correspondência após busca/filtros:** ocultar grade, mensagem de ausência e contagem. Manter busca, filtros ativos, ação de limpar filtros e, quando houver termo, os atalhos aprovados de pesquisa nas lojas.
- **Erro:** Não conseguimos carregar as ofertas agora. · Tentar novamente. Não substituir erro por fallback.
- **Loading:** Buscando os achados... · skeleton acessível; não antecipar estado vazio.

**Atalhos externos:** Pesquisar nas lojas · Pesquisar na {loja}. Abrir somente URLs geradas pelo mecanismo existente de pesquisa externa.

**SEO:** manter o título/descrição neutros atuais da rota. Não usar metadados de prévia/demonstração nem afirmar preço, disponibilidade, parceria ou condição comercial sem evidência autorizada.

## Critérios específicos

- [ ] Busca, filtros e ordenação mantêm resultado correto; erro e loading permanecem distintos e acessíveis.
- [ ] Sem correspondência, grade, mensagem e contagem ficam ocultas; a busca externa continua disponível quando houver termo.
- [ ] Fallback usa apenas produtos já existentes, sem rótulo/aviso de demonstração ou ausência e sem novas alegações comerciais.
