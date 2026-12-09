# PescaPromo — pacote de design (handoff)

Tudo o que o Claude Code precisa para reproduzir a interface aprovada no repositório `tolisoapp`.

## O que tem aqui

| Pasta | Conteúdo |
| --- | --- |
| `telas/` | Cada tela em HTML estático (abre no navegador) + o PNG de referência no tamanho real. Desktop = 1440 px, mobile = 390 px. |
| `design-system/toliso.css` | Tokens das 3 paletas (`.t-feira` é a escolhida — Feira Festa), espaçamentos, raios e todos os componentes (`.of2` card de oferta, `.cp2` cupom, `.hd-*` header, `.qst` conquistas, `.mega` mega menu, `.bnav` navegação inferior etc.). |
| `design-system/tokens.json` | Os mesmos tokens em JSON (cores por paleta, tipografia, espaço, raio, sombra). |
| `design-system/BRANDBOOK.md` | Regras de marca, cor, mascote Liso, voz, layout, créditos, rodapé e logos de loja. |
| `assets/svg/feira/` | Logo, logo negativo, símbolo, selos, Liso (5 humores + versões `-neg` para fundo escuro), ilustrações e glifos de produto. `pix/` e `encarte/` são as paletas alternativas. |
| `PROMPT_CLAUDE_CODE.md` | O pedido pronto para colar no Claude Code. |

## Regras que não podem se perder

- Fonte única: **Bricolage Grotesque** (Google Fonts). Títulos 800 com `font-stretch: 80%`.
- Texto nunca sobre o laranja da moeda (`--coin`). Selos de desconto são limão (`--pop`) com texto `--ink`.
- Um botão limão por tela (converter). Ink = executar. Texto com ícone = navegar.
- Céu, chiclete e uva são confete: categorias, selos e conquistas — nunca uma seção inteira.
- Liso: moeda chapada, olhos de bolinha, chapéu ^. Um por tela. Em fundo verde/escuro use os SVGs `-neg`.
- Logos das lojas: os selos `.slogo` com `data-logo-slot` recebem as logos oficiais de cada loja (kit de marca/afiliados), que não estão neste pacote.
