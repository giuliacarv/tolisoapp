# Integração na branch aprovar

## Sumário
Papel da aprovar · Roteiro (12 passos) · Seleção ("junte tudo") · Ordem · Conflitos textuais ·
Conflitos semânticos · Quando parar · Relatório de aprovação

## Papel da aprovar
Versão candidata à publicação: reúne tarefas prontas, é validada inteira e só então vai para
a main. É recurso compartilhado: uma integração por vez (lock), feita por um único agente
integrador, numa worktree dedicada. Ninguém desenvolve nela. Ela nunca é apagada, resetada ou
forçada; depois de cada merge na main, avança por fast-forward até a main.

## Roteiro
1. `preflight.py --fetch` e `integration.py status`.
2. Leia `approval_state` (state-machine.md, seção 4). `batch-pending` com PR aberto = lote em
   andamento: adicionar tarefas a ele muda o que a usuária vai aprovar; pergunte antes.
3. Seleção das branches (abaixo). Confirme com a usuária quando houver qualquer dúvida.
4. Lock: `registry.py lock acquire --name aprovar --owner "<app> · <tarefa/sessão>"`.
   Negado → outra sessão está integrando; informe e pare. O lock é local (deste clone);
   em outro computador, o sinal é o PR aberto e o remoto da aprovar ter andado.
5. Worktree da aprovar: `worktree.py find --branch aprovar`; se não existir, crie
   (`worktree.py create --branch aprovar --execute`). Se a aprovar não existe em lugar
   nenhum, crie-a a partir de `origin/main` (`git worktree add -b aprovar <pasta> origin/main`)
   e publique-a, a menos que a política do repo diga outra coisa.
   Atualize: `git -C <wt> merge --ff-only origin/aprovar`.
6. Se `diverged-needs-main-merge` ou a main andou: `git -C <wt> merge --no-ff origin/<main>`
   primeiro (merge normal, nunca rebase).
7. `integration.py predict --branches <b1> <b2> ...` e `integration.py order --branches ...`.
8. Para cada branch, na ordem, dentro da worktree da aprovar:
   `integration.py merge --branch <b> --execute` (cria backup ref, faz `merge --no-ff`).
   Conflito → seção "Conflitos". Após cada merge relevante, rode um gate rápido (build ou
   typecheck) para achar a branch que quebrou logo.
9. Gates completos no resultado (`quality_gates.py run`, mais e2e se existir e o risco pedir).
   Regressão: confirme que funcionalidades anteriores seguem funcionando (testes existentes,
   rotas principais no build/preview). Falhou → corrija na branch da tarefa culpada (não na
   aprovar), publique-a e integre de novo; ou retire a tarefa do lote com a usuária.
10. `git -C <wt> push origin aprovar` (push normal; rejeitado = alguém integrou junto: pare,
    fetch, entenda).
11. PR único `aprovar → main`: procure um aberto (`gh api "repos/<o>/<r>/pulls?state=open&base=<main>&head=<o>:aprovar"`);
    atualize título/corpo ou crie (`gh api repos/<o>/<r>/pulls -f title="🚀 Aprovação: <resumo>" -f head=aprovar -f base=<main> -f body=@arquivo`).
    Corpo: `assets/pull-request-aprovacao.md`. Atualize README/CHANGELOG se a política do
    repositório pedir (num commit `📝 docs(aprovacao)` na aprovar).
12. `integration.py request-approval --pr <n> --branches ...`, transicione as tarefas para
    `AWAITING_APPROVAL --sha <sha>`, libere o lock e entregue o relatório de aprovação.
    Preview (Netlify/Vercel) da aprovar ou do PR, se existir: inclua o link.

## Seleção ("junte tudo")
"Tudo" nunca é "todas as branches do repositório". Candidatas = `integration.py status` →
`candidates`, cruzadas com o registro e com o pedido. Classifique cada uma:
- **Pronta**: publicada (sem commits locais pendentes), gates passaram no último commit,
  registro em `PUSHED`/`READY_FOR_INTEGRATION`, sem dependência fora do lote.
- **Incompleta**: checkpoint, gates falhando ou não rodados, pendências no registro.
- **Desconhecida**: sem registro (branches de ferramenta, legado). Leia o log antes.
Mostre a tabela e pergunte quais entram quando houver incompleta/desconhecida. Nunca integre
incompleta sem aprovação explícita.

## Ordem
`integration.py order` coloca primeiro: dependências declaradas e branches empilhadas, depois
banco/schema/migrations, contratos/tipos/API, design system e dependências, depois o resto
por antiguidade. Ajuste quando o negócio pedir (ex.: feature flag antes da feature).

## Conflitos textuais
1. Entenda as duas intenções: `git log --oneline -3 <branch>`, a nota de handoff de cada
   tarefa, o diff de cada lado (`git diff <base>...<branch> -- <arquivo>`).
2. Resolva preservando os requisitos válidos dos dois lados. Nunca `-X ours/theirs` em bloco,
   nunca escolha um lado porque é mais recente ou de determinado agente.
3. Lockfiles: regenere com o gerenciador do projeto depois de resolver o `package.json`.
4. Migrations com a mesma numeração: renumere a mais nova, nunca edite migration já aplicada.
5. Decisão de negócio incompatível (dois comportamentos diferentes para a mesma regra) sem
   fonte de verdade → pergunte à usuária com as duas opções e o impacto de cada uma.
6. `git add <arquivos resolvidos>` e `git commit --no-edit`; rode os gates de novo.
7. Desistir é seguro: `git merge --abort` (o backup ref do `integration.py merge` fica).

## Conflitos semânticos (sem conflito textual)
`predict` → `overlaps.risk_categories_touched_by_more_than_one` lista categorias tocadas por
mais de uma branch (schema, API, tipos, auth, design system). Para cada uma, verifique:
interfaces/tipos com o mesmo nome e formatos diferentes, rotas/URLs duplicadas, campos de
banco ou CMS divergentes, componentes reimplementados, regras de negócio contraditórias,
variáveis de ambiente novas. Typecheck e build pegam parte; o resto exige ler o código.
Inconsistência encontrada → corrigir na branch da tarefa (ou numa tarefa
`<objetivo>/compatibilizacao-DD-MM-AA`) e reintegrar.

## Quando parar e chamar a usuária
Lock de outra sessão · lote pendente aguardando aprovação · branch incompleta ou
desconhecida · conflito de regra de negócio · gates falhando sem correção clara ·
push da aprovar rejeitado · migration que precisaria rodar em produção.

## Relatório de aprovação (`assets/approval-report.md`)
Lista das tarefas integradas (branch, o que entrega), ordem usada, conflitos e como foram
resolvidos, validações com resultado, riscos, link do PR, link do preview, e a frase:
Termine com a lista numerada de `integration.py options` (formato abaixo) e peça: "Responda com o **número** do commit que você aprova (0 = ainda não)."

### Escolha numerada
Sempre que a usuária precisar escolher um commit (ou branch, tarefa, worktree), mostre opções numeradas e peça só o número:
```
1) 6a3909e · 🔀 merge(aprovar): integra blog/artigos-lista · 09/12 14:02  ← topo (recomendado)
2) 3f2b1c0 · 🔀 merge(aprovar): integra landing-page/hero · 09/12 13:40
0) ainda não aprovar
```
A opção 1 é o topo da aprovar e a única publicável como está; escolher outra significa publicar só até ali, e você deve explicar o que ficaria de fora antes de seguir. A resposta vira SHA com `integration.py confirm-approval --choice N` (sem digitar SHA).
