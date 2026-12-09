# Recuperação de trabalho legado (organizar sem destruir)

## Sumário
Princípios · A main suja · B commits locais na main · C tarefas misturadas · D já publicado na main ·
E detached HEAD · F vários agentes na mesma pasta · G branch designada pela nuvem ·
H branch com nome de ferramenta · Separar por trechos (hunks) · Relatório

## Princípios
1. **Preserve antes de mexer**: `snapshot.py create --label antes-recuperar --execute` (copia
   tudo, inclusive arquivos novos, para `refs/orchestrator/snapshots/` sem tocar na pasta) e,
   para branches, `snapshot.py backup --ref <branch> --execute`.
2. **Autoria incerta não se move.** Se você não consegue provar que uma alteração pertence à
   tarefa desta sessão, ela fica onde está e entra no relatório.
3. **Prefira operações que carregam as alterações** (`git switch -c` leva a pasta junto) às
   que as escondem (`stash`) ou descartam (`reset`, `checkout --`).
4. **Remoto intocado**: nunca reescreva o que já está no GitHub para "parecer organizado".
5. **Confira antes e depois**: `git status --porcelain=v2` e `git diff --stat` iguais antes e
   depois de trocar de branch = nada se perdeu.

## A · Alterações não commitadas na main
Quando: `ON_MAIN` + alterações. A main local e a remota não têm commits novos.
1. Pode haver outro agente escrevendo nesta pasta? Se sim → cenário F primeiro.
2. `scope.py`: todas as alterações são desta tarefa?
   - Sim → `snapshot.py create --execute`, depois `git switch -c <objetivo>/<tarefa>-DD-MM-AA`.
     As alterações vão junto; a main não muda. Registre (`registry.py upsert`).
   - Não → cenário C.
3. Daqui em diante, prefira mover o trabalho para uma worktree central e liberar o checkout
   principal: commit (checkpoint) na branch nova, `git switch main` no checkout principal
   (agora limpo) e `worktree.py create --branch <branch> --execute` para continuar lá.
   Só faça isso quando não houver outra sessão escrevendo no checkout principal.

## B · Commits locais na main ainda não publicados
Quando: `LOCAL_MAIN_AHEAD_OF_REMOTE`.
1. `snapshot.py backup --ref main --label main-antes --execute`.
2. Classifique os commits (`git log origin/main..main`, `git show --stat <sha>`).
3. Uma única tarefa → `git branch <tarefa> main` (a branch nasce com todos os commits).
   Várias tarefas → crie uma branch por tarefa e leve os commits com `git cherry-pick <sha>`
   a partir de `origin/main` (numa worktree, para não mexer na pasta atual).
4. A main local continua à frente do remoto. Voltar a main para `origin/main` é **crítico**
   (move uma referência): peça autorização, confirme que todo commit está em alguma branch
   (`git branch --contains <sha>`), e então, com a main fora de uso nesta pasta,
   `git branch -f main origin/main` (se a main estiver em uso, troque antes para a branch da
   tarefa, que tem o mesmo conteúdo). Nunca `reset --hard`.
5. Nunca publique esses commits empurrando a main.

## C · Alterações de várias tarefas misturadas
1. `scope.py` → `areas`, `signals`, `hunks_uncommitted`. Leia os diffs.
2. Monte um mapa: arquivo → tarefa (ou "compartilhado", ou "incerto"). Mostre à usuária
   quando houver "incerto".
3. Snapshot. Depois, para cada tarefa, numa worktree nova a partir de `origin/main`:
   - arquivos inteiros da tarefa: `git -C <worktree> restore --source=<snapshot> -- <arquivos>`;
   - arquivos com trechos de tarefas diferentes: veja "Separar por trechos".
4. Commit em cada branch com escopo explícito. A pasta original só é limpa depois que cada
   alteração existir numa branch commitada e a usuária concordar (é descarte: crítico).
5. Nada de `git add .`. Arquivos compartilhados (package.json, lockfile, um componente do
   design system) vão para a tarefa que precisa deles primeiro; registre a dependência
   (`registry.py upsert --depends-on`).

## D · Trabalho já publicado direto na main
Não reescreva o histórico remoto. Registre o que aconteceu, garanta que a aprovar inclua a
main atual (`git merge origin/main` na aprovar) e aplique o fluxo novo dali em diante.
Se o que foi publicado está quebrado → rollback (release.md).

## E · Detached HEAD
1. `git log --oneline origin/main..HEAD` mostra commits que só existem aqui.
2. Crie a branch imediatamente: `git switch -c <objetivo>/<tarefa>-DD-MM-AA` (leva alterações e
   commits). Sem isso, trocar de branch deixa os commits sem referência.
3. Se for uma worktree gerenciada pelo app (Codex começa em detached), crie a branch nela.

## F · Vários agentes na mesma pasta
Não troque de branch, não faça stash, não faça merge e não limpe nada: você mudaria a pasta
de outra sessão. Diga, com estas palavras: "Identifiquei alterações de diferentes tarefas na
mesma pasta. Não movimentei os arquivos porque não consigo determinar com segurança quais
pertencem a cada sessão. Preciso que os outros agentes desta pasta sejam pausados para
organizar sem risco." Enquanto isso, o que é seguro: snapshot (não altera a pasta), criar
worktrees novas para tarefas novas, diagnóstico. Nenhuma checagem detecta com certeza
sessões de outros apps; na dúvida, assuma que há.

## G · Sessão na nuvem com branch designada
Ambientes como o Claude Code na nuvem criam `claude/<nome>` e só permitem push nela.
Trabalhe nela, registre `registry.py upsert --branch claude/<nome> --task <tarefa> --objective <objetivo>`,
use o título do PR/commit para dizer a tarefa e trate a branch como candidata na integração.
Fora da nuvem, quem integra pode criar a branch da convenção a partir dela.

## H · Branch com nome de ferramenta ou genérico
Não renomeie automaticamente branch remota. Mostre o conteúdo exclusivo
(`git log origin/main..<branch>`), classifique, e proponha: (1) continuar nela registrando a
tarefa; (2) criar a branch da convenção apontando para ela; (3) integrar direto na aprovar se
já estiver pronta. Branches antigas só são apagadas na limpeza, com autorização.

## Separar por trechos (hunks), sem modo interativo
1. `git diff -- <arquivo> > /tmp/arquivo.patch` (ou a partir do snapshot:
   `git diff origin/main <snapshot> -- <arquivo>`).
2. Edite o patch removendo os trechos da outra tarefa (mantenha cabeçalhos `@@` coerentes)
   ou reconstrua o arquivo final de cada tarefa à mão na worktree dela.
3. `git -C <worktree> apply --check <patch>` e depois `git apply`.
4. Confirme com `git diff` em cada worktree que a soma das partes = o original.
Se a separação for arriscada, prefira manter o arquivo inteiro numa tarefa e marcar a outra
como dependente.

## Relatório de recuperação
Antes/depois em tabela: onde estava cada alteração, onde está agora, snapshot/backup criado
(nome da ref), o que ficou sem mexer e por quê, e a decisão pendente da usuária (se houver).
