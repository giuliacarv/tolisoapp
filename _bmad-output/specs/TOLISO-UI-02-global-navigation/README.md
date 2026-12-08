# TOLISO-UI-02 — Navegação pública global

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
3. A busca aceita `q` e filtros por categoria em `/ofertas`, preservando catálogo, loading, erro e filtros existentes. Não exibe autocomplete, histórico, lojas/cupom agrupados ou sugestões estáticas sem uma fonte real.
4. “Achados guardados” é uma gaveta sobre `useFavorites()`. Remoção chama a mesma ação existente; produtos sem validade/indisponíveis não recebem CTA de loja. O detalhe existente continua responsável pelo fluxo de afiliados. Não se calcula economia potencial.
5. A aba de cupons, quando há sessão, usa `useAccountTools()` e `couponQueries.list()`. Não mostra código de cupom nem simula resgate.
6. O header não exibe alertas, carrinho de checkout, créditos ou resgates. A quarta ação móvel é Favoritos, que aponta para `/favoritos`; destinos ausentes como Blog e Comunidade não são criados.
7. A navegação local da conta continua; marcas duplicadas do shell são removidas quando o header global está presente.
8. As dimensões de teste exigidas são 360, 390, 768, 1024, 1440 e 1920 px; a suíte de extremos existente também cobre 280/1920 px.

## Critérios de aceite

- [ ] Um único header em páginas públicas, Auth e `/minha-conta`; nenhuma alteração visual em `/admin`.
- [ ] Busca global encaminha o termo para o filtro real de `/ofertas`.
- [ ] Contador e gaveta derivam da fonte existente de favoritos; cupons salvos usam o hook existente.
- [ ] Sem CTA de resgate, saldo, alerta, oferta ou preço inventado.
- [ ] Categoria, favoritos e busca têm estados acessíveis; drawer fecha com Escape e devolve o foco.
- [ ] Barra móvel respeita safe area, acesso por teclado e conteúdo sem sobreposição nas larguras listadas.
- [ ] TypeScript, lint, Vitest, build e suíte visual aplicável executados; Graphify atualizado.
- [ ] Arquitetura global registrada em `_bmad-output/architecture.md` e evidências em `current-state.md`.

## Status

EM IMPLEMENTAÇÃO. A auditoria foi concluída antes da primeira edição. Próximo passo: unificar o header no root, conectar busca/favoritos pelas fontes acima e validar visualmente sem autenticação real nem escrita remota.
