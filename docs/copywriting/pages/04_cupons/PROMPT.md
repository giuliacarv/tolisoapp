# PROMPT — 04 | Implementar Cupons — listagem

Você atua como engenheiro sênior do Tô Liso com responsabilidade editorial. Implemente a copy de `docs/copywriting/pages/04_cupons/COPY.md` com fidelidade; não invente texto substituto nem altere negócio. Esta tarefa não autoriza deploy, push, merge, migration, acesso a dados reais ou alterações de segurança.

## Contexto e leitura obrigatória

Leia `AGENTS.md`, `CLAUDE.md`, fluxo `_bmad-output/README.md`, os sete arquivos de `docs/brand/`, a matriz `docs/copywriting/01_AUDITORIA_E_MATRIZ_DE_ESTADOS.md` e o QA `04_QA_E_CRITERIOS_DE_ACEITE.md` nesse mesmo diretório. Se governança não estiver instalada, execute primeiro `03_PROMPT_GOVERNANCA_AGENTES.md`. Respeite Graphify e workflow vigente. Revalide o código e o estado real; não assuma que a árvore auditada ou deploy continuam iguais.

**Alvo:** `/cupons` | **Prioridade:** P1 · existente  
**Pontos de partida (confirmar caminhos):** src/routes/cupons.index.tsx; src/components/coupons/; sol-coupons.tsx; sol-coupon-card.tsx  
**Objetivo:** Capturar intenção de checkout com informações aplicáveis.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

## Instruções específicas

- Preserve filtros, busca, ordenação e regras de status de cupom; aplique gate independente de catálogo e código liberado.
- Revisar cartões e links externos, não liberar código mascarado nem alterar regras de resgate.
- Não exiba cupons simbólicos nem estados públicos DEMO/LIVE_EMPTY, pré-lançamento ou ausência. Sem itens elegíveis, oculte grade, mensagem e contagem e mantenha os atalhos externos reais das lojas; erro e loading continuam distintos.

Mapeie textos atuais → novos textos → estado/capacidade → componente. Use strings aprovadas, interpolação validada e regras existentes; mantenha rotas, tipos, ações, semântica, acessibilidade e segurança. Não crie capacidade para viabilizar copy, alterar regras de resgate ou substituir políticas legais; registre bloqueios e preserve o design system.

## Critérios de aceite

- [ ] Cupons sem código não têm CTA de copiar ou resgatar; expirados claramente marcados; dados simbólicos não aparecem.
- [ ] Busca, filtros e atalhos externos funcionam; sem itens elegíveis, grade/mensagem/contagem ficam ocultas.
- [ ] Erro e loading continuam distintos e acessíveis.

Execute validações proporcionais conforme scripts vigentes: typecheck, lint, testes, build e visual quando possível; reporte PASS/FAIL/NOT RUN e evidência de estados. Entregue arquivos alterados, diff editorial, gates confirmados, limitações, desvios e rollback. Não altere snapshots para esconder regressões. Não reescreva outras páginas fora desta tarefa.
