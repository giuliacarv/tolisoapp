# Tô Liso

> Versão 2 — logo refinada, selo do clube, fundamentos ilustrados, componentes e todas as telas do redesign como cards ao vivo. Canvas de trabalho com as telas editáveis: https://claude.ai/artifact/KcYniCKWZYMYRoHwvFqk4s

**O clube de quem não gosta de pagar caro.** Tô Liso reúne ofertas e cupons de várias lojas para a pessoa decidir se vale a pena comprar. Não vende, não cobra, não entrega: garimpa e mostra. Este é o livro da marca e o sistema de design do webapp.

> Todo mundo fica liso. Só não precisa pagar caro.

## A ideia em uma frase

**Garimpo de etiqueta.** O mundo visual vem de dois lugares bem brasileiros: o *garimpo* (a bateia, a pepita, achar o que brilha no meio do cascalho) e a *etiqueta de oferta* do encarte de supermercado (estrela de desconto, preço gigante, preço riscado). A gente pega a energia do encarte e entrega com a disciplina de um app premium: campos de cor chapados, uma frase grande por campo, interface calma por baixo.

Três regras que seguram tudo:

1. **Uma frase por campo de cor.** Seções-pôster com uma única manchete em `display-l` ou `display-xl` sobre `brand`. Nada de três títulos brigando.
2. **A etiqueta só aparece onde tem dinheiro.** Sticker estrelado (`pop`) só para desconto e achado. Se tudo é etiqueta, nada é oferta.
3. **O app é quieto; a marca é barulhenta.** Listas, filtros e formulários ficam em `ground` + `surface`, com `ink`. A cor forte fica para hero, seções-pôster, stickers e CTA principal.

## Voz

Tô Liso fala como aquele amigo que sempre acha o mais barato e não deixa você cair em promoção furada. Esperto, direto, um pouco irônico com o mercado — nunca com quem está lendo.

| Somos | Não somos |
| --- | --- |
| Honestos: “Nem todo desconto merece o seu dinheiro.” | Vendedores: “CORRE QUE ACABA!!!” |
| Cúmplices: “Deixa o garimpo com a gente.” | Condescendentes: “Aprenda a economizar.” |
| Concretos: “Confira preço, frete e validade na loja.” | Vagos: “Ofertas imperdíveis para você.” |
| Leves: “Seu bolso agradece.” | Piadistas com o problema de quem está sem grana. |

**Vocabulário da casa:** achado, garimpo, garimpar, liso, bolso, cupom, conferir, guardar. Evite “promoção imperdível”, “oportunidade única”, “o melhor preço do mercado” (a gente não garante isso — e diz que não garante).

**Microcopy — a ação tem o mesmo nome do começo ao fim:**

| Botão | Resultado / toast |
| --- | --- |
| Buscar | (resultados) |
| Quero pagar menos | leva para a busca |
| Ver na loja | abre a loja em nova aba |
| Copiar cupom | Cupom copiado |
| Guardar achado | Achado guardado |
| Entrar / Criar conta | Bem-vindo de volta. / Conta criada. |

Caixa de frase sempre. Nada de rótulo em CAIXA ALTA — “O clube de quem não gosta de pagar caro” entra como sticker ou subtítulo, não como sobrelinha gritada.

**Estados vazios e erros orientam, não lamentam.** “Nenhum achado guardado ainda. Toque no coração de uma oferta para guardar aqui.” / “Esse cupom venceu em 30/11. Veja outros da mesma loja.”

## Logo

![Logo Tô Liso](/_blob/5c8dc09500feaead87ef411d35c81fc9)

O wordmark é **tô liso.** em Bricolage Grotesque ExtraBold condensada. O “ô” vira a moeda do Liso, e o acento é o circunflexo da própria fonte, inclinado como chapéu — de quem desconfia de preço riscado. O ponto final na cor `pop` fecha a frase: está decidido.

**Selo do clube** — marca secundária circular: “o clube de quem não gosta de pagar caro •” em volta do Liso. Vai em canto de hero, rodapé, adesivo e embalagem, sempre girado entre 8° e 15°. Versões `selo` (anel `brand`) e `selo-ink` (anel `ink`, para usar sobre `brand`).

![Selo](/_blob/ddc98bc551ff2e7aad8620612f075941)

