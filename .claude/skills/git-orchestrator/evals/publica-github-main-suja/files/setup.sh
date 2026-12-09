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
printf "export const title = \"Home nova\";\n" > src/home.ts
echo "export const cta = \"Fale com um advogado\";" > src/cta.ts
echo "API_KEY=abc123-secreta" > .env
