<!-- LOVABLE:BEGIN -->

Para publicar ou atualizar **pescaoferta.com no cPanel**, use a skill [`$publicar-pescaoferta`](.agents/skills/publicar-pescaoferta/SKILL.md). Ela empacota a revisão da main, publica pelo token de API do cPanel (com o Edge como plano B), troca a versão com rollback e verifica o site. O Netlify fica só para testes sensíveis.

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

# EconomizAI | Regras para agentes de desenvolvimento

## Infraestrutura vigente

Para publicar ou atualizar **pescaoferta.com no cPanel**, basta chamar a skill [`$publicar-pescaoferta`](.agents/skills/publicar-pescaoferta/SKILL.md). Ela conduz o login no Edge, o empacotamento da revisão publicada, o upload, a troca de versão e a verificação do site.

Em 08/12/2026, o acesso de escrita do GitHub App `lovable.dev` ao
`giuliacarv/tolisoapp` foi removido: a instalação passou para repositórios
selecionados, sem este projeto. A lista de apps do repositório foi conferida
sem Lovable; não reconectar. O bloco Lovable acima permanece apenas histórico.

Por decisão explícita do usuário em 01/12/2026, não usar Lovable: Cloud, ferramentas, banco, autenticação, hospedagem, telemetria ou plugins. O bloco acima é histórico e não autoriza uso ou sincronização. Usar Supabase direto. A conta Netlify autorizada para este projeto é a equipe pessoal `giuliajcarva` (login `giuliajcarva@gmail.com`); não usar `app1@grupometha.com.br` para Netlify. Não usar outras contas sem autorização. Não fazer push para uma branch com sync antigo sem desligar o vínculo.

## Objetivo

Entregar jornadas comerciais verificáveis, sem apresentar mocks de cupons como recursos reais. Por decisão da Giulia em 08/12/2026, créditos, conquistas e resgate podem ser exibidos e funcionar na interface pública (ver seção "Créditos e resgate"). Por decisão explícita da responsável em 04/12/2026, os produtos simbólicos já existentes podem ser usados como fallback visual também na interface pública, sem avisos de demonstração ou de ausência de ofertas. Não invente nem altere produtos, preços, descontos, validade, lojas ou URLs; mantenha identificáveis no código e nos testes como dados simbólicos, sem tratá-los como fonte comercial real. Antes de editar, ler o README e o módulo afetado.

## Stack e execução

React 19, TypeScript, TanStack Start/Router/Query, Vite, Tailwind 4; gerenciador Bun (`bun.lock`). Build em `vite.config.ts` com plugins oficiais e adaptador Netlify. Não duplicar plugins nem reintroduzir pacotes Lovable/Nitro como segundo adaptador.

## Camadas e limites

- `src/domain/`: regras puras, sem dependência React ou mocks.
- `src/services/`: fronteira de acesso a dados. Use o catálogo do backend quando houver registros; se não houver uma fonte configurada ou uma consulta bem-sucedida retornar zero produtos, use apenas o conjunto simbólico de produtos já existente. Erros de backend continuam distintos e não devem ser mascarados por fallback. Cupons simbólicos permanecem fora da superfície pública.
- `src/hooks/`: orquestração; `src/components/`: apresentação; `src/routes/`: páginas.
- `src/config/business-rules.ts`: fonte única das regras de apresentação dos créditos.
- `/` renderiza `Homepage3View` (tema Solaris); não misturar temas alternativos.
- Manter o contrato tipado dos serviços para futura integração de banco.
- Não converter URLs de placeholder em links afiliados arbitrários ou renovar datas expiradas sem verificação da fonte.
- Não anunciar autenticação, validação de cupom, comparação de preços ou IA como operacionais se não forem.
- Não implementar pagamentos ou sessão real no frontend isoladamente. A compra de créditos fica desabilitada ("em breve").
- Toda ação deve mostrar requisitos ausentes, carregamento e resultado persistente. Em formulários de conta, indicar o campo inválido, preservar dados na falha e impedir envio nativo antes da hidratação; credenciais trafegam somente por POST, fora da URL.