- **Versões:** positiva (`ink` + moeda `coin`) em `ground`/`surface`; negativa (`on-brand` + moeda `coin`) sobre `brand`; símbolo (Liso no quadrado `brand`, cantos 56/240) para ícone do app e favicon.
- **Área de proteção:** o diâmetro da moeda em volta de tudo.
- **Tamanho mínimo:** 88 px de largura no digital. Abaixo disso, use o símbolo.
- **Não faça:** trocar a cor da moeda por `brand`, girar o logo, separar o circunflexo, colocar a moeda sem o acento, usar o wordmark sobre `pop`.

## Liso, o mascote

![Liso](/_blob/854e83e2c8704535758520d1ea239b89)

Liso é a moeda do logo: o mesmo círculo chapado na cor `coin`, os mesmos olhos de bolinha e o circunflexo da fonte como chapéu. É o único personagem da marca e o único elemento com rosto: produtos, cupons e ícones nunca ganham olhinhos.

**Regra de desenho:** entre um humor e outro, só olhos e boca mudam. Os olhos são sempre elipses (bolinhas) — podem crescer, achatar ou olhar para o lado, nunca virar traço, arco ou ter brilho. Sem aro interno, sem reflexo, sem contorno. O chapéu muda só de inclinação.

| Humor | Rosto | Quando usar |
| --- | --- | --- |
| **Sacou** (padrão) | sorriso de canto | Logo, hero, onboarding, avatar padrão |
| **Desconfiado** | bolinhas menores olhando para o lado, boca reta | Avisos de preço, cupom não validado |
| **Achado!** | bolinhas maiores, boca aberta | Sucesso: cupom copiado, achado guardado, conta criada |
| **Dormindo** | bolinhas achatadas, boca em “o” pequeno | Estados vazios |
| **Uau** | bolinhas grandes, boca em “o” | Preço que despencou, conquista nova |

Sobre `brand` ou `ink`, use as versões `-neg` (chapéu claro). Um Liso por tela, no máximo. Ele reage; não explica. Nunca segura texto em balão.

## Cores

Três paletas compartilham os mesmos papéis (tokens). Troque o tema e o app inteiro muda sem tocar em layout. **Escolhida: Feira Festa.**

| Papel | Feira | Pix Neon | Encarte |
| --- | --- | --- | --- |
| `brand` | `#0B6B3E` verde troco | `#5A48F5` roxo pix | `#D9202B` vermelho oferta |
| `pop` | `#C5F02E` limão etiqueta | `#C8F03A` lima | `#FFD23F` amarelo encarte |
| `coin` | `#FF5A1F` laranja moeda | `#C8F03A` lima | `#FFD23F` amarelo |
| `sky` | `#A8DCEF` céu | `#FF8CC8` chiclete | `#2E58E6` azul caneta |
| `candy` | `#FF9BD2` chiclete | `#FFB3DA` | `#FF9BD2` |
| `grape` | `#6A4CFF` uva | `#2B2290` | `#6A4CFF` |
| `ink` | `#0E2A1C` | `#16113B` | `#181A4A` |
| `ground` | `#F7F5EF` creme | `#F1EFFF` | `#FFF9E6` |
| `tint` | `#F0EBDF` areia | `#E2DDFF` lavanda | `#FFEDAD` manteiga |

- **Feira Festa** (escolhida) — verde de dinheiro sobre creme quente, limão de etiqueta, a moeda laranja do Liso e confete de céu, chiclete e uva. Calorosa, brasileira, e não se confunde com nenhum marketplace (Shopee é laranja chapado, Mercado Livre é amarelo, Magalu é azul). É a que mais dá cara de “clube”.
- **Pix Neon** — roxo e lima, a mais digital e jovem. Risco: encosta no universo de bancos digitais roxos.
- **Encarte** — a homenagem literal ao folheto de supermercado. Mais barulhenta e nostálgica. Risco: vermelho + amarelo é território de varejo tradicional.

**Regras de uso**

- Proporção aproximada por tela: 55% `ground`/`surface`, 20% `brand`, 8% `ink`, 7% `pop`, 4% `coin`, 3% `sky`, 2% `candy`, 1% `grape`.
- `sky`, `candy` e `grape` são confete: categorias, selos, conquistas e um bloco de destaque. Nunca uma seção inteira; `grape` no máximo uma vez por tela.
- Texto sobre `pop` (limão) é sempre `on-pop` (ink): selos de desconto, cupons e CTAs ficam legíveis em qualquer tamanho.
- `coin` (laranja na Feira) é só preenchimento: moeda do Liso, “ô” e ponto do logo, ícone de crédito, traço do preço riscado. Nunca recebe texto em cima.
- Seções alternam `ground` e faixas `surface` (brancas). Em faixa branca, os cards viram `tint` e a mídia do card vira `surface`.
- Texto em `brand` só sobre `surface` ou `ground`. Sobre `tint`, use `ink` (Pix e Encarte caem abaixo de 4,5:1).
- `line` é só divisória. Borda de campo e controle usa `ink` ou `ink-soft` (≥3:1).
- Todas as combinações de texto acima passam 4,5:1 nas três paletas.

