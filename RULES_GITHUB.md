<!-- rules-version: 1.1 -->

# 📜 Regras de versionamento — Tô Liso

Responsável: **Giulia**. Leia antes de commit, push, PR ou edição do README.
Decisão de 09/12/2026 (substitui a de 08/12/2026 "somente `main` e `aprovar`"):
**uma branch por sessão + PR para `aprovar`; só a Giulia mescla na `main`.**
Motivo: as sessões do Claude Code na nuvem sempre nascem numa branch própria
(`claude/...`) e não conseguiam cumprir a regra antiga; o trabalho delas ficava
solto e era copiado à mão, com risco de perda e de uma sessão sobrescrever outra.

## 1. Branches (linhas de trabalho)

```mermaid
flowchart LR
    A["🤖 Sessão (nuvem, Antigravity, Codex, Claude local)"] --> B["⚪ branch da sessão"]
    B -- "PR" --> C["🟡 aprovar"]
    C -- "PR · só a Giulia mescla" --> D["🟢 main"]
    classDef ag fill:#E0E7FF,stroke:#4F46E5,color:#1E1B4B
    classDef br fill:#FCE7F3,stroke:#DB2777,color:#831843
    classDef ap fill:#FEF3C7,stroke:#D97706,color:#78350F
    classDef ma fill:#D1FAE5,stroke:#059669,color:#064E3B
    class A ag
    class B br
    class C ap
    class D ma
```

| Branch                                     | Papel                     | Regra                                                         |
| ------------------------------------------ | ------------------------- | ------------------------------------------------------------- |
| `main`                                     | Versão aprovada           | Sem push direto. Só recebe o PR `aprovar → main` que a Giulia mescla. |
| `aprovar`                                  | Fila de aprovação (padrão) | Recebe os PRs das sessões. Nunca é apagada nem reescrita.     |
| `claude/*`                                 | Sessão do Claude Code na nuvem | Use a branch que a sessão recebeu. PR para `aprovar`.     |
| `antigravity/<tema>`, `codex/<tema>`, `claude-local/<tema>` | Sessão no computador | Criada a partir de `origin/aprovar`. PR para `aprovar`. |

**Regras:**

1. **Uma branch por sessão.** Toda sessão começa a partir da `aprovar` atual e
   trabalha só na sua branch. Nunca trabalhe na branch de outra sessão.
2. **PR para `aprovar`, nunca para `main`.** Ao terminar (ou ao parar no meio),
   faça commit + push da sua branch e abra ou atualize o PR para `aprovar`.
3. **Uma sessão por pasta no computador.** Para duas ferramentas ao mesmo tempo,
   cada uma usa o seu `git worktree` (cópia da pasta ligada ao mesmo repositório):
   `git worktree add ../ToLiso_Git-<agente> -b <agente>/<tema> origin/aprovar`.
4. **Ao começar, rode `git status`.** Se houver alterações sem commit que não são
   suas, não mexa nelas nem as misture com o seu trabalho: avise a Giulia.
5. **Conflito no PR:** traga a `aprovar` para a sua branch por merge normal
   (`git merge origin/aprovar`), resolva preservando o trabalho das duas partes
   e rode os testes. Nunca descarte o lado do outro para "ganhar".
6. **Branches antigas** são preservadas até a Giulia autorizar a remoção, depois
   de conferir que todos os commits delas já estão na `aprovar`.

```sh
git status
git fetch origin
git switch -c <agente>/<tema> origin/aprovar   # na nuvem, use a branch já recebida
```

Nunca use reset destrutivo, force push, rebase, amend ou squash para reescrever
histórico publicado. Depois que a Giulia mesclar na `main`, sincronize a
`aprovar` com `origin/main` por fast-forward ou merge normal.

## 2. Autorização e segurança

A Giulia autorizou publicar as atualizações no GitHub por PR para a `aprovar`. Isso não autoriza merge na `main`, deploy, migration, alteração
de dados reais nem troca de conta. A infraestrutura continua Supabase direto
e Netlify na equipe pessoal autorizada `giuliajcarva`.

**Decisão de 09/12/2026:** somente a Giulia faz o merge `aprovar → main`.
A autorização condicional de 08/12/2026 para agentes mesclarem na `main` foi
revogada. Agentes preparam o PR e avisam; não mesclam, mesmo com testes verdes.