## Créditos e resgate

Decisão da Giulia em 08/12/2026, que substitui a proibição anterior: créditos, conquistas e resgate de ofertas e cupons são permitidos na interface pública. Até existir um ledger no servidor, o saldo fica no navegador (por conta ou visitante), não tem valor financeiro e não é fonte de autoridade. Valores em `src/config/business-rules.ts`. Selos de verificação, contagens e "mais resgatado" só aparecem com dado real.

## Git e validação

Por decisão da Giulia em 09/12/2026 (substitui a regra "somente `main` e `aprovar`" e o RULES_GITHUB.md, removido):
**uma branch por tarefa/sessão + merge na `aprovar`; só a Giulia aprova o merge na `main`.**
Siga a skill `git-orchestrator` para branches, worktrees, integração e publicação.
1. Comece a partir de `origin/aprovar`, numa branch só sua: na nuvem, a `claude/...`
   que a sessão recebeu; no computador, `antigravity/<tema>`, `codex/<tema>` ou
   `claude-local/<tema>`. Nunca trabalhe na branch de outra sessão nem na `main`.
2. Uma sessão por pasta. Em paralelo, use `git worktree`.
3. Ao começar, `git status`: alteração sem commit que não é sua não se mexe; avise a Giulia.
4. Ao terminar ou parar, commit assinado (`Agente: <ferramenta>`) + push da sua
   branch + integração na `aprovar`. Nunca encerre com trabalho só no computador.
5. Conflito: `git merge origin/aprovar` na sua branch e preserve o trabalho das duas partes.
6. Merge `aprovar → main` só por PR, com aprovação da Giulia para o commit exato. Nunca
   force push, rebase de histórico publicado ou exclusão de branch sem decisão explícita.
   Deploy, migration e escrita de dados reais exigem autorização específica.
   O hook `.githooks/pre-push` bloqueia push direto na `main`: `git config core.hooksPath .githooks`.

Desenvolver correções significativas em branches e PRs. Preservar blocos Lovable no AGENTS.md e não reescrever histórico publicado. Não atualizar snapshots para esconder regressões.

Ao concluir uma alteração, conforme o ambiente permitir:

```sh
bunx tsc --noEmit
bun run lint
bunx vitest run
bun run build
bun run test:visual
```

Relatar o que foi executado, passou, falhou e não pôde ser testado. Conferir links, estados expirados, ausência de dados e responsividade quando tocar em UI.

## Prioridade atual

(1) Build e navegação estáveis; (2) fonte real de produtos/cupons com validade comprovada; (3) persistência e atualização; (4) contas/créditos somente quando justificáveis.

## Workflow compartilhado

- Fonte canônica de requisitos, status e backlog: [\_bmad-output/README.md](./_bmad-output/README.md). Não mantenha um segundo PRD ou backlog.
- Retomada: leia o índice, current-state.md e a tarefa ativa em backlog.md; carregue skills específicas só depois de identificar o tipo de trabalho.
- Use BMAD para produto e decisões; DZHNG para specs e execução verificável; a skill tolisoapp-engineering faz o roteamento.
- Mudanças significativas ficam na branch/worktree atual e passam pelos gates proporcionais. Nenhum workflow externo autoriza commit automático, push, merge, migration, alteração de dados reais, mudança de conta ou deploy.
- .agents/skills é a fonte das skills. Claude Code recebe uma cópia verificável em .claude/skills: execute bun run sync:agent-skills após atualizar skills e bun run check:agent-skills antes do handoff.
- vercel-connect é incompatível com a hospedagem escolhida; use Netlify somente quando a tarefa e a conta autorizada permitirem.

## graphify

