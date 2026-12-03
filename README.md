# EconomizAI

Aplicação em desenvolvimento para descoberta de ofertas e cupons. **Lovable não pode ser usado**: sem Cloud, ferramentas, hospedagem, plugins ou telemetria. Infraestrutura escolhida: Supabase direto + Netlify, nas contas do app `app1@grupometha.com.br`.

## Estado atual — 03/12/2026

- Build independente: Vite, TanStack Start, React e Tailwind com adaptador oficial Netlify.
- Catálogo: REST conectado ao Supabase independente `rgheplnxfngudbezgykg` (organização App ToLiso, projeto app1 Projects). Duas lojas e seis categorias cadastradas; zero ofertas e cupons reais publicados.
- Login, cadastro, confirmação, recuperação, redefinição e logout: implementação por funções de servidor, com cookies de sessão HttpOnly. A responsável confirmou que recebe o código de cadastro; a captura anexada mostra uma sessão autenticada no painel público. Recuperação, novo login, renovação e logout ainda precisam de homologação real.
- Painel em `/minha-conta`: perfil, favoritos e até 12 produtos vistos, com persistência por usuário e RLS. Importação de favoritos locais é explícita. Nesta leitura do Supabase, produtos/cupons e as tabelas de perfil/favoritos/histórico estavam sem registros; não inserir fixtures comerciais no ambiente ativo.
- Visitantes: favoritos e histórico continuam locais. Ambientes sem configuração exibem catálogo demonstrativo identificado; configuração parcial/inválida gera erro.
- Créditos, pagamentos, resgates, IA e comparação automática: não operacionais. Não são benefícios ou saldos reais.

## Engenharia compartilhada

O contexto canônico do MVP, requisitos, inventário, backlog, evidências e próxima atividade ficam em [_bmad-output/README.md](_bmad-output/README.md). As instruções do workspace estão em [AGENTS.md](AGENTS.md); Claude Code usa o adaptador curto [CLAUDE.md](CLAUDE.md). Codex e Antigravity descobrem as skills em .agents/skills; o espelho de Claude é sincronizado e verificado com bun run sync:agent-skills e bun run check:agent-skills.

## Desenvolvimento

Requisitos: Bun e Node 22.12+ (ou Node 24+).

```sh
bun install
bun run dev
```

No Windows, `bun run build:local-launcher` cria `ToLisoApp Local.pyw` e um atalho na Área de Trabalho, além de instalar um atalho na pasta Inicializar do usuário. Depois de entrar no Windows, o lançador inicia o servidor em `http://127.0.0.1:8080` e abre o navegador automaticamente. Fixe o atalho da Área de Trabalho na barra de tarefas para iniciar manualmente. A janela do lançador mostra erros e o caminho do log, e permite parar o servidor. Para desativar a inicialização automática, remova `ToLisoApp Local.lnk` da pasta Inicializar. O lançador usa o catálogo demonstrativo e não conecta ao Supabase.

## Graphify (Codex)

O Graphify é uma ferramenta auxiliar independente do Bun. Requer Python 3.11.5–3.14 e `uv`; a skill e as instruções de projeto ficam versionadas em `.codex/skills/graphify/` e `AGENTS.md`. O agente deve ativá-lo automaticamente em tarefas de arquitetura, fluxos entre módulos, investigação de bugs multi-arquivo e análise de impacto; também pode ser invocado explicitamente com `$graphify`.

Instale o CLI com suporte aos esquemas SQL do projeto:

```sh
uv tool install "graphifyy[sql]"
```

Gere o grafo inicial somente a partir de código e SQL, sem chamada a modelo:

```sh
graphify extract . --code-only
graphify cluster-only . --no-label
```

`graphify-out/` é local e ignorado pelo Git. Depois da geração inicial, atualize o grafo com `graphify update .`. A extração padrão de documentos e arquivos multimídia faz uma etapa semântica com modelo; `--code-only` mantém a indexação local e sem esse processamento.

O servidor usa `http://127.0.0.1:8080`. Configuração pública em `.env.local` (ignorado pelo Git):

O workspace canônico desta execução é C:\Users\Usuário\Documents\ToLiso_Git, em disco local. A configuração especial de polling em vite.config.ts continua condicionada à raiz histórica G:\Meu Drive; ela não está ativa neste workspace. Use ECONOMIZAI_DEV_PORT para escolher outra porta se a 8080 estiver ocupada.

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY` (ou `VITE_SUPABASE_ANON_KEY` legada)
- `VITE_SITE_URL`: origem pública sem barra final; em builds Netlify, a variável `URL` é usada como alternativa.

Nunca usar service role, chaves secretas ou credenciais SMTP em variáveis `VITE_*`.

## Contas e banco

Consulte [db/README.md](db/README.md) e o [estado da implementação](docs/usuario-final-mvp.md).

O provedor de e-mail/senha e a confirmação de e-mail estão habilitados. A responsável agora confirma que o código de cadastro chega ao destinatário. Não desativar a confirmação para contornar falhas de envio. O reset de senha ainda precisa ser testado separadamente.

Existe um deploy ativo em `https://economizai-i6yg.netlify.app`; o smoke HTTP confirmou as rotas de conta e cabeçalhos privados sem cache compartilhado. A conexão Netlify consultada pelo agente, porém, está numa equipe pessoal de um membro, e não na conta de infraestrutura `app1@grupometha.com.br` definida para o projeto. Não alterar variáveis nem publicar por essa conexão. Reconectar à conta autorizada antes de qualquer operação remota.

## Validação

```sh
bunx tsc --noEmit
bun run lint
bunx vitest run
bun run build
bun run test:visual
bun run catalog:check
```

Os testes visuais usam catálogo demonstrativo por padrão, sem dados de produção. `PW_LIVE_BACKEND=1` permite uma execução explícita contra o backend configurado; não usar usuários ou ofertas falsas em produção para preencher snapshots.

A existência desses comandos não comprova aprovação. A validação desta implementação está registrada no documento de estado.

## Arquitetura

- `src/domain/`: regras puras e validação.
- `src/services/`: acesso ao catálogo e funções de servidor para contas.
- `src/hooks/`: orquestração e cache separado por usuário.
- `src/components/home3/`: design system **Solaris** compartilhado (homepage, `SolPageShell`, `SolPageHero`, header, rodapé, cards e estados vazios usados em todas as rotas).
- `src/routes/minha-conta.tsx`: área privada.
- `db/`: SQL versionado e verificação transacional de isolamento.
- `netlify.toml`: build SSR com saída `dist/client`, sem rewrite de SPA.

Preservar o trabalho local anterior. Não fazer push à branch com sync antigo antes de desligar o vínculo com Lovable; não reescrever histórico publicado.
