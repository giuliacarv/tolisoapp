# PROMPT — 02 | Implementar Ofertas — listagem

Você atua como engenheiro sênior do Tô Liso com responsabilidade editorial. Implemente a copy de `docs/copywriting/pages/02_ofertas/COPY.md` com fidelidade; não invente texto substituto nem altere negócio. Esta tarefa não autoriza deploy, push, merge, migration, acesso a dados reais ou alterações de segurança.

## Contexto e leitura obrigatória

Leia `AGENTS.md`, `CLAUDE.md`, fluxo `_bmad-output/README.md`, os sete arquivos de `docs/brand/`, a matriz `docs/copywriting/01_AUDITORIA_E_MATRIZ_DE_ESTADOS.md` e o QA `04_QA_E_CRITERIOS_DE_ACEITE.md` nesse mesmo diretório. Se governança não estiver instalada, execute primeiro `03_PROMPT_GOVERNANCA_AGENTES.md`. Respeite Graphify e workflow vigente. Revalide o código e o estado real; não assuma que a árvore auditada ou deploy continuam iguais.

**Alvo:** `/ofertas` | **Prioridade:** P1 · existente  
**Pontos de partida (confirmar caminhos):** src/routes/ofertas.index.tsx; filtros e cards compartilhados; services  
**Objetivo:** Converter intenção de compra em descoberta e clique qualificado.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

## Instruções específicas

- Substitua header e estados, preserve URL de filtros, ordenação, contagem e paginação se existentes.
- Ajuste cards compartilhados em coordenação com a superfície global; mantenha modais e links externos reais.
- Não exiba ordenação por desconto fictício como oportunidade comercial, nem promessa de preço mais baixo universal.
- Siga a decisão editorial de 04/12/2026: use somente o fallback visual de produtos já existentes quando aplicável, sem DEMO/LIVE_EMPTY, pré-lançamento ou aviso de ausência. Não crie/altere registros nem trate fallback como prova de preço, disponibilidade, parceria ou condição real.
- Quando busca/filtros não tiverem correspondência, oculte grade, mensagem e contagem; preserve busca, filtros e limpeza. Mantenha erro com retry e loading acessível.

Mapeie textos atuais → novos textos → estado/capacidade → componente. Use strings aprovadas, interpolação validada e regras existentes; mantenha rotas, tipos, ações, semântica, acessibilidade e segurança. Não crie uma nova jornada ou capacidade para viabilizar copy; registre bloqueios. Não substitua políticas legais nem habilite flags. Preserve design system e identidade visual vigente.

## Critérios de aceite

- [ ] Busca, filtros e ordenação mantêm resultado correto; erro e loading continuam distintos e acessíveis.
- [ ] Sem resultados: ocultar grade, mensagem e contagem; manter busca, filtros e ação de limpar.
- [ ] Fallback público usa somente produtos existentes, sem rótulos/avisos de demonstração ou alegações comerciais não comprovadas.

Execute validações proporcionais conforme scripts vigentes: typecheck, lint, testes, build e visual quando possível; reporte PASS/FAIL/NOT RUN e evidência de estados. Entregue arquivos alterados, diff editorial, gates confirmados, limitações, desvios e rollback. Não altere snapshots para esconder regressões. Não reescreva outras páginas fora desta tarefa.