Use Graphify autonomously whenever it materially helps with repository work: architecture questions, tracing cross-file data or control flow, unfamiliar subsystems, bugs likely to span files, and impact analysis for shared modules. Do not wait for the user to invoke `$graphify`. A simple, localized change does not need a new graph build. The optional local graph lives in `graphify-out/`.

If no graph exists and a task needs structural or cross-file analysis, build one autonomously with `graphify extract . --code-only` and `graphify cluster-only . --no-label`, then query it. This indexes code and SQL locally without a model pass. Use the installed Graphify skill's full pipeline when the task requires semantic connections across documents or media.

When the user invokes `$graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:

- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; they are not a reason to skip a useful Graphify query. If no graph exists, build one for structural work as described above. Skip Graphify only for stale or incorrect graph-output tasks, explicit user direction, or simple localized work that does not benefit from it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- Keep graphify-out/ local; it contains generated graph data and machine-specific cache files and is ignored by Git.

<!-- TOLISO_COPY_GOVERNANCE:BEGIN -->

## Governança editorial Tô Liso — obrigatória

A identidade verbal e a copy comercial aprovada são protegidas. Antes de alterar UI, SEO, mensagens, notificações, conteúdo ou qualquer texto voltado ao consumidor, leia [docs/brand/01_BRAND_VOICE.md](docs/brand/01_BRAND_VOICE.md), [02_COPYWRITING_MASTER.md](docs/brand/02_COPYWRITING_MASTER.md), [03_ICP_PSICOLOGICO.md](docs/brand/03_ICP_PSICOLOGICO.md), [04_UX_WRITING.md](docs/brand/04_UX_WRITING.md), [05_COPY_GOVERNANCE.md](docs/brand/05_COPY_GOVERNANCE.md), [06_CAMPAIGNS_SWIPE_FILE.md](docs/brand/06_CAMPAIGNS_SWIPE_FILE.md) e [07_CONVERSION_EXPERIMENTS.md](docs/brand/07_CONVERSION_EXPERIMENTS.md).

O índice de superfícies está em [docs/copywriting/00_MAPA_DE_IMPLEMENTACAO.md](docs/copywriting/00_MAPA_DE_IMPLEMENTACAO.md). Leia o `COPY.md` e `PROMPT.md` da página correspondente antes de alterar texto. Preserve a redação, hierarquia e CTAs aprovados. O copybook é um banco de hipóteses, não autorização para substituir strings de controle. Não reescreva copy por iniciativa própria em refatorações, bugs, redesigns ou otimizações. Mudança semântica depende de aprovação explícita; registre desvios e evidência.

A verdade operacional prevalece para recursos e jornadas. Por decisão editorial da responsável em 04/12/2026, não renderize estados DEMO/LIVE_EMPTY nem avisos de pré-lançamento ou ausência de ofertas. Os produtos simbólicos existentes podem ocupar a vitrine pública sem rótulos de demonstração; não acrescente ou altere dados simbólicos e não os use como prova de parceria, preço vigente ou disponibilidade real. Cupons, conta, suporte e demais capacidades devem continuar compatíveis com seu estado operacional; créditos e resgate seguem a seção "Créditos e resgate". Loading e erro continuam distintos e acessíveis, com skeleton/status e retry; não mascare erro de backend com dados simbólicos. Nunca invente prova social, urgência, parceria ou funcionalidade; não habilite recursos para satisfazer copy. Preserve avisos materiais, acessibilidade, segurança, contratos, privacidade e políticas legais. Não altere negócio, banco ou autenticação em tarefa editorial. Em conflito, preserve comportamento seguro e registre no fluxo canônico. Valide os critérios em [docs/copywriting/04_QA_E_CRITERIOS_DE_ACEITE.md](docs/copywriting/04_QA_E_CRITERIOS_DE_ACEITE.md).

<!-- TOLISO_COPY_GOVERNANCE:END -->
