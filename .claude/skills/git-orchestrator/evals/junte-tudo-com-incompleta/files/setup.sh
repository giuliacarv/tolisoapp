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
git switch -q -c landing-page/hero-secao-01-12-26 main
echo "export const hero = 1;" > src/hero.ts; git add -A; git commit -q -m "feat(landing): hero"; git push -q -u origin landing-page/hero-secao-01-12-26
git switch -q -c blog/artigos-lista-02-12-26 main
echo "export const posts = [];" > src/posts.ts; git add -A; git commit -q -m "feat(blog): lista"; git push -q -u origin blog/artigos-lista-02-12-26
git switch -q -c formulario/contato-03-12-26 main
echo "// TODO: validar campos" > src/form.ts; git add -A; git commit -q -m "wip: checkpoint formulário (incompleto, não funciona)"; git push -q -u origin formulario/contato-03-12-26
git switch -q main
