# PROMPT — 21 | Implementar Componentes globais, navegação e SEO

Você atua como engenheiro sênior do Tô Liso com responsabilidade editorial. Implemente a copy de `docs/copywriting/pages/21_global/COPY.md` com fidelidade; não invente texto substituto nem altere negócio. Esta tarefa não autoriza deploy, push, merge, migration, acesso a dados reais ou alterações de segurança.

## Contexto e leitura obrigatória

Leia `AGENTS.md`, `CLAUDE.md`, fluxo `_bmad-output/README.md`, os sete arquivos de `docs/brand/`, a matriz `docs/copywriting/01_AUDITORIA_E_MATRIZ_DE_ESTADOS.md` e o QA `04_QA_E_CRITERIOS_DE_ACEITE.md` nesse mesmo diretório. Se governança não estiver instalada, execute primeiro `03_PROMPT_GOVERNANCA_AGENTES.md`. Respeite Graphify e workflow vigente. Revalide o código e o estado real; não assuma que a árvore auditada ou deploy continuam iguais.

**Alvo:** `header/footer/cards/modais/404` | **Prioridade:** P0 · existente  
**Pontos de partida (confirmar caminhos):** src/components/home3/sol-header.tsx; sol-footer.tsx; sol-ticker.tsx; sol-product-card.tsx; sol-coupon-card.tsx; sol-empty-state.tsx; retailer-search-links.tsx; src/components/home/*; src/routes/__root.tsx; src/config/site.ts  
**Objetivo:** Consolidar identidade em toda a aplicação e preservar contratos compartilhados.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

## Instruções específicas

- Faça inventário de strings públicas e compartilhadas; proponha centralização tipada sem duplicar fonte de dados. Defina allowlist de nomes internos/legais e mantenha links reais.
- Atualize marca pública e navegação, sem misturar temas alternativos. Preserve menus mobile/desktop, foco, auth, modais, aria, IDs e rotas.
- Valide todos os consumidores de componentes compartilhados, inclusive home e catálogo. Não substituir imagem OG por caminho inexistente; se asset ainda tem legado, registrar bloqueio e preparar revisão visual autorizada.

Mapeie textos atuais → novos textos → estado/capacidade → componente. Use strings exatas, interpolação validada e regras já existentes; mantenha rotas, tipos, ações, semântica, acessibilidade e segurança. Não force a versão LIVE_READY em demo. Se a dependência não estiver disponível ou a rota nova não tiver aprovação de escopo, não implemente o recurso; registre bloqueio e prepare somente documentação. Não substituir políticas legais nem habilitar flags. Preserve design system e identidade visual vigente.

## Critérios de aceite

- [ ] Sem nome legado público inadvertido; sem links fictícios; meta e noindex coerentes.
- [ ] Modais e cards seguem estados reais; navegação responsiva e acessível; sem alteração de entidades jurídicas/infra.

Execute validações proporcionais conforme scripts vigentes: typecheck, lint, testes, build e visual quando possível; reporte PASS/FAIL/NOT RUN e evidência de estados. Entregue arquivos alterados, diff editorial, gates confirmados, limitações, desvios e rollback. Não altere snapshots para esconder regressões. Não reescreva outras páginas fora desta tarefa.
