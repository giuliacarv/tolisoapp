# PROMPT — 28 | Implementar Sobre nós — manifesto

Você atua como engenheiro sênior do Tô Liso com responsabilidade editorial. Implemente a copy de `docs/copywriting/pages/28_sobre_nos/COPY.md` com fidelidade; não invente texto substituto nem altere negócio. Esta tarefa não autoriza deploy, push, merge, migration, acesso a dados reais ou alterações de segurança.

## Contexto e leitura obrigatória

Leia `AGENTS.md`, `CLAUDE.md`, fluxo `_bmad-output/README.md`, os sete arquivos de `docs/brand/`, a matriz `docs/copywriting/01_AUDITORIA_E_MATRIZ_DE_ESTADOS.md` e o QA `04_QA_E_CRITERIOS_DE_ACEITE.md` nesse mesmo diretório. Se governança não estiver instalada, execute primeiro `03_PROMPT_GOVERNANCA_AGENTES.md`. Respeite Graphify e workflow vigente. Revalide o código e o estado real; não assuma que a árvore auditada ou deploy continuam iguais.

**Alvo:** `/sobre (proposta; confirmar slug)` | **Prioridade:** P2 · nova rota condicional  
**Pontos de partida (confirmar caminhos):** rota institucional proposta; footer/header  
**Objetivo:** Restabelecer propósito e identidade da marca.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

## Instruções específicas

- Nova página institucional é proposta, não rota observada; confirmar escopo e slug antes de criar.
- Preserve manifesto literal aprovado; use apenas as duas variantes previstas se ainda em pré-lançamento. Não inventar números, equipe, histórias de clientes ou parceiros.

Mapeie textos atuais → novos textos → estado/capacidade → componente. Use strings exatas, interpolação validada e regras já existentes; mantenha rotas, tipos, ações, semântica, acessibilidade e segurança. Não force a versão LIVE_READY em demo. Se a dependência não estiver disponível ou a rota nova não tiver aprovação de escopo, não implemente o recurso; registre bloqueio e prepare somente documentação. Não substituir políticas legais nem habilitar flags. Preserve design system e identidade visual vigente.

## Critérios de aceite

- [ ] Manifesto fiel, CTA e estado verdadeiros, link real; sem depoimentos ou história fabricados.

Execute validações proporcionais conforme scripts vigentes: typecheck, lint, testes, build e visual quando possível; reporte PASS/FAIL/NOT RUN e evidência de estados. Entregue arquivos alterados, diff editorial, gates confirmados, limitações, desvios e rollback. Não altere snapshots para esconder regressões. Não reescreva outras páginas fora desta tarefa.
