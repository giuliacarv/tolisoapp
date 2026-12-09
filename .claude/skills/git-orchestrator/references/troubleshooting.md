# Solução de problemas

| Sintoma | Causa provável | Ação segura |
|---|---|---|
| Merge/rebase/cherry-pick/revert em andamento (`OPERATION_IN_PROGRESS`) | operação interrompida | descubra quem iniciou; conclua (`git merge --continue`) ou aborte (`--abort`) só se for desta tarefa; senão pergunte |
| Conflitos não resolvidos | merge parado | `git status`; resolva arquivo a arquivo (integration.md); nunca `checkout --ours/--theirs .` |
| Push rejeitado (non-fast-forward) | remoto andou | `git fetch`; entenda `git log HEAD..origin/<b>`; merge normal; nunca force |
| Push rejeitado por proteção | ruleset/hook | leia a mensagem; use branch de tarefa e PR; não desative proteção |
| `fatal: '<b>' is already checked out at ...` | branch já aberta em outra worktree | `worktree.py find`; reutilize essa worktree |
| `cannot lock ref ... exists` (blog vs blog/x) | conflito diretório/arquivo de refs | escolha outro objetivo; `branch_name.py suggest` avisa |
| Lock da aprovar preso | sessão encerrada sem liberar | `registry.py lock status`; após o TTL, `--break-stale` registrando o motivo; ou espere |
| Detached HEAD | checkout de commit | `snapshot.py create`; crie branch para o trabalho (`git switch -c ...`) |
| Worktree aponta para pasta inexistente | pasta apagada à mão | `git worktree list`; `git worktree prune` só após confirmar (nível ask) |
| `gh` indisponível/sem login | CLI ausente | informe; ofereça passos manuais ou API autenticada; não peça token no chat |
| Windows: caminho longo/CRLF | config do Git | `git config core.longpaths true` (local); commit com `git commit -F arquivo` |
| Hook bloqueou um comando legítimo | regra do guard | explique, ofereça alternativa segura; a usuária decide liberar |
| Arquivo sensível no diff | `.env`, chave | não stage; avise; se já commitado, trate como vazamento (rotacionar credencial) |
| Segredo já publicado | commit enviado | não reescreva histórico sozinho; avise para rotacionar e peça decisão |
