# 24 — Histórico | Copy oficial proposta

**Rota/superfície:** `/historico (proposta) / Minha conta existente`  
**Prioridade/estado:** P2 · nova rota condicional  
**Objetivo:** Reencontrar achados, com controle do usuário.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

**H1:** Aquele achado que você viu e quase deixou escapar.  
**Texto:** Relembre os produtos que você consultou e decida quando fizer sentido voltar a eles.  
**CTA:** Rever produtos.  
**Lista:** Vistos recentemente · {produto} · Ver detalhes · Remover (se suportado).  
**Visitante:** O histórico fica neste dispositivo, conforme recurso atual.  
**Conta:** Produtos vistos enquanto conectado podem sincronizar, se persistência comprovada.  
**Limpar:** Limpar histórico. · “Limpar os produtos vistos deste histórico?” · Limpar / Cancelar.  
**Vazio:** Você ainda não viu nenhum achado por aqui. · Explorar ofertas.  
**Item ausente:** Este produto não está disponível no catálogo atual.  
**Erro:** Não conseguimos carregar seu histórico. · Tentar novamente.  
**SEO:** Histórico | Tô Liso; noindex para área pessoal.

## Critérios específicos

- [ ] Escopo local/conta explicado, remoção e privacidade preservadas, noindex.
