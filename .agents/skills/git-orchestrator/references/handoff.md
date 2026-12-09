# Registro de tarefas e handoff entre agentes

## Duas camadas de memória
| Camada | Onde | Contém | Por quê |
|---|---|---|---|
| Registro local | `<git-common-dir>/orchestrator/tasks/<id>.json` (via `registry.py`) | estado, branch, worktree, agentes, pendências, decisões, SHAs, histórico | visível de todas as worktrees do mesmo clone; nunca vai para o Git; um arquivo por tarefa = sem conflito entre agentes |
| Nota de handoff | `.orchestrator/handoff/<id>.md` **commitada na branch da tarefa** | objetivo, decisões, o que está feito, o que falta, como validar, próximo passo | vai junto com o código para outra máquina e para o PR; sem caminhos locais nem segredos |

`<id>` = nome da branch com `/` trocado por `__`. Template: `assets/handoff-template.md`.
Não existe arquivo global que todos editam: cada tarefa tem o seu.

O histórico de conversa de um app não passa para outro. Por isso, antes de parar (ou ao
salvar progresso), atualize a nota e o registro: é isso que o próximo agente vai ler.

## Antes de parar (agente que sai)
1. Pare de executar comandos e de editar arquivos.
2. `registry.py note --branch B --done ... --pending ... --decision ... --next "..."`.
3. Atualize `.orchestrator/handoff/<id>.md`.
4. Se a troca for para outra máquina ou a usuária pediu: checkpoint (commit + push).
   Mesma máquina, mesma worktree: commit é opcional, a pasta já carrega o estado.
5. `registry.py transition --branch B --to HANDOFF_REQUIRED --note "motivo"`.
6. Não arquive a sessão no app antes de confirmar onde está a worktree: alguns apps apagam a
   worktree que criaram quando a sessão é arquivada.

## Ao assumir (agente que entra)
1. Preflight. Localize: `registry.py list`, `worktree.py find --branch B`, branches com nome
   parecido (`branch_name.py suggest`).
2. Mesma máquina: abra a **mesma pasta** em modo Local (não crie worktree nova). Confirme
   com a usuária que o agente anterior parou (dois agentes na mesma pasta = cenário F).
3. Outra máquina: `git fetch`, `worktree.py create --branch B --execute` (rastreia a branch
   remota), leia a nota de handoff.
4. Leia antes de editar: `git branch --show-current`, `git status`, `git diff`,
   `git diff --staged`, arquivos novos, `git log --oneline -15`, a nota e o registro.
5. `registry.py upsert --branch B --agent "<sua ferramenta>"` e `transition --to IN_PROGRESS`.
6. Continue de onde parou. Não recomece, não crie branch nova, não descarte nada,
   não faça reset nem force push.

## Prompt de continuidade (para a usuária colar em outro app sem esta skill)
```
Assuma a continuidade da tarefa desta pasta (branch <B>). A sessão anterior foi do <app> e
parou por <motivo>. Antes de editar: rode git branch --show-current, git status, git diff,
git diff --staged e git log --oneline -15; leia .orchestrator/handoff/<id>.md. Continue do
estado atual preservando o que existe. Não crie branch nem worktree, não use reset, stash
drop, clean ou force push. Ao terminar, rode as validações do projeto e atualize a nota.
```
