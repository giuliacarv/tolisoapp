# Claude Code project adapter

Follow the repository-root [AGENTS.md](AGENTS.md) as the shared project policy. It is the source of truth for architecture, security, Git, and product constraints.

For the current MVP requirements, backlog, evidence, and next action, start at [_bmad-output/README.md](_bmad-output/README.md). Project skills live in .claude/skills; their canonical source is .agents/skills. Do not edit the generated mirror. Run bun run sync:agent-skills after changing a skill and bun run check:agent-skills before handoff.

<!-- TOLISO_COPY_ADAPTER:BEGIN -->
## Copy e identidade verbal

Siga o bloco de governança editorial de `AGENTS.md` e leia os sete documentos `docs/brand/` antes de qualquer alteração de texto ao público. Use o índice `docs/copywriting/00_MAPA_DE_IMPLEMENTACAO.md` e o par `COPY.md`/`PROMPT.md` da superfície. Não reescreva copy aprovada por iniciativa própria; respeite estados reais, critérios de aceite e a precedência de segurança e produto. Decisão editorial de 04/12/2026: não renderize DEMO/LIVE_EMPTY nem avisos de pré-lançamento ou ausência de ofertas. Os produtos simbólicos já existentes podem aparecer na vitrine pública sem rótulos de demonstração; não invente ou altere dados, nem os trate como evidência de preço ou disponibilidade real. Cupons, créditos e demais recursos não operacionais continuam indisponíveis e sem simulação pública. LOADING e ERROR seguem distintos e acessíveis, sem fallback silencioso em caso de erro. Inclua a política editorial em instruções a subagentes que modifiquem textos.
<!-- TOLISO_COPY_ADAPTER:END -->
