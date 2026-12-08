# PROMPT — 01 | Implementar Homepage — 12 dobras

Você atua como engenheiro sênior do Tô Liso com responsabilidade editorial. Implemente a copy de `docs/copywriting/pages/01_home/COPY.md` com fidelidade; não invente texto substituto nem altere negócio. Esta tarefa não autoriza deploy, push, merge, migration, acesso a dados reais ou alterações de segurança.

## Contexto e leitura obrigatória

Leia `AGENTS.md`, `CLAUDE.md`, fluxo `_bmad-output/README.md`, os sete arquivos de `docs/brand/`, a matriz `docs/copywriting/01_AUDITORIA_E_MATRIZ_DE_ESTADOS.md` e o QA `04_QA_E_CRITERIOS_DE_ACEITE.md` nesse mesmo diretório. Se governança não estiver instalada, execute primeiro `03_PROMPT_GOVERNANCA_AGENTES.md`. Respeite Graphify e workflow vigente. Revalide o código e o estado real; não assuma que a árvore auditada ou deploy continuam iguais.

**Alvo:** `/` | **Prioridade:** P1 · existente  
**Pontos de partida (confirmar caminhos):** src/routes/index.tsx; src/components/home3/homepage3-view.tsx; sol-hero, sol-ticker, sol-discovery, sol-offers, sol-coupons, sol-steps, sol-trust, sol-credits, sol-footer; src/data/how-it-works.ts  
**Objetivo:** Transformar pesquisa em vantagem percebida e hábito, sem forçar cadastro.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

## Instruções específicas

- Compare a composição de Homepage3View com as 12 dobras. Separe barra de benefícios do ticker de lojas; mantenha o ticker apenas se fizer sentido e com legenda verdadeira. Posicione confiança antes de créditos; implemente fecho usando componentes atuais. Crie componentes novos apenas editoriais e quando aprovados; blog/comunidade condicionados à existência de conteúdo/canais e escopo.
- Ajuste módulos compartilhados `how-it-works` e cabeçalho sem variantes públicas de demonstração/ausência. Em `SolHero`, remover aparência de prova real de HeroProof fictício sem adicionar rótulo público. Preserve busca, filtros, scroll, foco, hooks e modais.
- Siga a decisão de 04/12/2026: o fallback público pode usar somente os produtos simbólicos existentes, sem rótulos DEMO/LIVE_EMPTY/pré-lançamento/ausência. Não altere dados nem trate o fallback como prova comercial. Créditos, cupons, resgates e demais capacidades continuam sujeitos aos gates operacionais.
- Não mostrar CTA de cupom ativo se código não liberado; não transformar flags de catálogo em gate universal. Trate seções vazias sem substituir dados por mocks.
- Atualize título, descrição, OG/Twitter/JSON-LD da rota raiz conforme estado e identidade; não mudar domínio. Não alterar home2/home3 alternativos salvo o componente compartilhado necessário, registrar impacto.

Mapeie textos atuais → novos textos → estado/capacidade → componente. Use strings aprovadas, interpolação validada e regras existentes; mantenha rotas, tipos, ações, semântica, acessibilidade e segurança. Não crie ou prometa capacidade para viabilizar copy; registre bloqueios. Não substitua políticas legais nem habilite flags. Preserve design system e identidade visual vigente.

## Critérios de aceite

- [ ] 12 dobras na ordem definida na versão-alvo; gates e ocultações justificados no estado atual.
- [ ] A home mantém a composição ativa; fallback visual sem rótulo de demonstração/ausência e sem alegação comercial não comprovada.
- [ ] Busca/filtros e âncoras funcionam; layout mobile/desktop preservado.
- [ ] Cupons sem liberação, créditos e canais inativos não prometem ação; títulos e metadados coerentes.
- [ ] Nenhuma alteração de backend, autenticação ou dados para fazer a copy funcionar.

Execute validações proporcionais conforme scripts vigentes: typecheck, lint, testes, build e visual quando possível; reporte PASS/FAIL/NOT RUN e evidência de estados. Entregue arquivos alterados, diff editorial, gates confirmados, limitações, desvios e rollback. Não altere snapshots para esconder regressões. Não reescreva outras páginas fora desta tarefa.
