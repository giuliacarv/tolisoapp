# Salvar, publicar a branch e PR de tarefa

## Quatro coisas diferentes (explique à usuária quando ela confundir)
| Pedido | Resultado | Muda a main? | Muda o site? |
|---|---|---|---|
| "Salve o progresso" | commit de checkpoint na branch da tarefa (push se for trocar de agente) | Não | Não |
| "Publique no GitHub" | branch da tarefa validada e enviada ao GitHub | Não | Não |
| "Publique na main" / "junte tudo" | lote integrado na aprovar + PR aguardando aprovação | Só depois da aprovação | Só depois do merge e do deploy |
| "Aprovo" | merge do PR na main + verificação do deploy | Sim | Sim (se houver deploy automático) |

## Checkpoint
- Commit só com os arquivos da tarefa: `💾 checkpoint(<escopo>): <resumo> [<Agente>]`.
- Não precisa passar nos gates, mas o relatório diz "progresso salvo, ainda não validado".
- Estado no registro continua `IN_PROGRESS`.

## Publicar a branch da tarefa
1. Preflight. Se `ON_MAIN`/`DETACHED_HEAD` → recuperar antes.
2. `scope.py` → todo arquivo pertence à tarefa? Arquivo de outra tarefa fica de fora (e vai
   para o relatório). `secrets`/`sensitive_paths` não vazios → pare e mostre (sem o valor).
3. Gates: `quality_gates.py run` (veja quality-gates.md para o que é proporcional). Se
   falhar e a usuária só quer salvar → publique como checkpoint e diga que não está pronto.
4. Stage explícito: `git add -- <arq1> <arq2> ...`. Revise `git diff --staged --stat`.
5. Commit na convenção do SKILL.md (no Windows, `git commit -F <arquivo-temporário>`).
6. `git push -u origin <branch>`. Rejeitado → `git fetch` e `git merge origin/<branch>`
   (outro agente publicou na mesma branch); nunca force. Bloqueado por regra do GitHub →
   não contorne: relate e veja repo-policy.md.
7. `registry.py transition --to COMMITTED --evidence <arquivo-de-gates>` e
   `--to PUSHED --sha <sha>`; atualize a nota de handoff (pode entrar no mesmo commit).
8. Relatório: branch, link `https://github.com/<dono>/<repo>/tree/<branch>`, validações,
   pendências, "a main não foi alterada".

Uma tarefa incompleta pode ter o progresso publicado (checkpoint) sem expor segredos;
o que não pode é chamá-la de concluída.

## PR de tarefa (opcional)
Útil para revisão por outro agente ou quando a usuária quer ver a tarefa isolada. Base:
`aprovar` (nunca `main`), em rascunho enquanto não estiver pronta. A integração continua
sendo feita pelo fluxo de integração (merge na aprovar), não por cada agente.
API: `gh api repos/<o>/<r>/pulls -f title=... -f head=<branch> -f base=aprovar -F draft=true -f body=...`.
Antes de criar, procure um PR aberto da mesma branch (idempotência).

## Ambiguidades comuns
- "Suba tudo": "tudo" = a tarefa desta sessão. Outras alterações na pasta → relatório.
- "Publique" numa pasta com duas tarefas misturadas → recuperar (cenário C) antes.
- "Publique" com testes falhando → checkpoint publicado + aviso, nunca "pronto".
- "Publique" quando a branch está aberta em outra worktree de outra sessão → não publique
  daqui; informe a pasta e quem provavelmente está nela.