## Tipografia

Uma família só: **Bricolage Grotesque** (Google Fonts, variável em peso, largura e tamanho óptico). Ela tem as “armadilhas de tinta” e o desenho meio torto de cartaz de feira, e no tamanho pequeno vira um texto limpo.

- **Display** (`display-xl`, `display-l`, `display-m`, `price`): peso 800, largura 80% (`font-stretch: 80%`), entrelinha 0,9–0,95, tracking negativo. É a voz alta da marca.
- **Texto** (`title`, `subhead`, `body`, `label`, `small`, `micro`): largura 100%, peso 400–700, tamanho óptico automático.
- Escala: 12 · 14 · 15 · 16 · 18 · 21 · 24 · 36 · 48 · 72 · 120.
- **Preço é tipografia de destaque:** preço novo em `price` na cor `brand`; preço antigo em `small`, `ink-soft`, riscado por uma linha `coin` inclinada (-6°) — o risco de caneta do encarte.
- Linhas de texto até ~70 caracteres. Alinhamento à esquerda sempre; centralizado só em estados vazios curtos.

## Formas

Cada forma tem um trabalho:

- **Pílula** (`radius-pill`) — tudo que é ação: botão, busca, chip.
- **Card 28** (`radius-l`) — ofertas e cupons. Imagem interna com `radius-m`.
- **Campo de cor 40** (`radius-xl`) — seções-pôster que não sangram até a borda.
- **Estrela de 14 pontas** — só desconto e achado, girada -10°, com `shadow-sticker` quando é botão.
- **Picote** — o cupom tem dois semicírculos recortados e uma linha tracejada. É a única forma com recorte.
- **Moeda** — círculo chapado `coin`, sem aro: Liso, avatar, ícone de crédito.
- **Circunflexo ^** — a sobrancelha. Pode virar marcador de lista, indicador de “subiu/desceu” (^ e v) e detalhe de seção, sempre no traço grosso do logo.

Sombras são duras e sólidas (`shadow-sticker`: 4px de `ink`), como adesivo colado. Nada de sombra cinza difusa.

## Ilustração

As ilustrações publicadas aqui estão na paleta Feira. No canvas, cada tela troca as ilustrações junto com a paleta.


![Ilustrações](/_blob/17fa55f45e9cdc771aa316bde8d38fdd)

Formas chapadas, sem contorno (exceto a etiqueta de papel, que pede o traço), 2 a 3 cores da paleta por peça, cantos generosos. Volume vem de uma camada `brand-deep` ou `pop-deep`, nunca de degradê. Sem brilho, sem reflexo. Produtos ganham uma sombra de chão (elipse `ink` a 12%) e ficam centralizados no mesmo quadro.

Biblioteca atual: Liso (5 humores + versões `-neg`), Liso com lupa (hero de Ofertas), bateia com pepitas, cupom, sticker “achado!”, etiqueta com preço riscado, e glifos de produto (air fryer, fone, teclado, tênis, sérum) para placeholders de imagem sobre `tint`.

## Ícones

Traço de 2 px, pontas e cantos arredondados, grade de 24 px, sem preenchimento (estilo Lucide). Cor `ink`, ou `on-brand` sobre `brand`. Ícone sozinho em botão sempre com `aria-label`.

## Movimento

Um momento só, e ele é da marca: **o preço riscado.** Ao entrar uma oferta em destaque, a linha `coin` atravessa o preço antigo (240 ms, ease-out) e o preço novo dá um pulo de 0,92 → 1 (180 ms). Botões `pop` afundam 2 px ao clicar (sticker sendo pressionado). Todo o resto é instantâneo. Com `prefers-reduced-motion`, tudo aparece já no estado final.

## Padrões de página

