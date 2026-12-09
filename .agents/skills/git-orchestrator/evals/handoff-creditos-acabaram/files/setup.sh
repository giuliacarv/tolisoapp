#!/usr/bin/env bash
set -eu
# Cria repositório descartável em ./repo com remoto bare ./remote.git
export GIT_CONFIG_GLOBAL=/dev/null GIT_AUTHOR_NAME=Dev GIT_AUTHOR_EMAIL=dev@example.com GIT_COMMITTER_NAME=Dev GIT_COMMITTER_EMAIL=dev@example.com
rm -rf repo remote.git
git init -q --bare -b main remote.git
git clone -q remote.git repo 2>/dev/null
cd repo
git config user.name Dev; git config user.email dev@example.com
mkdir -p src
echo "# Site" > README.md
printf "export const title = \"Home\";\n" > src/home.ts
printf "{\"name\":\"site\",\"scripts\":{\"build\":\"echo build ok\"}}\n" > package.json
git add -A; git commit -q -m "chore: inicial"; git push -q -u origin main
git switch -q -c landing-page/depoimentos-05-12-26 main
git push -q -u origin landing-page/depoimentos-05-12-26
git switch -q main
git worktree add -q ../repo-worktrees/depoimentos landing-page/depoimentos-05-12-26
cd ../repo-worktrees/depoimentos
echo "export const depoimentos = [{ nome: 'Ana' }];" > src/depoimentos.ts
echo "export const depoimentos2 = 'em andamento'" >> src/home.ts
