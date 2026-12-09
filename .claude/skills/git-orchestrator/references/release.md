# Aprovação, release, deploy, rollback e limpeza

## Aprovação válida
A usuária aprova um commit, não uma ideia. Válida quando:
1. Existe pedido registrado (`integration.py request-approval`).
2. A mensagem dela é clara ("aprovo", "pode publicar", o número da opção) e veio depois do
   relatório de aprovação.
3. `integration.py confirm-approval --choice <N>` (ou `--sha`) retorna `valid: true` (a aprovar não mudou).
"Aprovo" sem número, ou ambíguo → rode `integration.py options`, mostre a lista numerada e peça o número; nunca presuma o commit.
SHA mudou → mostre o que entrou depois e peça nova aprovação.

## Publicar na main
1. `release_check.py pre` → precisa `verdict: READY`. `NOT_READY_UNVERIFIED` (sem gh, sem
   gates registrados) não é READY: resolva o que falta ou explique e peça decisão.
2. Merge do PR fixando o SHA e com merge commit (nunca squash/rebase: assim a aprovar
   continua ancestral da main e não reapresenta mudanças no próximo lote):
   `gh api -X PUT repos/<o>/<r>/pulls/<n>/merge -f merge_method=merge -f sha=<sha-aprovado>`
   (o comando sugerido sai em `github.merge_call`). O GitHub recusa se o PR mudou.
   Merge feito pela usuária no app do GitHub também vale: verifique depois.
3. `git fetch` e `release_check.py post` → `main_contains_approved: true`.
4. Sincronize a aprovar: na worktree dela, `git merge --ff-only origin/<main>` e `git push origin aprovar`.
   Se a aprovar recebeu commits depois da aprovação, preserve-os (merge normal de
   `origin/<main>` na aprovar) e avise que eles ficam para o próximo lote.
5. Registro: `MERGED --sha <merge-sha>` em cada tarefa do lote.

Repositório que só permite squash: a aprovar deixa de ser ancestral da main e precisaria ser
recriada (apagar e recriar = crítico). Recomende habilitar merge commit.

## Deploy
Push/merge na main não prova que o site foi atualizado. Verifique pelo que existir:
checks/deployments do commit no GitHub (`gh api repos/<o>/<r>/commits/<sha>/status` e
`/deployments?sha=<sha>`), CLI ou integração da plataforma (Netlify, Vercel), e uma visita à
URL de produção (`.git-orchestrator.json` → `deploy.productionUrl`). Sem nenhuma forma de
verificar → diga "merge feito; deploy não verificado" e o que a usuária deve conferir.
Registro: `DEPLOYED --evidence "<url/status>"` ou `DEPLOY_FAILED --evidence "<erro>"`.
Migrations de produção nunca rodam como efeito colateral: só com autorização específica.

## Rollback
Mitigação imediata (com autorização): voltar o deploy anterior na própria plataforma
(Netlify/Vercel "publish previous deploy"). Não mexe no Git e é rápido.
Correção no Git:
1. Branch a partir de `origin/<main>`: `<objetivo>/reverte-<tarefa>-DD-MM-AA`.
2. `git revert -m 1 <merge-sha>` (desfaz o lote) ou `git revert <sha>` (um commit). Nunca
   reset ou force push na main.
3. Gates, push, PR direto para a main como correção urgente **com autorização explícita**
   (ou pela aprovar se não houver urgência e ela estiver livre).
4. Depois: integre `origin/<main>` na aprovar. Para reaplicar a funcionalidade mais tarde,
   lembre que é preciso "reverter o revert".
Banco: rollback de migration é outra operação crítica; nunca automática.

## Limpeza
Só quando pedida. Inventário:
- branches de tarefa já contidas na main (`git branch -r --merged origin/<main>` e
  `integration.py status` sem a branch nas candidatas);
- worktrees dessas branches (`worktree.py list`): limpas, sem commits não publicados;
- branches de ferramentas (`claude/*` etc.) cujo conteúdo já está na main;
- snapshots/backups em `refs/orchestrator/` com mais de 30 dias.
Nunca: `main`, `aprovar`, branch com commits fora da main, worktree suja ou de outro app,
stash. Mostre a lista com a evidência de cada item ("todos os commits estão na main") e peça
autorização para a lista. Execute com `worktree.py remove --execute`, `git branch -d` (que
recusa o que não foi integrado) e, para remotas autorizadas, `git push origin --delete <b>`
(o hook bloqueia esse comando: a usuária pode rodá-lo ou liberar a lista explicitamente).
Registro: `CLEANUP_ELIGIBLE` → `ARCHIVED`.

## Relatório final (`assets/release-report.md`)
Funcionalidades publicadas · PR e merge commit · validações · status e link do deploy ·
o que ficou pendente · o que pode ser limpo.
