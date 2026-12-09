# Regras de Git/GitHub (v2)

1. A `main` é protegida: nada é commitado nem enviado direto a ela. Só entra por PR vindo da `aprovar`, depois da aprovação explícita da responsável para o commit exato.
2. `aprovar` é o nome fixo da branch de integração. Não renomear, não apagar, sem force push.
3. Trabalho acontece em branches `objetivo/tarefa-DD-MM-AA` (data de criação, fuso America/Sao_Paulo). Retomar uma tarefa reutiliza a branch.
4. Uma tarefa por branch e por worktree. Worktrees em `<projeto>-worktrees/<tarefa>`.
5. Branches criadas por plataformas (`claude/*`, `codex/*`) são aceitas e tratadas como candidatas à integração.
6. Integração na `aprovar` é feita por um agente por vez, com validação do resultado, e termina em PR único para a main.
7. O PR para a main usa merge commit (nunca squash/rebase).
8. Proibido: `reset --hard`, `clean -fd`, `push --force`, `branch -D`, `worktree remove --force`, `git add .` sem checar o escopo, commitar `.env`/credenciais.
9. Exclusão de branches e worktrees só com lista autorizada.
10. Migrations em produção só com autorização específica.
