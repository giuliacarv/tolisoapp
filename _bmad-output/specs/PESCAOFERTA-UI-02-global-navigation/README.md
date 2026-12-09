# PESCAOFERTA-UI-02 — Navegação pública global

## Objetivo

Unificar a navegação do produto no root visual do TanStack Router e manter a sessão e os fluxos atuais da conta. Este spec referencia o requisito fornecido pela responsável nesta tarefa; `_bmad-output/README.md` e `backlog.md` continuam sendo as fontes canônicas de contexto e status.

## Auditoria arquitetural

- `src/routes/__root.tsx` fornece `QueryClientProvider`, `AccountCache`, conteúdo via `Outlet`, toaster, preferências de cookies e o alternador de tema já existente. `/admin` é reconhecido pelo root e precisa permanecer fora da navegação pública.
- As páginas Solaris usam `SolPageShell`/`SolHeader`; `AuthShell` também monta `SolHeader`. `/minha-conta` usa `SolPageShell` sem header/footer, preserva uma navegação local própria e repete a marca na sidebar e no topo móvel.
- A conta é protegida por `getAccount()` e redireciona visitantes para `/entrar`, preservando o destino. Nenhuma regra de autenticação precisa mudar.
- `useFavorites()` combina itens locais de visitantes, produtos publicados da conta e preferências locais por conta para produtos simbólicos. `productQueries.byIds()` resolve os itens salvos. A rota de detalhes de produto já contém a jornada de saída/afiliado.
- `useAccountTools(userId)` mantém metas de preço, cupons guardados, listas e interesses localmente por conta. `couponQueries.list()` lê cupons elegíveis e `getCouponStatus()` identifica validade; não há estado de cupons para visitantes.
- `useRecentlyViewed()` e `useAccountTools()` mostram que histórico e metas de preço existem; isso não significa central de notificações. Não há entrega de alertas, crédito transacional ou resgate operacional.
- A busca pública usa a lista do catálogo e os filtros puros de `useCatalog()` em `/ofertas`; a Home tem sua própria busca e atalhos externos. As sugestões da Home são estáticas, sem fonte de frequência, e não são autocomplete global. Não há índice único para agrupar produtos, cupons, lojas e categorias.
- Rotas públicas de interface: `/`, `/ofertas`, `/ofertas/$slug`, `/cupons`, `/cupons/$slug`, `/favoritos`, `/ajuda`, `/como-funciona`, `/contato`, `/afiliados`, `/cookies`, `/privacidade`, `/termos` e `/design-system`. Rotas de conta/Auth: `/minha-conta`, `/entrar`, `/criar-conta`, `/confirmar-email`, `/recuperar-senha`, `/redefinir-senha` e `/auth/callback`. `/homepage2` e `/homepage3` são aliases que redirecionam para `/`. `/admin/*`, endpoints de mídia e `/sitemap.xml` não são páginas de navegação pública.
- Solaris usa `src/styles.css`, DM Sans e Space Grotesk. `lucide-react`, `Sheet`, `Dialog`, tokens e componentes existentes atendem ícones e sobreposições; nenhuma dependência nova é necessária.

## Decisões e invariantes

1. O root renderiza um único header nas páginas visuais elegíveis, antes do `Outlet`, e a barra inferior apenas no mobile. Layouts de página deixam de renderizar outro header. `/admin/*` continua inalterado.
2. Não há faixa de campanha: nenhuma comunicação atual com estado/validade ativos foi identificada. O header fica sticky e reduz sua altura depois do scroll.
3. A busca global envia `q` para `/ofertas`, que preserva catálogo, loading, erro e filtros existentes. O menu de categorias consulta o catálogo e envia o rótulo existente pelo mesmo filtro textual. Não exibe autocomplete, histórico, lojas/cupons agrupados ou sugestões estáticas sem uma fonte real.
4. “Achados guardados” é uma gaveta sobre `useFavorites()`. Remoção chama a mesma ação existente; produtos sem validade/indisponíveis não recebem CTA de loja. O detalhe existente continua responsável pelo fluxo de afiliados. Não se calcula economia potencial.
5. A aba de cupons, quando há sessão, usa `useAccountTools()` e `couponQueries.list()`. Não mostra código de cupom nem simula resgate.
6. O header não exibe alertas, carrinho de checkout, créditos ou resgates. A quarta ação móvel é Favoritos, que aponta para `/favoritos`; destinos ausentes como Blog e Comunidade não são criados.
7. A navegação local da conta continua; marcas duplicadas do shell são removidas quando o header global está presente.
8. As dimensões de teste exigidas são 360, 390, 768, 1024, 1440 e 1920 px; a suíte de extremos existente também cobre 280/1920 px.

