# Auditoria e matriz de estados | 03/12/2026

> Registro histórico. A decisão editorial de 04/12/2026, consolidada em `02_COPYWRITING_MASTER.md` e `04_QA_E_CRITERIOS_DE_ACEITE.md`, substitui os estados DEMO/LIVE_EMPTY e avisos de ausência para a vitrine pública de produtos. As variantes abaixo documentam a auditoria anterior e não são instruções vigentes para a interface.

## Evidência e limites

Fonte: branch `main` consultada via GitHub (rotas/componentes listados no mapa); documentação fornecida: Harness 01, Visão estratégica 02, Legado 03 (histórico, não regras vigentes), Arquitetura 05, Admin 06, MVP V1 e Upgrades. A revisão anterior da conversa é base editorial aprovada. Deploy Netlify não confirmado; não presumir que seu bundle corresponde à main. Nenhum teste de operação real foi executado nesta entrega.

| Texto / área encontrada | Diagnóstico | Destino |
|---|---|---|
| “Pesquise produtos. Confira direto na loja.” / “Pesquise primeiro. Compare na loja.” | Descreve tarefa; benefício ausente | Hero por estado |
| “Catálogo público” | Vocabulário técnico | Marca, ofertas, prévia |
| “Consulte o catálogo publicado e confirme preço, disponibilidade e condições na loja responsável.” | Instrução operacional como proposta de valor | Aviso perto da oferta; hero emocional |
| “Transparência é parte do produto” | Abstração | Tem promoção que só é boa pra quem vende. |
| “Como pesquisar produtos” | Tarefa sem mecanismo | A gente garimpa. Você escolhe. Seu bolso agradece. |
| “Escolha por onde começar” | Categoria sem desejo | Tem desconto pra quase tudo que você quer. (somente cobertura real suficiente) |
| “Um saldo simples, sem assinatura escondida” | Objeção negativa e crédito demo | Prévia de créditos / bloco real condicionado |
| “Monetização futura” | Informação operacional | Disclosure em Afiliados; fora do hero |
| “Fonte identificada” | Linguagem de sistema | Saiba onde você está comprando |
| pescaoferta.com em SEO/header/footer | Marca legada pública | Tô Liso, após conferir ativos e identidade jurídica |

Arquivos observados: `src/routes/index.tsx`, `src/components/home3/homepage3-view.tsx`, `sol-hero.tsx`, `sol-discovery.tsx`, `sol-offers.tsx`, `sol-coupons.tsx`, `sol-steps.tsx`, `sol-credits.tsx`, `sol-trust.tsx`, `sol-header.tsx`, `sol-footer.tsx`, `sol-ticker.tsx`; `src/data/how-it-works.ts`; `src/services/live-catalog-source.ts`; rotas de catálogo, conta, suporte e políticas.

## Matriz operacional — nunca usar uma única flag para tudo

| Capacidade | Evidência observada no código | Gate para copy comercial | Fallback obrigatório |
|---|---|---|---|
| Catálogo | `hasLiveCatalog()` verifica configuração; sem configuração, mock | Fonte conectada + consulta OK + itens elegíveis publicados | Demo explícita ou catálogo vazio; busca externa honesta |
| Curadoria | Código declara revisão recente e aprovação; janela citada de 7 dias | Registro real, status válido e regra atual confirmada | “Aguardando verificação” / sem selo |
| Preço | Mock exibe preços ilustrativos; loja controla dados | Preço de referência e atual comparáveis, condição/data válidas | Sem desconto/economia calculados; aviso |
| Cupom | Catálogo live mostra status, mas código não liberado | Código liberado por backend + estado válido; ação implementada | “Ver cupom e condições” ou “Consultar na loja”, se link |
| Créditos | `SolCredits` oculto em live; demo sem transação; `/creditos` simula | Ledger, resgate, regras, validação do backend e aprovação | Ocultar dobra comercial; simulação rotulada se mantida |
| Afiliados | Atalhos de busca não afiliados | Programa, link e disclosure confirmados | Não dizer comissão ativa ou parceria |
| Comunidade | Rodapé informa redes inativas | Canal oficial ativo, URL verificada, autorização de divulgação | Ocultar botão e seção comercial; pré-lançamento quando útil |
| Blog | Nenhuma rota de blog encontrada na árvore consultada | Rota e conteúdo real publicado, aprovação do escopo | Não exibir card/artigo clicável fictício |
| Conta | E-mail/senha e confirmação no código; MVP propõe chave | Fluxo vigente testado, segurança e entrega validadas | Não anunciar chave/anônima nem recuperação inexistente |
| Favoritos/histórico | Visitante local; sincronização autenticada descrita | Testar persistência/sessão/importação | Explicar escopo local; não prometer sync se falhar |
| Suporte | Formulário de contato demo sem envio | Canal ou backend de envio real + política operacional | Aviso e CTA para ajuda, sem coletar dados reais |
| Comparação/alertas/IA | Não comprovados; upgrades futuros | Implementação aprovada e testada | Não anunciar como disponíveis |

## Estados

- DEMO: marca visível + rótulo perto dos exemplos; remover desconto fictício do papel de prova, não converter exemplo em oferta; nenhuma cópia ou resgate real.
- LIVE_EMPTY: serviço configurado e consulta bem-sucedida, porém sem itens elegíveis. Não usar hero que afirme cobertura ou volume; mensagem de preparação e busca externa real.
- LIVE_READY: mostrar apenas recursos cujos gates passaram. Se cupom/crédito/canal indisponível, seção oculta ou alternativa indicada; não vender tudo como pacote.
- ERROR: conexão/serviço falhou; informar e permitir retry; não afirmar que catálogo está vazio. Não cair silenciosamente em mocks.
- LOADING: skeleton acessível e texto neutro; não mostrar contagem zero nem estado vazio prematuramente.

## Conflitos a preservar e reportar

O MVP documenta conta anônima por chave e créditos configuráveis; o código consultado possui conta com e-mail e senha, favoritos e histórico, créditos demonstrativos. Compra de créditos, comparador, alertas, IA WhatsApp, extensão, app nativo, contribuição e rankings são upgrades ou dependem de decisão. Não migrar autenticação, não ativar pagamentos, não gerar créditos fictícios. O roadmap editorial prevê dobras e páginas de blog, comunidade, indicação e categorias; capacidade e escopo devem ser confirmados antes de implementar rotas novas.
