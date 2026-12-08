# PROMPT — 35 | Implementar Carteira, check-in e missões

Você atua como engenheiro sênior do Tô Liso com responsabilidade editorial. Implemente a copy de `docs/copywriting/pages/35_carteira_checkin_missoes/COPY.md` com fidelidade; não invente texto substituto nem altere negócio. Esta tarefa não autoriza deploy, push, merge, migration, acesso a dados reais ou alterações de segurança.

## Contexto e leitura obrigatória

Leia `AGENTS.md`, `CLAUDE.md`, fluxo `_bmad-output/README.md`, os sete arquivos de `docs/brand/`, a matriz `docs/copywriting/01_AUDITORIA_E_MATRIZ_DE_ESTADOS.md` e o QA `04_QA_E_CRITERIOS_DE_ACEITE.md` nesse mesmo diretório. Se governança não estiver instalada, execute primeiro `03_PROMPT_GOVERNANCA_AGENTES.md`. Respeite Graphify e workflow vigente. Revalide o código e o estado real; não assuma que a árvore auditada ou deploy continuam iguais.

**Alvo:** `área de conta / créditos (proposta)` | **Prioridade:** P2 · condicional  
**Pontos de partida (confirmar caminhos):** creditos.tsx; minha-conta.tsx; ledger/checkin/missions services se existirem  
**Objetivo:** Recompensar participação sem desviar da economia.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

## Instruções específicas

- Esta superfície é proposta de conteúdo para funcionalidades futuras. Não implementar ledger, missão ou resgate por copy. Confirmar regras, backend, idempotência e autorização.
- Se sistema comprovado, usar valores retornados, mensagens após confirmação e requisitos de cada ação. Sem gate, manter oculto.

Mapeie textos atuais → novos textos → estado/capacidade → componente. Use strings exatas, interpolação validada e regras já existentes; mantenha rotas, tipos, ações, semântica, acessibilidade e segurança. Não force a versão LIVE_READY em demo. Se a dependência não estiver disponível ou a rota nova não tiver aprovação de escopo, não implemente o recurso; registre bloqueio e prepare somente documentação. Não substituir políticas legais nem habilitar flags. Preserve design system e identidade visual vigente.

## Critérios de aceite

- [ ] Saldo e eventos confirmados; nenhum crédito fictício, nenhuma regra hardcoded ou transação nova sem escopo.

Execute validações proporcionais conforme scripts vigentes: typecheck, lint, testes, build e visual quando possível; reporte PASS/FAIL/NOT RUN e evidência de estados. Entregue arquivos alterados, diff editorial, gates confirmados, limitações, desvios e rollback. Não altere snapshots para esconder regressões. Não reescreva outras páginas fora desta tarefa.
