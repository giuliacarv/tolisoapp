# Taxonomia e nomes de branch

## Convenção
`<objetivo-macro>/<tarefa>-DD-MM-AA`. Exemplos: `blog/seo-09-12-26`, `ofertas/importacao-09-12-26`,
`admin/permissoes-10-12-26`, `branding/design-system-09-12-26`.

- Minúsculas, sem acento, hífen entre palavras, uma barra entre objetivo e tarefa.
- Data da criação, fuso `America/Sao_Paulo` (configurável em `.git-orchestrator.json`).
- Sem nome de ferramenta e sem ID de chat: a tarefa sobrevive à troca de agente.
- `main`, `master`, `aprovar` e `HEAD` nunca são objetivos.
- Duas implementações alternativas da mesma tarefa convivendo: `--variant`
  (`blog/seo-abordagem-b-09-12-26`). Use só quando a usuária quer comparar soluções.

`branch_name.py suggest` normaliza, valida com `git check-ref-format`, verifica colisão local
e remota e procura tarefas parecidas. Ele não decide sozinho: você decide com o contexto.

## Como classificar (objetivo × tarefa)
O objetivo é **para quê** a mudança existe (o domínio de produto), a tarefa é **o quê** está
sendo feito. Não classifique pelo primeiro arquivo tocado.

1. Leia o pedido e, se já houver alterações, os diffs (não só os nomes de arquivo).
2. Rode `branch_name.py taxonomy`: reaproveite objetivos que já existem (`blog` em vez de
   criar `conteudo` ou `marketing` para a mesma coisa). Aliases podem ir em
   `.git-orchestrator.json` → `taxonomy`.
3. Escolha o objetivo predominante. Exemplo: metadados, canonical, sitemap e dados
   estruturados de artigos → objetivo `blog`, tarefa `seo` (não `seo/blog`, não `marketing`).
4. Se houver objetivos secundários independentes no mesmo pedido, são tarefas separadas.
5. Nome de tarefa curto e estável (2 a 4 palavras): `seo`, `importacao-csv`, `filtros-preco`.

Objetivos típicos (exemplos, não lista fechada): blog, ofertas, cupons, admin, branding,
frontend, autenticacao, creditos, comunidade, analytics, infraestrutura, integracoes,
seguranca, documentacao. Prefira o vocabulário que o próprio projeto já usa (pastas, docs).

Confiança baixa → proponha a classificação em uma linha e siga se a usuária não objetar;
se houver alterações de autoria incerta envolvidas, não movimente nada antes de confirmar.

## Reutilização (`decision` do suggest)
| decision | O que fazer |
|---|---|
| `reuse-existing` | Mesma tarefa já existe (mesmo nome, ou mesma tarefa com outra data). Retome-a. Nunca crie outra com a data de hoje. |
| `confirm-with-context` | Há tarefa parecida ou objetivo quase igual. Compare o escopo (log e diff da existente). Mesma coisa → reutilize. Diferente → crie e explique a diferença. |
| `create` | Pode criar. |
| `blocked` | Nome inválido ou colisão. Leia `problems` e `directory_file_conflicts`. |

## Colisão pasta/arquivo
O Git não permite `blog` e `blog/seo-09-12-26` ao mesmo tempo (uma referência não pode ser
arquivo e pasta). Se já existe uma branch física `blog`:
- não apague nem renomeie automaticamente (pode ter histórico importante);
- mostre o conteúdo exclusivo dela (`git log origin/main..blog`);
- proponha: integrar o que for útil e depois renomeá-la para `blog/base` (crítico: precisa de
  autorização), ou usar outro objetivo temporariamente.

## Branches criadas por ferramentas
Nomes como `claude/eager-mendel-x`, `codex/...`, `claude-local/checkpoint-09-12` não seguem a
convenção. Não renomeie branches remotas (quebra PRs e outras sessões). Classifique o
conteúdo, registre a correspondência no registro e, se a tarefa continuar, crie a branch da
convenção a partir dela (`git branch blog/seo-09-12-26 origin/claude/eager-mendel-x`). Ver
legacy-recovery.md, cenários G e H.

## Branch macro real
Se a usuária realmente precisar de uma branch de integração por objetivo (ex.: vários
pedaços do blog que só fazem sentido juntos), use `blog/base` ou `epic/blog`, depois de checar
colisões. Na maioria dos casos a `aprovar` já cumpre esse papel.