`aprovar` nunca deve ficar atrás da `main`. Imediatamente após cada merge,
faça fetch e fast-forward de `aprovar` para `origin/main`, depois publique
`aprovar`. As duas podem ficar iguais até a próxima melhoria ou correção.
Se a `main` não for ancestral, integre-a em `aprovar` por merge normal,
resolva os conflitos e repita os gates antes de concluir o PR.

Em 08/12/2026, a Giulia informou que não tem e não pretende contratar GitHub
Pro. O repositório existente permanece público para conservar os bloqueios
remotos de branches no plano gratuito. Esta decisão específica prevalece
sobre o padrão de repositório privado da skill de versionamento. O código é
visível publicamente; segredos e dados privados continuam fora do Git.

Antes do envio, remover o acesso do Lovable a este repositório e verificar a
ausência do vínculo antigo. Não reativar serviços Lovable. Nunca publicar
segredos, arquivos `.env` preenchidos, dados de clientes ou artefatos locais.
Use `_privado/` para material privado, ignorado pelo Git. Exemplos de ambiente
sem credenciais podem ser versionados.

## 3. Commits (registros de versão)

Preserve mudanças encontradas em um commit separado, após revisar os arquivos.
Não atribua sua autoria às alterações anteriores. Assine no corpo:

```text
🔧 chore(escopo): resumo em até 72 caracteres [Codex]

O quê: alteração concreta.
Por quê: motivo e origem.

Agente: Codex
```

A assinatura acima identifica a ferramenta; não representa assinatura
criptográfica. No Windows, grave a mensagem em arquivo temporário e use
`git commit -F <arquivo>`. Nunca inclua segredos na mensagem ou na saída.
Antes do handoff, publique o checkpoint em `aprovar`; se houver bloqueio,
registre o motivo sem declarar a publicação concluída.

## 4. Aprovação (PR, pedido de revisão)

Mantenha um único PR aberto de `aprovar` para `main`. Atualize README
(Atualizações, até cinco entradas) e CHANGELOG ao preparar o pacote de revisão.
Use `.github/pull_request_template.md` e título `🚀 Aprovação: <resumo>`.
Relate origem, efeito, prós, contras, riscos, testes e limites conhecidos.
Agentes **não** fazem esse merge: avisam a Giulia que o PR está pronto.
Agentes podem mesclar PRs de sessões em `aprovar` quando não houver conflito
e os gates passarem; com conflito, resolvem conforme a seção 1.
Somente merge commit é permitido; `aprovar` não é apagada após a aprovação.

## 5. Proteções

- Regras no GitHub (`.github/rulesets/`): `main` exige PR e bloqueia exclusão e
  force push; `aprovar` bloqueia exclusão e force push; só são aceitas branches
  `main`, `aprovar`, `claude/*`, `antigravity/*`, `codex/*` e `claude-local/*`.
  Os arquivos JSON só valem depois de aplicados no GitHub (Settings → Rules).
- `.githooks/pre-commit` bloqueia commit direto em `main`; `.githooks/pre-push`
  bloqueia push para `main`, exclusão de branch e reescrita de histórico. Ative
  em cada clone com `git config core.hooksPath .githooks`.
- `.claude/settings.json` e `.codex/settings.json` negam push na `main`, force
  push e exclusão de branch remota.
- Hooks locais podem ser desativados por quem controla o computador; a trava
  real é a regra ativa no GitHub. Só a Giulia mesclar na `main` é regra escrita.

**Pró:** nenhuma sessão sobrescreve outra e todo trabalho fica visível num PR.
**Contra:** mais PRs pequenos para acompanhar. O README preserva sua
documentação existente; requisitos e status continuam em `_bmad-output/`.

## 6. Antes de publicar

- Confirmar que está na branch da sessão (nunca `main`), remoto correto e desvinculação do Lovable.
- Revisar o conteúdo e procurar segredos e arquivos pesados.
- Executar tipos, lint, unitários, build e visual conforme o ambiente permitir.
- Não atualizar snapshots para esconder falhas; registrar referências pendentes.
- Conferir assinatura, diff e estado limpo; publicar sem reescrever histórico.
- Confirmar no GitHub o commit recebido e o PR para `aprovar`.
