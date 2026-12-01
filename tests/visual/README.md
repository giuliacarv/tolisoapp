# Testes visuais e de navegação

Garantem que todas as páginas da aplicação permaneçam consistentes no design
system **Solaris** após mudanças em tokens, componentes ou estilos globais.

## Como rodar

```bash
bun run test:visual          # executa a suíte Playwright completa
bun run test:visual:update   # regenera baselines (após mudança intencional)
bun run test:visual:report   # abre o relatório HTML com os diffs
```

O runner reutiliza o servidor em `http://127.0.0.1:8080` (ou inicia um
automaticamente com catálogo demonstrativo). Para apontar para outra URL:
`PW_BASE_URL=https://... bun run test:visual`.

## Cobertura

| Cenário                                                    | Rota                                                                                                                    | Viewports           |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Consistência Solaris, ausência de temas legados e overflow | `/`, `/ofertas`, `/cupons`, `/creditos`, `/como-funciona`, `/ajuda`, `/contato`, `/termos`, `/entrar`, `/design-system` | 1280×900 e 390×844  |
| Redirecionamento da prévia legada                          | `/homepage2` → `/`                                                                                                      | 1280×900 e 390×844  |
| Busca e modal de detalhes na home                          | `/`                                                                                                                     | 1280×900 e 390×844  |
| Fluxos de conta, proteção de rota e cadastro               | `/entrar`, `/criar-conta`, `/recuperar-senha`, `/redefinir-senha`, `/minha-conta`, `/auth/callback`                     | 1280×900 e 390×844  |
| Ausência de overflow horizontal nos extremos               | `/`, `/ofertas`, `/cupons`, `/como-funciona`                                                                            | 280×720 e 1920×1080 |
| Home nos extremos (página inteira)                         | `/`                                                                                                                     | 280×720 e 1920×1080 |

Os cenários extremos vivem em `responsive-extremes.spec.ts` e rodam apenas nos
projetos `xs-280` e `wide-1920` (`bunx playwright test --project=xs-280`). Eles
medem `scrollWidth` × `clientWidth` e, ao falhar, listam os elementos que
estouram a viewport — diagnóstico mais direto que um diff de pixels.

## Determinismo

`tests/visual/utils/stabilize.ts` neutraliza as fontes conhecidas de
instabilidade antes de cada captura:

- pausa animações CSS e a Web Animations API (ticker e transições);
- pré-registra o consentimento de cookies para o banner não cobrir o conteúdo;
- rola a página inteira para disparar lazy loading e volta ao topo;
- aguarda decodificação das imagens e das fontes.

Tolerância configurada: `maxDiffPixelRatio: 0.01` (absorve antialiasing).

## Quando um teste falhar

1. Abra o relatório e compare `expected` × `actual` × `diff`.
2. Mudança **não intencional** → corrija o código.
3. Mudança **intencional** → rode `bun run test:visual:update` e versione os
   novos PNGs junto com o commit da mudança visual.

## Nota sobre o binário do Chromium

Em ambientes onde o download padrão do Playwright não está disponível, defina
`PW_CHROMIUM_PATH` com o caminho do executável do Chromium; o
`playwright.config.ts` faz o fallback automaticamente.
