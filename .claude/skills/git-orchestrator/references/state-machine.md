# Máquina de estados e leitura do diagnóstico

## Sumário
1. Condições do preflight → o que fazer
2. Estados da tarefa
3. Transições e evidências exigidas
4. Estado da branch aprovar

## 1. Condições do preflight → ação

`preflight.py` devolve códigos em `conditions`. Combine-os com a intenção da usuária.

| Condição | Significa | Ação padrão |
|---|---|---|
| `NOT_A_REPO` | pasta sem Git | Pare. Pergunte qual é a pasta do projeto. Não rode `git init` sem pedido. |
| `NO_COMMITS` | repositório vazio | Primeiro commit é configuração do repositório, não desta skill; oriente. |
| `MAIN_BRANCH_UNKNOWN` | não achou main/master | Pergunte qual é a branch de produção e grave em `.git-orchestrator.json` (`mainBranch`). Nunca assuma que a branch padrão do GitHub é a principal: muitos repositórios usam `aprovar` como padrão. |
| `OPERATION_IN_PROGRESS` | merge/rebase/cherry-pick/revert/bisect aberto | Pode ser de outra sessão. Não inicie nada. Veja troubleshooting.md. |
| `CONFLICTS` | arquivos em conflito | Idem. Resolva só se a operação é sua ou a usuária pedir. |
| `ON_MAIN` + alterações | trabalho feito direto na main | Recuperar, cenário A. |
| `UNPUSHED_COMMITS` em `ON_MAIN` / `LOCAL_MAIN_AHEAD_OF_REMOTE` | commits locais na main | Recuperar, cenário B. Nunca publique a main. |
| `DETACHED_HEAD` | sem branch | Recuperar, cenário E. |
| `ON_NONCONFORMING_BRANCH` | branch com nome fora da convenção (ex.: `claude/eager-x`) | Recuperar, cenário G/H. Não renomeie branch remota. |
| `ON_TASK_BRANCH` | branch `objetivo/tarefa-DD-MM-AA` | Caminho normal. |
| `ON_APPROVAL_BRANCH` | você está na aprovar | Só integração acontece aqui. Para desenvolver, crie/abra a branch da tarefa. Alterações não commitadas aqui = recuperar, cenário A (adaptado). |
| `STAGED_CHANGES` / `UNSTAGED_CHANGES` / `UNTRACKED_FILES` | pasta suja | Antes de trocar de branch ou integrar: verifique escopo e autoria. |
| `DIVERGED_FROM_UPSTREAM` / `BEHIND_UPSTREAM` | remoto andou | `git fetch` + `git merge --ff-only` (atrás) ou merge normal (divergiu). Nunca force. |
| `NO_UPSTREAM` | branch nunca publicada | Normal para tarefa nova; `push -u` ao publicar. |
| `LINKED_WORKTREE` | você está numa worktree | Não crie outra para a mesma tarefa. |
| `OTHER_WORKTREES_DIRTY` | outras worktrees com alterações | Provavelmente sessões ativas: não mexa. |
| `SENSITIVE_FILES_CHANGED` | `.env`, chaves, credenciais | Nunca em commit. Confirme `.gitignore`. |
| `STASHES_PRESENT` | há stashes | Podem ser trabalho esquecido de alguém. Liste no relatório; não apague. |
| `RESTRICTIVE_BRANCH_POLICY` | o repositório proíbe branches de tarefa | Modo de compatibilidade (repo-policy.md). |
| `APPROVAL_LOCKED` | outra sessão está integrando | Não integre agora; informe quem e desde quando. |
| `REMOTE_UNREACHABLE` | fetch falhou | Continue o que for local; não declare nada sobre o GitHub. |
| `NO_REMOTE` / `REMOTE_NOT_GITHUB` | sem GitHub | Branches e worktrees funcionam; PR e checks não. Adapte o relatório. |

`blocking` reúne as condições que impedem qualquer escrita até serem tratadas.

## 2. Estados da tarefa

