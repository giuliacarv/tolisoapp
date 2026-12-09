# Claude Code project adapter

Para publicar ou atualizar **pescaoferta.com no cPanel**, use a skill [`/publicar-pescaoferta`](.claude/skills/publicar-pescaoferta/SKILL.md). Ela empacota a revisão da main, publica pelo token de API do cPanel (com o Edge como plano B), troca a versão com rollback e verifica o site. O Netlify fica só para testes sensíveis.

Follow the repository-root [AGENTS.md](AGENTS.md) as the shared project policy. It is the source of truth for architecture, security, Git, and product constraints.

## Infraestrutura e deploy

Para publicar ou atualizar **pescaoferta.com no cPanel**, basta chamar a skill [`/publicar-pescaoferta`](.claude/skills/publicar-pescaoferta/SKILL.md). Ela conduz o login no Edge, o empacotamento da revisão publicada, o upload, a troca de versão e a verificação do site.

Use Supabase diretamente. Para operações no ambiente Netlify, a conta autorizada é a equipe pessoal `giuliajcarva` (login `giuliajcarva@gmail.com`); não use `app1@grupometha.com.br` para Netlify. A conta do Supabase é `app1@grupometha.com.br`. Não use outras contas sem autorização. Confirme o site e o contexto do deploy antes de publicar; não faça push para branch com sync antigo sem desligar o vínculo.

For the current MVP requirements, backlog, evidence, and next action, start at [_bmad-output/README.md](_bmad-output/README.md). Project skills live in .claude/skills; their canonical source is .agents/skills. Do not edit the generated mirror. Run bun run sync:agent-skills after changing a skill and bun run check:agent-skills before handoff.

<!-- TOLISO_COPY_ADAPTER:BEGIN -->
## Copy e identidade verbal

Siga o bloco de governança editorial de `AGENTS.md` e leia os sete documentos `docs/brand/` antes de qualquer alteração de texto ao público. Use o índice `docs/copywriting/00_MAPA_DE_IMPLEMENTACAO.md` e o par `COPY.md`/`PROMPT.md` da superfície. Não reescreva copy aprovada por iniciativa própria; respeite estados reais, critérios de aceite e a precedência de segurança e produto. Decisão editorial de 04/12/2026: não renderize DEMO/LIVE_EMPTY nem avisos de pré-lançamento ou ausência de ofertas. Os produtos simbólicos já existentes podem aparecer na vitrine pública sem rótulos de demonstração; não invente ou altere dados, nem os trate como evidência de preço ou disponibilidade real. Créditos, conquistas e resgate são permitidos na interface pública (decisão de 08/12/2026, ver `AGENTS.md`); cupons simbólicos e demais recursos não operacionais continuam indisponíveis e sem simulação pública. LOADING e ERROR seguem distintos e acessíveis, sem fallback silencioso em caso de erro. Inclua a política editorial em instruções a subagentes que modifiquem textos.
<!-- TOLISO_COPY_ADAPTER:END -->

## Branches e sessões

Siga a regra "uma branch por sessão + PR para `aprovar`" do `AGENTS.md` (skill `git-orchestrator`). Na nuvem, trabalhe na branch `claude/...` que a sessão recebeu e abra PR para `aprovar`; no computador, crie `claude-local/<tema>` a partir de `origin/aprovar` (ou use um `git worktree` se outra ferramenta estiver na mesma pasta). Nunca faça push ou merge na `main`; só a Giulia mescla `aprovar → main`. Assine commits com `Agente: Claude Code`.
