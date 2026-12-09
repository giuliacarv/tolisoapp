# Quality gates do pescaoferta.com

Use a Matriz de Testes em _bmad-output/test-matrix.md como fonte canônica. Para mudanças de aplicação, leia o README e o módulo afetado antes de editar.

## Sequência para alteração significativa

1. Conferir Git e diff sem limpar alterações existentes.
2. Reproduzir a falha ou medir a linha de base.
3. Executar verificações focadas; para requisito sem cobertura, propor teste só se autorizado pelo pedido/projeto.
4. Executar TypeScript, lint, Vitest e build proporcionais à superfície alterada.
5. Em UI, usar Playwright e inspecionar estados responsivos; não alterar snapshots para esconder diferença.
6. Revisar segurança, contratos, logs e estados vazios/erro.
7. Registrar comando, status e limitações no backlog e current-state.

Comandos:

- bunx tsc --noEmit
- bun run lint
- bunx vitest run
- bun run build
- bun run test:visual
- bun run catalog:check

catalog:check é GET-only e precisa de configuração pública. Uma tabela vazia é um resultado; variável ausente é bloqueio de configuração. Nunca use service_role.

## Regras de parada

- Não publicar, migrar ou escrever em produção por uma verificação local.
- Não declarar uma integração real com base em mocks, respostas interceptadas, presença de código ou build.
- Após três hipóteses sem progresso, pare, recupere evidência e reavalie a arquitetura.
- Continuidade entre agentes exige tarefa/branch/worktree, arquivos, dependências, estado, última verificação, próximo passo, bloqueios e evidências.