```
DISCOVERED → CLASSIFIED → READY → IN_PROGRESS → VALIDATING → COMMITTED → PUSHED
     ↘ RECOVERY_REQUIRED ↗          ↕ PAUSED / HANDOFF_REQUIRED    ↓ VALIDATION_FAILED
PUSHED → READY_FOR_INTEGRATION → INTEGRATING → AWAITING_APPROVAL → APPROVED → MERGED → DEPLOYED → CLEANUP_ELIGIBLE → ARCHIVED
                                       ↘ CONFLICT                                 ↘ DEPLOY_FAILED
qualquer estado (menos ARCHIVED) → BLOCKED (com evidência) → volta ao anterior, IN_PROGRESS ou RECOVERY_REQUIRED
```

| Estado | Entra quando | Sai para |
|---|---|---|
| DISCOVERED | a tarefa foi encontrada (pedido novo ou trabalho legado) | CLASSIFIED, RECOVERY_REQUIRED |
| CLASSIFIED | objetivo/tarefa definidos, nome validado | READY, RECOVERY_REQUIRED |
| RECOVERY_REQUIRED | o trabalho está fora do lugar (main, detached, misturado) | READY, CLASSIFIED |
| READY | branch e worktree prontas | IN_PROGRESS |
| IN_PROGRESS | um agente está escrevendo (checkpoints não mudam o estado) | PAUSED, HANDOFF_REQUIRED, VALIDATING |
| HANDOFF_REQUIRED | o agente parou (créditos, troca de ferramenta) | IN_PROGRESS, PAUSED |
| VALIDATING | gates rodando no commit candidato | VALIDATION_FAILED, COMMITTED |
| COMMITTED | commit final validado | PUSHED, IN_PROGRESS, VALIDATING |
| PUSHED | o SHA está no GitHub | READY_FOR_INTEGRATION, IN_PROGRESS |
| READY_FOR_INTEGRATION | a usuária considera a tarefa pronta | INTEGRATING, IN_PROGRESS |
| INTEGRATING | está sendo integrada na aprovar | CONFLICT, AWAITING_APPROVAL, VALIDATION_FAILED, READY_FOR_INTEGRATION |
| AWAITING_APPROVAL | PR aprovar→main aberto com SHA registrado | APPROVED, INTEGRATING, IN_PROGRESS |
| APPROVED | a usuária aprovou ESTE SHA | MERGED, AWAITING_APPROVAL (se o SHA mudou) |
| MERGED | o merge commit está na main | DEPLOYED, DEPLOY_FAILED, CLEANUP_ELIGIBLE |
| DEPLOY_FAILED | o deploy de produção falhou | DEPLOYED (após correção), IN_PROGRESS |
| CLEANUP_ELIGIBLE | tudo integrado e publicado | ARCHIVED |

## 3. Evidências exigidas (o `registry.py` recusa sem elas)

| Destino | Exige | Por quê |
|---|---|---|
| COMMITTED | `--evidence` (arquivo de gates ou resumo) | não existe "pronto" sem validação |
| PUSHED | `--sha` | prova o que está no GitHub |
| AWAITING_APPROVAL | `--sha` | a aprovação vale para um commit exato |
| APPROVED | `--sha` igual ao que aguarda aprovação | commit alterado depois do pedido invalida a aprovação |
| MERGED | `--sha` do merge na main | rastreabilidade |
| DEPLOYED / DEPLOY_FAILED / VALIDATION_FAILED / BLOCKED | `--evidence` | o motivo precisa ficar registrado |

Execução interrompida: rode o preflight, leia o registro (`registry.py get`) e continue do
estado gravado. Repetir um comando não duplica nada (upsert, merge já incluído, lock
reentrante, worktree já existente = reutilização).

## 4. Estado da aprovar (`integration.py status` → `approval_state`)

| Valor | Significa | Próximo passo |
|---|---|---|
| `absent` | não existe | Criar a partir de `origin/main` quando for integrar (pedir se a política do repo não prevê). |
| `free-in-sync` | igual à main | Livre para um novo lote. |
| `free-needs-fast-forward` | atrás da main, sem trabalho próprio | `git merge --ff-only origin/main` na worktree da aprovar e push. |
| `batch-pending` | tem commits que a main não tem | Há um lote em andamento: veja PR, registro de aprovação e lock antes de adicionar algo. |
| `diverged-needs-main-merge` | a main andou e a aprovar também | Integre `origin/main` na aprovar por merge normal, valide e peça nova aprovação. |
