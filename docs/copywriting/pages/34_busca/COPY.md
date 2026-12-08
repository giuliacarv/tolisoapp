# 34 — Busca — resultados e fallback | Copy oficial proposta

**Rota/superfície:** `busca na home / filtros em /ofertas (rota própria proposta)`  
**Prioridade/estado:** P1 · existente / rota P2  
**Objetivo:** Diminuir esforço de pesquisa sem prometer comparação automática.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

**H1 (rota própria, se aprovada):** Encontre seu próximo achado.  
**Campo:** Qual produto você está procurando?  
**Label:** Buscar produto ou loja.  
**CTA:** Buscar.  
**Resultado:** Resultados para “{termo}” · {n} ofertas encontradas (só após sucesso).  
**Filtro:** Limpar filtros.  
**Sem correspondência:** ocultar resultados, mensagem de ausência e contagem; manter a busca, os filtros ativos, a ação de limpar filtros e os links externos quando houver termo.

**Pesquisa externa:** Pesquisar diretamente nas lojas. · Ver resultados em {loja}.

**Fallback público:** utilizar apenas produtos simbólicos já existentes quando aplicável, sem rótulos de demonstração/ausência e sem alegar preço ou disponibilidade real.
**Erro:** Não conseguimos concluir a busca agora. · Tentar novamente.  
**Loading:** Buscando os achados...  
**Nota:** Os atalhos abrem a pesquisa pública das lojas; não comparam preços automaticamente. Não afirmar menor preço universal.  
**SEO:** Busca | Tô Liso, respeitando política de indexação de resultados.

## Critérios específicos

- [ ] Busca e fallback visual funcionam; erro difere de loading; sem comparação ou estado de ausência inventado.
