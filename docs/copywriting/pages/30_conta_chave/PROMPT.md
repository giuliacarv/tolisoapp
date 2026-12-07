# PROMPT — 30 | Implementar Conta anônima e chave — futura

Você atua como engenheiro sênior do Tô Liso com responsabilidade editorial. Implemente a copy de `docs/copywriting/pages/30_conta_chave/COPY.md` com fidelidade; não invente texto substituto nem altere negócio. Esta tarefa não autoriza deploy, push, merge, migration, acesso a dados reais ou alterações de segurança.

## Contexto e leitura obrigatória

Leia `AGENTS.md`, `CLAUDE.md`, fluxo `_bmad-output/README.md`, os sete arquivos de `docs/brand/`, a matriz `docs/copywriting/01_AUDITORIA_E_MATRIZ_DE_ESTADOS.md` e o QA `04_QA_E_CRITERIOS_DE_ACEITE.md` nesse mesmo diretório. Se governança não estiver instalada, execute primeiro `03_PROMPT_GOVERNANCA_AGENTES.md`. Respeite Graphify e workflow vigente. Revalide o código e o estado real; não assuma que a árvore auditada ou deploy continuam iguais.

**Alvo:** `/ativar-creditos e /entrar-com-chave (propostas)` | **Prioridade:** P2 · MVP documentado, conflitante com auth atual  
**Pontos de partida (confirmar caminhos):** docs MVP; serviços auth e ledger apenas após decisão  
**Objetivo:** Preparar redação para eventual fluxo por chave, sem migrar autenticação.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

## Instruções específicas

- Verifique conflito com auth atual e reporte. Por padrão, apenas manter documento preparado; nenhuma rota de chave criada nesta tarefa.
- Se decisão de produto posterior aprovar e infraestrutura segura existir, aplicar textos e testar sem expor segredo. Não migrar dados ou autenticação sem escopo específico.

Mapeie textos atuais → novos textos → estado/capacidade → componente. Use strings exatas, interpolação validada e regras já existentes; mantenha rotas, tipos, ações, semântica, acessibilidade e segurança. Não force a versão LIVE_READY em demo. Se a dependência não estiver disponível ou a rota nova não tiver aprovação de escopo, não implemente o recurso; registre bloqueio e prepare somente documentação. Não substituir políticas legais nem habilitar flags. Preserve design system e identidade visual vigente.

## Critérios de aceite

- [ ] Fluxo atual intacto; nova rota só após decisão e segurança validadas; segredo nunca exposto.

Execute validações proporcionais conforme scripts vigentes: typecheck, lint, testes, build e visual quando possível; reporte PASS/FAIL/NOT RUN e evidência de estados. Entregue arquivos alterados, diff editorial, gates confirmados, limitações, desvios e rollback. Não altere snapshots para esconder regressões. Não reescreva outras páginas fora desta tarefa.
