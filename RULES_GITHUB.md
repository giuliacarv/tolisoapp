<!-- rules-version: 1.1 -->

# 📜 Regras de versionamento — Tô Liso

Responsável: **Giulia**. Leia antes de commit, push, PR ou edição do README.
Decisão de 08/12/2026: somente `main` e `aprovar` são permitidas. Esta decisão
substitui as exceções da skill que permitiam branches por agente ou por tarefa.

## 1. Branches (linhas de trabalho)

| Branch    | Papel              | Regra                                                                       |
| --------- | ------------------ | --------------------------------------------------------------------------- |
| `main`    | Versão incorporada | Sem push direto. Recebe melhorias/correções por PR sob as condições abaixo. |
| `aprovar` | Trabalho e revisão | Branch padrão; recebe os commits dos agentes.                               |

É proibido criar qualquer outra branch, inclusive `codex/*`, `feature/*`,
`fix/*`, branches temporárias e branches de sessão na nuvem. Não publicar
branches antigas. Um agente por vez neste checkout; não criar branches para
trabalho paralelo. Se `aprovar` estiver ausente, somente ela pode ser criada.

Branches antigas são preservadas até decisão explícita da Giulia sobre sua
remoção, depois de conferir commits exclusivos e outros worktrees.

```sh
git status
git fetch origin
git switch aprovar
git pull --ff-only origin aprovar
```

Se houver divergência ou alterações locais, preserve o trabalho antes de
sincronizar. Nunca use reset destrutivo, force push, rebase, amend ou squash
para reescrever histórico publicado. Após aprovação, incorpore `origin/main`
na `aprovar` por merge normal e publique somente `aprovar`.

## 2. Autorização e segurança

A Giulia autorizou nesta tarefa salvar e publicar as atualizações no GitHub
pela `aprovar`. Isso não autoriza merge na `main`, deploy, migration, alteração
de dados reais nem troca de conta. A infraestrutura continua Supabase direto
e Netlify na equipe pessoal autorizada `giuliajcarva`.

**Autorização posterior de 08/12/2026:** a Giulia autorizou incorporar
`aprovar` na `main` desde que seja sua versão evoluída, com melhorias ou
correções. Agentes podem executar esse merge por PR quando a `main` atual
for ancestral de `aprovar`, o lote tiver melhorias/correções identificadas,
não houver conflitos e as verificações de qualidade do commit exato passarem.
Ancestralidade preserva histórico, mas não prova sozinha ausência de regressão;
os testes e limites conhecidos devem continuar registrados no PR.
Essa autorização prevalece sobre a proibição anterior de executar o merge;
não autoriza deploy, migration ou escrita de dados.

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
Agentes podem concluir o merge sob a autorização condicional da Giulia
registrada na seção 2; não ignorar conflitos, falhas ou limites materiais.
Somente merge commit é permitido; `aprovar` não é apagada após a aprovação.

## 5. Proteções

- Regras no GitHub devem bloquear criação/atualização de branches diferentes
  de `main` e `aprovar`, sem exceções de bypass (dispensa da regra).
- `main` exige PR; as duas branches devem bloquear exclusão e force push.
- `.githooks/pre-commit` e `.githooks/pre-push` rejeitam commits fora de
  `aprovar` e envios fora de `refs/heads/aprovar`. Ative em cada clone com
  `git config core.hooksPath .githooks`.
- Hooks locais podem ser desativados por quem controla o computador e não
  impedem o comando local `git branch`; a trava de criação remota depende
  das regras efetivamente ativas no GitHub e do plano contratado.
- `.codex/settings.json` contém padrões de negação para ferramentas que
  reconhecem esse formato; não se presume que seja uma proteção do Codex.

**Pró:** revisão centralizada e histórico preservado. **Contra:** agentes devem
coordenar suas edições na mesma branch; branches antigas exigem revisão antes
de remoção. O README preserva sua documentação existente; requisitos e status
continuam exclusivamente em `_bmad-output/`.

## 6. Antes de publicar

- Confirmar branch `aprovar`, remoto correto e desvinculação do Lovable.
- Revisar o conteúdo e procurar segredos e arquivos pesados.
- Executar tipos, lint, unitários, build e visual conforme o ambiente permitir.
- Não atualizar snapshots para esconder falhas; registrar referências pendentes.
- Conferir assinatura, diff e estado limpo; publicar sem reescrever histórico.
- Confirmar no GitHub o commit recebido e o PR para revisão da Giulia.
