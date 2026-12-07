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
**Sem resultados:** Ainda não encontramos esse achado por aqui. Tente outro termo ou pesquise diretamente nas lojas.  
**Fallback:** Pesquisar diretamente nas lojas. · Ver resultados em {loja}.  
**Demo:** Estes resultados são ilustrativos. Confira preço e disponibilidade diretamente nas lojas.  
**Erro:** Não conseguimos concluir a busca agora. · Tentar novamente.  
**Loading:** Buscando os achados...  
**Nota:** Os atalhos abrem a pesquisa pública das lojas; não comparam preços automaticamente. Não afirmar menor preço universal.  
**SEO:** Busca | Tô Liso, respeitando política de indexação de resultados.

## Critérios específicos

- [ ] Busca real e fallback funcionam; erro difere de vazio; sem comparação inventada.
