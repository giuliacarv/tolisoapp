# 01 — Visão geral e lista operacional

Status: planejada, não executada. Contratos globais e gates: [plano](../README.md).

Contrato: owner/editor consultam o catálogo editorial com estados verdadeiros, navegação Solaris e filtros recuperáveis.

Fronteira: `listAdminOffers` e `getAdminOverview`, paginação estável por cursor (25 itens), contagens calculadas no servidor e o mesmo predicado de elegibilidade usado nas linhas. Nenhum KPI de vendas/cliques inventado. Rotas `/admin`, `/admin/produtos`, `/admin/atividade`; páginas futuras só entram no menu quando disponíveis.

Entrega revisável: home operacional e listagem conectadas ao banco isolado. Filtros: texto, loja, categoria, publicado/rascunho/pausado/arquivado e motivo de inelegibilidade. Exibir zero reais quando vazio. Login ausente leva a entrar; consumidor recebe acesso negado; privado nunca entra em cache compartilhado.

Verificação: paginação sem duplicar/pular itens sob ordenação estável, filtros preservados ao voltar, contagens coerentes com o relógio de servidor, erro de conexão distinguível de vazio; sem vazamento no loader/HTML. Capturas 1440, 768 e 390px; examinar 280px e 1920px; teclado/foco e sessão expirada. Comparar identidade com Solaris existente via compare-screenshots; executar screenshot-critique como último gate visual e guardar evidências na feature.

Delegado: espaçamentos e ícones da biblioteca existente. Mantêm-se verdes vitrine pública e /minha-conta. Feedback que muda a fatia: densidade de trabalho e campos mais usados, sem mudar autorização.
