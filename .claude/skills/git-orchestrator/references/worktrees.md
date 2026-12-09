# Worktrees

Uma worktree é outra pasta do mesmo repositório: histórico compartilhado, arquivos isolados.
É o que permite vários agentes escreverem ao mesmo tempo sem pisar uns nos outros.

## Quando criar, quando reutilizar
| Situação | Ação |
|---|---|
| Tarefa nova enquanto outras sessões podem estar ativas | Criar worktree nova |
| Continuar uma tarefa que já tem worktree | Reutilizar a mesma pasta (`worktree.py find`) |
| Trocar de agente na mesma tarefa | Reutilizar, depois que o agente anterior parou |
| Só ler ou analisar o código | Não precisa |
| Testar uma solução alternativa | Worktree nova com `--variant` no nome |
| Integrar na aprovar | Worktree dedicada da aprovar (nunca integre no checkout principal) |

O Git não deixa a mesma branch aberta em duas worktrees. Isso é proteção: não force; abra a
pasta onde ela já está.

## Onde ficam
Padrão (independente de fornecedor): pasta irmã do projeto.
```
Projetos/
├── tolisoapp/                       checkout principal (fica em main, limpo)
└── tolisoapp-worktrees/
    ├── blog-seo-09-12-26/           branch blog/seo-09-12-26
    ├── cupons-ui-09-12-26/          branch cupons/ui-09-12-26
    └── aprovar/                     branch aprovar (só integração)
```
Configurável em `.git-orchestrator.json` (`worktreeRoot`). Vantagens: qualquer app abre a
pasta em modo Local, os nomes são previsíveis e nenhum app apaga a pasta ao arquivar uma
sessão. Caminhos curtos ajudam no Windows (limite de 260 caracteres em ferramentas antigas).

Worktrees criadas pelos apps também valem:
- Claude Code: `<repo>/.claude/worktrees/...` (o app pode limpá-las ao arquivar a sessão)
- Codex: `$CODEX_HOME/worktrees/...` (costuma começar em detached HEAD)
- Antigravity: modo "New Worktree"
`worktree.py list` mostra `managed_by`. Não remova worktree de outro app: use o próprio app.

## Criar
```bash
python "$SKILL_DIR/scripts/worktree.py" plan   --branch blog/seo-09-12-26
python "$SKILL_DIR/scripts/worktree.py" create --branch blog/seo-09-12-26 --execute
```
Branch nova nasce de `origin/<main>` (após `git fetch`), nunca da aprovar, para não arrastar
trabalho ainda não aprovado. Exceção: a tarefa depende de outra ainda não integrada → base
na branch da dependência e `registry.py upsert --depends-on <branch>`.

## Depois de criar: o ambiente
Worktree copia só arquivos versionados. Verifique e informe:
- **Dependências**: `node_modules`, `.venv` não vêm. Rode o instalador do projeto
  (`bun install`, `npm ci`, `pip install -r ...`) na pasta nova.
- **`.env`**: não vem (e não deve ir para o Git). Copiar exige autorização; prefira apontar o
  arquivo `.env.example`.
- **Portas**: dois `dev server` na porta 3000 colidem. Use outra porta na segunda worktree.
- **Banco e serviços externos**: são compartilhados entre worktrees. Migrations rodadas numa
  worktree afetam todas. Nunca rode migration em produção sem autorização.

## A sessão atual consegue trabalhar na pasta nova?
Um `cd` dentro de um comando não muda a pasta do app. Seja honesto:
- Se a ferramenta tem modo worktree nativo e a sessão pode se mover (ex.: Claude Code
  `EnterWorktree`), use-o e depois crie/abra a branch da convenção nele.
- Se não, faça o trabalho com caminhos absolutos/`git -C <pasta>` quando possível, ou diga:
  "Abra a pasta `<caminho>` no <app> em modo Local para continuar esta tarefa."

## Remover
Só na limpeza (release.md), com `worktree.py remove`, que recusa worktree suja, com commits
não publicados, bloqueada, principal ou de outro app. A branch continua existindo.
