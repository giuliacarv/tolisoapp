# EconomizAI

Aplicação em desenvolvimento para descoberta de ofertas e cupons. **Lovable não pode ser usado**: sem Cloud, ferramentas, hospedagem, plugins ou telemetria. Infraestrutura escolhida: Supabase direto + Netlify, nas contas do app `app1@grupometha.com.br`.

## Estado atual — 01/12/2026

- Build independente: Vite, TanStack Start, React e Tailwind com adaptador oficial Netlify.
- Catálogo: REST conectado ao Supabase independente `rgheplnxfngudbezgykg` (organização App ToLiso, projeto app1 Projects). Duas lojas e seis categorias cadastradas; zero ofertas e cupons reais publicados.
- Login, cadastro, confirmação, recuperação, redefinição e logout: implementação por funções de servidor, com cookies de sessão HttpOnly. A validação integral com e-mail real ainda está pendente.
- Painel em `/minha-conta`: perfil, favoritos e até 12 produtos vistos, com persistência por usuário e RLS. Importação de favoritos locais é explícita.
- Visitantes: favoritos e histórico continuam locais. Ambientes sem configuração exibem catálogo demonstrativo identificado; configuração parcial/inválida gera erro.
- Créditos, pagamentos, resgates, IA e comparação automática: não operacionais. Não são benefícios ou saldos reais.

## Desenvolvimento

Requisitos: Bun e Node 22.12+ (ou Node 24+).

```sh
bun install
bun run dev
```

O servidor usa `http://127.0.0.1:8080`. Configuração pública em `.env.local` (ignorado pelo Git):

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY` (ou `VITE_SUPABASE_ANON_KEY` legada)
- `VITE_SITE_URL`: origem pública sem barra final; em builds Netlify, a variável `URL` é usada como alternativa.

Nunca usar service role, chaves secretas ou credenciais SMTP em variáveis `VITE_*`.

## Contas e banco

Consulte [db/README.md](db/README.md) e o [estado da implementação](docs/usuario-final-mvp.md).

O provedor de e-mail/senha e a confirmação de e-mail estão habilitados. Retornos locais foram configurados no Auth para o callback nas portas 8080/8081. O SMTP próprio foi salvo e sua ativação foi conferida no painel: `mail.grupometha.com.br:465`, remetente `app1@grupometha.com.br`. A conexão TLS local passou, mas a autenticação SMTP e a entrega de confirmação/recuperação ainda dependem do teste de cadastro real. Não desativar a confirmação para contornar falhas de envio.

A conta Netlify conectada ao agente ainda não é a conta `app1@grupometha.com.br`. Nenhum site/deploy foi criado nesta entrega. Na publicação, configurar variáveis, Site URL e callbacks com a origem final e validar os fluxos reais.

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