- **Header em pílula** — barra `surface` flutuante, raio pílula. Logo à esquerda, links num seletor sobre `ground` (página atual preenchida em `ink`), à direita busca e favoritos em `quiet` e “Entrar no clube” em `brand`.
- **Hero em mosaico (bento)** — grade de 12 colunas: um bloco `brand` de 8 colunas com a manchete `display-xl` e a busca grande; ao lado, dois blocos de 4 colunas: “Achado do dia” em `sky` (etiqueta com preço riscado animado) e o aviso “Nem todo desconto merece o seu dinheiro” em `pop` com o Liso desconfiado. O selo sobrepõe o canto do bloco principal.
- **Fita** — faixa `ink` inclinada −2° com os achados do momento separados por estrelas. Uma por página, logo depois do hero.
- **Categorias em blocos** — cada categoria num campo de cor diferente, com o glifo do produto saindo do card (girado −10°). A principal ocupa 2×2.
- **Seções-pôster** — campo de cor com uma frase grande: `pop` para cupons (cupons levemente tortos, canhoto em `ink`), `ink` para o aviso “Tem promoção que só é boa pra quem vende”, `sky` para o CTA final, `brand` no rodapé com o wordmark em tamanho de cartaz.

## Conversão e créditos

**Modelo:** o Tô Liso não vende. A pessoa resgata cupons e ofertas usando **créditos**. Os primeiros 13 são grátis, ganhos em conquistas (valores de exemplo: cadastro +5, e-mail verificado +3, grupo do WhatsApp +3, Instagram +2). A compra de créditos entra numa versão futura e já aparece desabilitada (“em breve”).

**Duas saídas em todo achado:** resgatar agora (“Resgatar · ◉ 1”, abre a loja ou revela o código) ou guardar no **carrinho de favoritos** (coração), que soma o total aproximado em R$ nas lojas e os créditos necessários.

**Navegação mobile-first:**
- Header mobile: logo, pílula de créditos (ou “Ganhe 13 créditos”), conta; busca larga logo abaixo; **trilho de categorias** mestre.
- **Navegação inferior fixa:** Início, Categorias, Cupons, Carrinho (com contador), Conta.
- Desktop: header em duas linhas com **barra de categorias** e **mega menu** (mestres → subcategorias → achado da categoria).

**Home que converte (ordem):** busca → categorias → hero com convite de créditos e achado do dia → cupons que estão funcionando → achados verificados → conquistas → categorias em blocos → confiança → rodapé com grupo do WhatsApp.

**Gatilhos honestos:** desconto em %, **economia em R$**, validade real (“Termina hoje”), “Mais resgatado” (dado real), última verificação. Nada de contador falso ou escassez inventada.

**Pop-ups:** bottom sheet para confirmar resgate e cadastro, modal central para bloqueios (créditos insuficientes), toast para resultados. O convite de cadastro só abre por ação da pessoa.

## Layout

- Desktop: largura máxima 1280, margens 80, grid de 12 colunas com 24 de gutter. Mobile: margens 24, uma coluna, grid de ofertas em 2 colunas a partir de 360 px.
- Ritmo vertical de seção: 96 (desktop) / 72 (mobile).
- Seções alternam **interface** (`ground`, conteúdo denso) e **pôster** (campo `brand` ou `pop`, uma frase grande, um Liso no máximo).
- Grid de ofertas: 4 colunas desktop, 2 mobile. Cupons: 2 colunas desktop, 1 mobile.

## Acessibilidade

- Contraste: texto ≥4,5:1, display ≥3:1, bordas de controle ≥3:1 — conferido nas três paletas.
- Foco visível: contorno `ink` de 3 px com 3 px de afastamento (na busca, anel `pop` extra).
- Alvo de toque mínimo 44 px. Botões têm 48.
- Cor nunca é o único sinal: cupom expirado também diz “Expirado”; desconto também diz “-31%”.

## Logos das lojas

Onde o card mostra a loja (Amazon, Shopee, Magalu, Mercado Livre, Americanas…) há um selo branco com o nome e o atributo `data-logo-slot="<loja>"`. No produto, esse selo recebe a logo oficial da loja, vinda do kit de marca ou do programa de afiliados dela, respeitando as regras de uso de cada uma: altura fixa de 22 px no card de oferta e 44 px no cupom, sobre `surface`.

## Rodapé

Quatro colunas — **Explorar** (Ofertas, Cupons, Categorias, Lojas parceiras, Achados do dia, Mais buscados), **O clube** (Como funciona, Como ganhar créditos, Conquistas, Grupo do WhatsApp, Blog, Sobre), **Ajuda** (Perguntas frequentes, Central de ajuda, Fale com a gente, Cupom não funcionou?, Sugerir uma loja) e **Legal** (Termos de uso, Política de privacidade, Política de cookies, Regras dos créditos, Aviso de afiliados, Seus dados – LGPD). No mobile, as mesmas colunas viram sanfona, com Ajuda aberta.
