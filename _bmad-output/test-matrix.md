# Matriz de testes e qualidade

## Comandos existentes

| Escopo | Comando | O que comprova | Limite |
| --- | --- | --- | --- |
| Descoberta de skills | bun run check:agent-skills | Cópias geradas de Claude têm arquivos idênticos por SHA-256 à fonte .agents/skills | Não inicia uma nova sessão Claude nem prova a interface de Antigravity. |
| TypeScript | bunx tsc --noEmit | Tipos das aplicações/rotas incluídas na configuração | Não testa dados ou integração real. |
| Lint | bun run lint | Regras ESLint configuradas | Avisos existentes devem ser relatados; não equivalem a segurança. |
| Unidade/integração | bunx vitest run | Contratos cobertos em tests/unit e tests/integration | Mocks não provam oferta real, SMTP ou deploy. |
| Build | bun run build | Artefato client e SSR para adaptador Netlify | Não publica nem prova hospedagem ou origem. |
| Navegador | bun run test:visual | Jornada e referências de tests/visual em servidor Playwright | Os fixtures usam demonstração isolada por padrão; snapshots não são atualizados por padrão. |
| Acessibilidade básica | `bun run test:visual` e varredura axe temporária | Foco do menu, contraste de texto tintado em nove rotas e em opção focada do seletor, rótulo acessível e referências ARIA; axe-core 4.14.1 percorreu 16 rotas em Chromium, Firefox e WebKit, sem violações reportadas | Resultados de contraste incompletos em fundos complexos; não substitui leitor de tela nem revisão integral ou preferências de teclado do Safari. |
| Catálogo REST | bun run catalog:check | Consultas GET de leitura nas quatro tabelas públicas, sem segredo no output | Requer URL e chave pública no ambiente; zero rows é resultado válido. |
| Fonte editorial | bun run catalog:sql | Preparação local de SQL a partir do manifesto | Não executa SQL nem confirma validade comercial. |
| Segurança DB | db/verify-user-isolation.sql | Teste transacional remoto com fixtures revertidos, conforme relatório existente | Só executar em ambiente identificado, com plano de rollback; esta missão não reexecuta. |

## Resultado desta missão

- `bunx tsc --noEmit`: passou também nesta rodada de contraste, sem alterar o lockfile; historicamente, a primeira tentativa sem `node_modules` falhou ao resolver `vite/client` antes de `bun install --frozen-lockfile` instalar as dependências já fixadas.
- `bun run lint`: passou nesta rodada; o ignore `.claude/**` segue necessário porque o mirror contém bundles upstream com formatação própria.
- `bunx vitest run`: 14 arquivos e 75 testes passaram.
- `bun run build`: build client e SSR Netlify passou nesta rodada.
- `bun run test:visual`: 104/104 testes passaram em 7,8 minutos, em desktop, mobile, 280 px e 1920 px. A regressão de contraste agora mede nove rotas e uma opção focada no seletor de assunto; os testes também cobrem foco de menu móvel, nome acessível do atalho de créditos e referências `aria-describedby`. O mismatch SSR/client anterior em `HeroProof` permanece resolvido. Snapshots não são atualizados.
- Axe-core 4.14.1 percorreu 16 rotas em Chromium, Firefox e WebKit (48 combinações), com zero violações reportadas. Depois da correção no `FormControl`, as referências ARIA antes marcadas para revisão desapareceram. O menu por Escape devolveu foco ao toggle nas três engines. Em Chromium e Firefox, o primeiro Tab focou o link de salto. No runner padrão WebKit/Windows, o primeiro Tab em `/`, `/ofertas` e `/entrar` focou `#sol-search`, `#busca-catalogo` e o campo de e-mail, respectivamente, saltando esse link; preferências do Safari/macOS continuam sem avaliação.
- Varredura DOM complementar de contraste pós-hidratação no Chromium percorreu as 16 rotas, mediu 989 nós de texto visíveis e não encontrou pares abaixo de 4,5:1 para texto comum ou 3:1 para texto grande. A conversão de cores foi feita pelo canvas do navegador para incluir tokens `oklch`. Foram excluídos contextos com opacidade parcial em ancestrais, filtros, sombra de texto, imagem de fundo, mistura de cores, pseudo-fundos, SVG ou texto translúcido. A varredura é temporária, não integra o projeto e não substitui avaliação desses fundos complexos nem leitor de tela.
- Contraste: a regressão calcula pares de texto em superfícies `bg-primary/10` em nove rotas, inclui a opção focada do seletor em `/contato` e exige 4,5:1; o token de erro também é medido contra fundo e cartão. A primeira tentativa de colocar 19 rotas no mesmo caso excedeu 90 s no desktop; o recorte final cobriu os estados relevantes e passou em desktop/mobile. Axe marcou a regra de contraste como incompleta em várias páginas, portanto essa combinação de evidências não é medição exaustiva de cada par.
- Nenhum leitor de tela real foi usado nesta rodada. Axe-core foi extraído somente em diretório temporário; nenhuma dependência do projeto foi adicionada.
- `bun run check:agent-skills`: 57 skills, SHA-256 idêntico após duas sincronizações.

## Seleção por alteração

- Documento/skill: validar links internos, frontmatter, mirrors e status Git.
- TypeScript, rota, estado ou serviço: TypeScript, lint, Vitest focado e build; regressão visual quando mudar superfície.
- UI, formulários ou navegação: Playwright em desktop e mobile, estados antes/depois de hidratação, rede, console, responsividade e sem atualizar snapshots silenciosamente.
- SQL, Auth, RLS ou grants: revisão da migration e policies, validação em ambiente não produtivo ou consulta somente leitura; nunca alterar produção para contornar teste.
- Catálogo: origem, autorização, preço, disponibilidade, datas, link, loja/categoria e acesso anônimo; conteúdo zero não se corrige com mock.
- Release: toda a suíte aplicável, variáveis e callbacks sem imprimir valores, domínio autorizado, smoke e rollback.

## Regras

1. Reproduza o defeito e leia a falha completa antes da correção.
2. Não diminua expectativa nem atualize snapshots para obter verde sem provar que o contrato anterior estava errado.
3. Registre comando exato, resultado, data, ambiente e o que ele não comprovou.
4. Não use conta real de cliente ou produção sem autorização e plano reversível.
