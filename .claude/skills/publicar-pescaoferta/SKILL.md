---
name: publicar-pescaoferta
description: Atualiza pescaoferta.com com a versão publicada da main de giuliacarv/tolisoapp. Usa a sessão do cPanel no Edge, gera um ZIP Node.js, extrai pelo Gerenciador de Arquivos e troca a versão ativa com rollback. Use para publicar ou atualizar este site no cPanel.
---

# Publicar PescaOferta no cPanel

A criação desta skill não autoriza uma publicação. Execute a troca somente quando a solicitação atual autorizar publicar.

## Caminho rápido: token de API (padrão)

Use este caminho sempre que `_privado/cpanel.env` existir. Ele não abre navegador e devolve só um resumo.

1. **Leia as regras e baixe a revisão.** No checkout `giuliacarv/tolisoapp`, leia `AGENTS.md` e `RULES_GITHUB.md` e rode `git fetch origin main`. Publique o commit exato de `origin/main`, salvo se a responsável indicar outra revisão já publicada na main.
2. **Empacote.** Na raiz do checkout, rode `npx --yes --package=node@22.23.5 node <pasta-da-skill>/scripts/package.mjs origin/main`. Guarde o caminho do ZIP que ele imprime.
3. **Publique.** Rode `node <pasta-da-skill>/scripts/deploy.mjs <caminho-do-zip>`. O script envia o ZIP para `pescaoferta-releases`, extrai, confere `app.cjs` e `dist/`, renomeia a raiz ativa para backup, coloca a nova versão no lugar, reinicia por `tmp/restart.txt` e verifica o domínio. A verificação inclui home servindo os assets novos, `/ofertas`, sitemap, HTTP → HTTPS, `/admin` → login e arquivos internos não expostos. Se algo falhar, ele restaura a versão anterior sozinho e sai com erro.
4. **Relate.** Informe revisão, pasta de backup e resultado. Diga que fluxos autenticados não foram testados. Teste a busca no navegador só se a responsável pedir.

Para conferir o token e o site sem mudar nada, rode `node <pasta-da-skill>/scripts/deploy.mjs --check`.

Se o script recusar por itens desconhecidos na raiz ativa, mostre a lista à responsável antes de repetir com `--force`.

**Configuração (feita uma vez pela responsável).** No cPanel, em **Segurança → Gerenciar tokens de API**, ela cria um token com validade. Depois salva `_privado/cpanel.env` com as chaves:
- `CPANEL_HOST=pro119.dnspro.com.br:2083`
- `CPANEL_USER=pescaoferta`
- `CPANEL_TOKEN=...`
- `CPANEL_APP_ROOT=<raiz do app no Setup Node.js App, relativa à home>`

Nunca crie, leia em voz alta, imprima ou faça commit do token. A pasta `_privado/` é ignorada pelo Git.

## Plano B: pelo navegador

Use quando não houver token, ou quando o script falhar em um passo da API.


Peça à responsável que abra o cPanel no **Microsoft Edge** e entre na conta, caso ainda não esteja autenticada. Use a sessão que ela abriu e deixe com ela qualquer etapa de senha, código ou CAPTCHA. Se a sessão já estiver aberta, confirme em **Domínios** que `pescaoferta.com` é o domínio principal da conta `pescaoferta`. Use o Playwright remoto ligado ao Edge, inclusive para selecionar o ZIP local no diálogo de upload. A criação desta skill não autoriza uma publicação. Execute a troca somente quando a solicitação atual autorizar publicar.

Se o Claude Code não tiver acesso à aba do Edge, use o Playwright do checkout em uma sessão interativa persistente com `chromium.launch({ channel: "msedge", headless: false })`. Abra `https://pro119.dnspro.com.br:2083/` nessa janela, aguarde a responsável entrar e use a mesma sessão nas próximas etapas. Feche a janela criada ao terminar.

1. **Baixe a revisão publicada.** No checkout `giuliacarv/tolisoapp`, leia `AGENTS.md` e `RULES_GITHUB.md`, confira o remoto e rode `git fetch origin main`. Empacote o commit exato de `origin/main` sem usar a árvore local como fonte. Respeite outra revisão se a responsável indicar explicitamente uma versão publicada. Registre o hash. Os arquivos locais, inclusive mudanças em `aprovar`, ficam fora do build.
2. **Monte e teste o pacote.** Na raiz do checkout, rode `npx --yes --package=node@22.23.5 node <pasta-da-skill>/scripts/package.mjs origin/main`. O script exporta a revisão em uma pasta temporária, instala o lockfile Bun, cria o build SSR para Node e testa o pacote extraído com Node 22. Ele usa a origem `https://pescaoferta.com` e valida a configuração pública do projeto Supabase principal. O ZIP contém somente o runtime e os assets públicos. Use o caminho da saída informado pelo script. Se a verificação falhar, corrija a causa antes de subir arquivos.
3. **Prepare a versão no cPanel.** No **Setup Node.js App**, anote a raiz ativa, o arquivo de entrada e a versão do Node. Pelo **Gerenciador de Arquivos → pasta `pescaoferta-releases`**, faça upload do ZIP fora de `public_html`. Confirme 100%, selecione o arquivo e clique em **Extrair** na pasta de releases. Se o clique no botão de extração ficar sem efeito, acione **Extract Files** com Enter e confirme o resultado. Abra a pasta da nova versão, confirme `app.cjs`, `package.json`, `dist/server` e `dist/client` e confira que o ZIP não foi extraído sobre a versão ativa.
4. **Troque a versão ativa.** Use o app existente no Node.js Selector, em modo Production, domínio `pescaoferta.com`, caminho `/`, Node 22 e entrada `app.cjs`. Aponte a raiz para a nova versão se o painel oferecer edição. Se a raiz for fixa, mova a pasta ativa para um nome de backup na mesma pasta privada e renomeie a nova versão para o caminho que o app já usa. Preserve as variáveis já configuradas no painel. Reinicie o app. Se a troca ou o restart falhar, restaure a raiz anterior e reinicie. Guarde o ZIP e a última versão funcional para rollback.
5. **Verifique no domínio.** Confirme HTTP → HTTPS, home, `/ofertas`, CSS/JS, sitemap de `pescaoferta.com` e redirecionamento de `/admin` para o login anônimo. No Edge, teste a busca com um termo público. Confira que `/app.cjs` e `/dist/server/server.js` não são servidos. Se a nova versão falhar, restaure a anterior e verifique o domínio novamente. Informe revisão, pasta, resultado e qualquer fluxo autenticado que não foi testado.

Essa atualização usa o domínio e o app existentes. Mudanças em DNS, SSL, Supabase, credenciais, identidade visual, branches ou serviços externos precisam de escopo próprio. Se não houver app existente ou conta correta, preserve a versão servida e relate o ponto que impediu a troca.
