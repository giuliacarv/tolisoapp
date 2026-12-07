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

Mapeie textos atuais → novos textos → estado/capacidade → componente. Use strings exatas, interpolação validada e regras já existentes; mantenha rotas, tipos, ações, semântica, acessibilidade e segurança. Não force a versão LIVE_READY em demo. Se a dependência não estiver disponível ou a rota nova não tiver aprovação de escopo, não implemente o recurso; registre bloqueio e prepare somente documentação. Não substituir políticas legais nem habilitar flags. Preserve design system e identidade visual vigente.

## Critérios de aceite

- [ ] Busca, filtros e ordenação mantêm resultado correto; estados vazios, erro e loading distintos.
- [ ] CTA abre destino correto; preço e economia condicionados; demo não parece oferta ativa.

Execute validações proporcionais conforme scripts vigentes: typecheck, lint, testes, build e visual quando possível; reporte PASS/FAIL/NOT RUN e evidência de estados. Entregue arquivos alterados, diff editorial, gates confirmados, limitações, desvios e rollback. Não altere snapshots para esconder regressões. Não reescreva outras páginas fora desta tarefa.