## Critérios de aceite

- [x] Header único nas rotas públicas/Auth verificadas e ausência do header público em `/admin/login`; o root cobre `/minha-conta`, que redireciona sem sessão.
- [x] Busca global encaminha o termo para o filtro real de `/ofertas`; categoria abre links carregados do catálogo.
- [x] Contador e gaveta derivam da fonte existente de favoritos; cupons salvos usam o hook existente.
- [x] Sem CTA de resgate, saldo, alerta ou disponibilidade inventados; itens expirados/indisponíveis não ganham CTA de loja.
- [x] Categoria, favoritos e busca têm controles acessíveis; menu móvel fecha com Escape e devolve o foco.
- [x] Barra móvel respeita safe area e não gera overflow em 360/390/768/1024/1440/1920 px; checks extremos também passaram em 280/1920 px.
- [ ] Todos os gates globais passaram. TypeScript e build passaram; lint global e Vitest têm falhas preexistentes documentadas. A suíte visual completa teve 193/222 antes de corrigir seletores antigos; 36 testes direcionados e 2 checks de screenshot passaram após os ajustes. Graphify foi atualizado.
- [x] Arquitetura global registrada em `_bmad-output/architecture.md` e evidências em `current-state.md`.

## Status

IMPLEMENTADA LOCAL em 08/12/2026. Header, busca, categorias, favoritos, navegação móvel e integração dos shells foram unificados sem sessão autenticada ou escrita remota. Não há rotas para Lojas, Blog e Comunidade, nem fonte operacional para alertas, resgates ou busca agrupada; esses itens foram omitidos.

## Validação local — 08/12/2026

- `bunx tsc --noEmit`: passou.
- `bun run build`: passou para cliente e servidor Netlify; aviso informativo `PLUGIN_TIMINGS`.
- ESLint direcionado aos arquivos alterados: passou. `bun run lint` global falhou somente por 18 violações Prettier no arquivo existente `_privado/check-home-cards.mjs`, fora do escopo.
- `bunx vitest run`: 43/44 arquivos e 277/278 testes passaram. A falha em `tests/unit/admin-login-auth.test.ts` espera uma URL `economizai-i6yg.netlify.app` fixada, mas o processo configurado usa `http://127.0.0.1:8099`; não foi alterada.
- Primeira execução de `bun run test:visual`: 193/222 passaram; as falhas eram escopo dos formulários/buscas após a adição do formulário global, uma expectativa redundante de `tabindex`, seletor de status expirado e duas baselines impactadas pelo novo header.
- Após ajustar os seletores aos formulários de `main` e revisar os diffs: testes afetados passaram 36/36 em desktop/mobile. Os snapshots `home-xs-280.png` e `home-wide-1920.png` foram atualizados após inspeção visual. Não foi repetida a suíte completa após esses ajustes.
- Teste do header global no lote visual: rotas públicas/Auth, busca, categorias, favoritos, overflow e compactação passaram; menu Escape móvel passou com foco restaurado. `/minha-conta` autenticado não foi exercitado porque depende de sessão controlada.
- `graphify update .`: passou. Nenhuma dependência, copy comercial, dado de produto, migration ou registro remoto mudou.
