# Arquitetura técnica do MVP

## Stack preservada

- UI: React 19, TypeScript, Tailwind CSS 4 e Design System Solaris.
- App/rotas: TanStack Start, TanStack Router e TanStack Query.
- Ferramentas: Vite 8, Bun e Node 22.
- Dados: Supabase independente, Auth, Postgres e RLS.
- Hospedagem escolhida: Netlify com adaptador oficial TanStack Start. Não usar Vercel, Lovable, Nitro paralelo ou outro banco/host.

## Fronteiras do código

- src/domain/: regras puras, sem React ou mocks.
- src/services/: contratos de acesso a dados. Adaptadores atuais consomem Supabase e dados demonstrativos somente quando não há backend configurado.
- src/hooks/: orquestração das ações e estados assíncronos.
- src/components/: apresentação e componentes Solaris.
- src/routes/: páginas e jornadas.
- src/config/business-rules.ts: fonte única das regras de apresentação de créditos.
- db/: schema, policies, funções e instruções; scripts/catalog-sql.ts prepara SQL editorial e não aplica alterações.

## Dados e confiança

O catálogo público usa stores, categories, products e coupons; catálogo vazio permanece vazio. O app não transforma referências de lojas/categorias em acordo comercial. A conta usa profiles, user_favorites e user_recent_views com RLS. O histórico usa funções controladas para validar identidade, disponibilidade pública e limite; leitura e exclusão pertencem ao dono.

Auth é processada por funções de servidor, PKCE/cookies HttpOnly e callback interno permitido. Segredos não entram em VITE_* nem no Git. A configuração pública local vive em arquivo ignorado, quando disponível.

## Geração de links afiliados

O editor e as configurações do catálogo usam funções TanStack Start protegidas. O registro de provedores valida origens, resolve somente encurtadores reconhecidos e converte pelo protocolo de cada marketplace. A Shopee usa a Affiliate Open API oficial. O Mercado Livre tem parametrização de teste com habilitação comercial controlada por evidência e configuração. O workspace mantém os links na oferta. Uma tabela de runtime com RLS e grants de servidor concentra configuração, auditoria e reservas. Veja o [mapa do motor](specs/ECO-P1-04-admin/affiliate-link-engine.md#arquitetura-e-persistência).

## Execução e qualidade

Vite constrói cliente e servidor para o adaptador Netlify. scripts/dev-server.ts executa Vite através do Bun; vite.config.ts ativa polling apenas na raiz histórica G:Meu Drive ou mediante ECONOMIZAI_FS_POLLING=1. Esta execução usa C:/Users/Usuário/Documents/ToLiso_Git; o caso de instabilidade do Drive não se reproduziu como condição deste workspace.

Vitest cobre tests/unit e tests/integration. Playwright cobre tests/visual com snapshots bloqueados para atualização automática. Cenários visuais usam catálogo de demonstração explicitamente isolado, salvo quando PW_LIVE_BACKEND=1 for solicitado. Build não prova jornada autenticada nem catálogo comercial.

## Agentes

AGENTS.md é a regra compartilhada; Codex e Antigravity leem .agents/skills. Claude Code recebe CLAUDE.md e uma cópia gerada em .claude/skills. Os agentes devem trabalhar na mesma branch/worktree somente quando não houver conflito de edição; tarefa paralela requer coordenação e escopo isolado. O estado/handoff é persistido em current-state.md.
