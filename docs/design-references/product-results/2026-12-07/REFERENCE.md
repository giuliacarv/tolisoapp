# Resultados de produtos — referência aprovada

## Proveniência

- **Referência:** `approved-user-reference.png`, imagem anexada pela responsável nesta conversa.
- **Prompt de origem:** “Eu preciso implementar esse design em anexo na página de produtos/resultados do App To Liso.”
- **Decisão:** implementação visual autorizada pela solicitação direta; esta imagem é o alvo selecionado.
- **Exclusões de conteúdo:** Shopaja, Birmingham, Chair, nomes/modelos de móveis, perfil de Marcellina, preços, selos e contagens que aparecem na referência são conteúdo genérico de mockup. Não copiar para a interface. Usar somente textos aprovados, os produtos existentes e o estado real dos controles do Tô Liso.
- **Identidade:** preservar o tema Solaris já usado pela aplicação (papel quente, tinta navy e laranja de ação). O verde-limão e o amarelo da referência pertencem ao mockup de outra marca e não substituem a paleta Tô Liso.
- **Escala:** referência raster de 1024 × 768 px; DPR de origem desconhecido. A página local foi capturada em 1024 × 768 px, DPR 1, após dispensar o consentimento necessário de cookies. Comparar proporções e âncoras, sem redimensionar o app.
- **Baseline local:** captura pré-implementação `before-ofertas-1024x768-clean.png` na pasta de evidências visuais deste chat (fora do Git).

## Requisitos visuais extraídos

- Cabeçalho de resultados compacto, logo abaixo da navegação global; busca e estado dos resultados ficam juntos, sem um hero alto empurrando a grade para fora da primeira dobra.
- Sidebar à esquerda, com superfície branca, borda discreta, raio generoso e controles agrupados; área de resultados ocupa o restante da largura.
- Grade com quatro colunas em desktop a 1024 px; imagem quadrada, centrada e contida em quadro branco com contorno fino e cantos arredondados.
- Nome e preço aparecem logo abaixo da imagem, com hierarquia pequena e legível; preço de referência, quando existente, é secundário e riscado.
- Fundo claro e silencioso, contraste tipográfico alto, espaços consistentes e cantos macios. Nenhum blur ou sombra deve reduzir o contraste dos controles.
- Em larguras menores, preservar a busca, usar o drawer de filtros existente e reduzir as colunas sem overflow.
- Manter carregamento, erro/retry, vazio após filtro, paginação, favoritos, detalhes, links de loja e acessibilidade já existentes.

## Marcos antes de editar

| Recurso | Referência (aprox., px na imagem de 1024 × 768) | Baseline local (1024 × 768, DPR 1) | Delta / decisão inicial |
| --- | --- | --- | --- |
| Navegação global | Moldura interna x=51–974, y=55–115; faixa ≈60 px | x=31–993, y=20–86; faixa ≈66 px | A navegação é compartilhada pelo app; preservar o header Tô Liso e trabalhar o conteúdo abaixo dele. |
| Início do resultado | Título x≈72, y≈143; primeiro quadro de produto y≈256 | Eyebrow y≈159; título y≈202–380; busca y≈489–554; resultados y≈618 | Reduzir o espaço vertical do hero e aproximar busca, filtros e resultados. |
| Proporção lateral/grade | Sidebar ≈211 px; grade ≈662 px; gap ≈5–12 px | Sidebar ≈272 px; grade ≈630 px; gap ≈40 px | Tornar a sidebar mais estreita e reduzir o gutter para liberar largura da grade. |
| Colunas / cartões | 4 colunas; quadro de imagem ≈145 × 145 px, raio ≈18 px | 2 colunas; quadro visível ≈279 × 209 px, raio ≈16 px | Usar 4 colunas no desktop e quadro quadrado contido. |
| Tipografia do card | Nome ≈12–13 px; preço ≈14–16 px; conteúdo logo após a imagem | Nome e preço abaixo da dobra no baseline | Comprimir metadados e preservar apenas informação útil e aprovada na grade. |
| Superfícies / bordas | Cinza claro de fundo; painéis brancos; contorno cinza suave; sombra externa ampla na moldura | Papel quente do Solaris; cartões de contorno discreto | Manter superfícies Solaris; não aplicar a moldura externa nem a sombra da janela de mockup à rota. |
| Destaques | Verde ácido e amarelo no mockup genérico | Laranja e navy Solaris | Reutilizar tokens do app; não importar cores ou marcas de terceiros. |

## Verificação por feature

Capturas candidatas feitas após dispensar o consentimento necessário: desktop em 1024 × 768 e 1280 × 900; mobile em 390 × 844, drawer de filtros aberto em 390 × 844 e largura estreita em 280 × 720. A captura com filtro de categoria ativo também confirmou o estado real dos resultados.

| Feature / recorte | Observação da referência → candidata | Resultado |
| --- | --- | --- |
| Hierarquia superior / frame completo | Referência: título começa perto de x≈72/y≈143 e os painéis perto de y≈231. Candidata: título começa perto de x≈72/y≈145 e os painéis em x≈72/y≈230; busca, contagem e ordenação ficam agrupadas acima da grade. | **Passa.** Mantém a navegação e a paleta Solaris do app; a moldura e o cabeçalho de outra marca não foram importados. |
| Sidebar / quatro limites | Referência: x≈72, y≈231, largura≈211, altura≈476 e limite inferior perto de y≈707. Candidata: x≈72, y≈230, largura≈212, altura≈476 e limite inferior perto de y≈706. | **Passa.** Os filtros permanecem roláveis dentro do painel. |
| Área da grade / quatro limites | Referência: painel começa perto de x≈287/y≈231 e termina perto de y≈711. Candidata: x≈288/y≈230 e termina perto de y≈706. | **Passa.** Contorno, raio e alinhamento ficam próximos; a área de resultados também rola dentro do painel no desktop. |
| Quadro e imagem do primeiro produto | Referência: x≈313/y≈256, quadro de≈145 × 145 px; cadeira ocupa a maior parte do quadro. Candidata: x≈313/y≈255, quadro de≈144 × 144 px; a imagem existente é contida, centralizada e preserva proporção. | **Passa.** Diferença de cerca de 1 px na posição/tamanho; favoritos e estado operacional ocupam sobreposições pequenas sem cortar a imagem. |
| Título, preço e sobreposições | Referência: títulos curtos em uma linha, preço logo abaixo e selo de desconto. Candidata: tipografia compacta, preço anterior riscado com separação do atual; nomes reais mais longos quebram em duas linhas. Badges de oferta expirada/indisponível refletem o estado dos produtos existentes. | **Passa com adaptação de conteúdo.** A quebra desloca alguns preços e a segunda linha da grade alguns pixels; não encurtar nem substituir nomes, estados ou dados para imitar o mockup. |
| Quantidade e continuação da grade | Referência mostra dez móveis e um terceiro início de linha. Candidata mostra oito itens da página atual; “Carregar mais” permanece disponível dentro da área rolável. | **Diferença intencional.** Preserva a paginação e o catálogo existentes; não cria produtos nem altera a quantidade comercial. |
| Mobile / busca, drawer e grade | Sem captura mobile de referência. Em 390 × 844, busca e ordenação permanecem disponíveis, a grade vira coluna única e o drawer cobre a largura restante; em 280 × 720, controles continuam dentro da viewport. | **Passa.** Nenhum overflow horizontal observado. O drawer possui rolagem vertical até o fim, inclusive por teclado, para alcançar os filtros abaixo da primeira dobra. |
| Interação de filtro | Não se aplica à imagem estática. No estado candidato, selecionar “Eletrônicos” atualiza a contagem para “1 oferta encontrada” e deixa um cartão. | **Passa.** Nenhuma chamada ao catálogo remoto ocorreu na prévia local. |

## Crítica visual independente e resolução

A revisão independente passou pelo verificador de recibos. Os pontos abaixo foram conferidos contra a referência aprovada e os estados operacionais do app:

- A crítica sugeriu reduzir o texto promocional do cabeçalho. O texto é copy aprovada e o topo dos painéis da candidata fica na mesma âncora vertical da referência; preservar as strings e a composição atual.
- A linha dupla no cartão mobile vem do painel geral de resultados e do quadro individual da imagem, combinação também presente no desktop da referência. Preservar os dois níveis de superfície.
- Títulos longos podem terminar com reticências no cartão compacto. O nome completo permanece nos dados e no detalhe; não encurtar copy nem produto para caber em uma linha.
- O espaço em branco em algumas fotos está na composição das imagens já existentes. `object-contain` mantém cada produto inteiro dentro do quadro; não recortar nem editar os ativos para a revisão.
- A rolagem do drawer foi confirmada no limite inferior, e a rolagem do painel desktop mantém o botão “Carregar mais” acessível por rolagem e foco de teclado.
- O diálogo de filtros não precisa de descrição adicional além do título acessível; `aria-describedby={undefined}` declara essa escolha sem inserir copy nova.

## Revisão posterior da responsável — 07/12/2026

A responsável considerou a versão anterior rígida e amadora, rejeitou as fontes e pediu uma aparência mais simpática e profissional, preferindo a tipografia da primeira versão. Esta decisão visual posterior substitui os pontos anteriores que mantinham uma área de resultados interna com altura fixa e uma composição mais dura.

- Tipografia: manter a dupla original já adotada pelo app, Space Grotesk para títulos e DM Sans para texto. As fontes estão carregadas no navegador nas capturas finais.
- Superfícies: reduzir bordas e peso visual dos cartões; manter molduras leves, imagens quadradas e centralizadas, raio macio e elevação discreta ao passar o mouse.
- Fluxo: a página volta a rolar naturalmente; a sidebar pode rolar se seus filtros excederem a altura disponível. Em 390 px, a grade usa duas colunas e o drawer de filtros segue acessível.
- Governança: as mudanças são visuais. Textos aprovados, hierarquia comercial, produtos, preços, descontos, links e estados existentes permanecem iguais.
- Evidência: capturas finais desktop 1024 × 768 e 1280 × 900 e mobile 390 × 844, com e sem filtros abertos, na pasta `product-results` das evidências visuais deste chat. Todos os cenários visuais de `/ofertas` passaram; a suíte global manteve duas divergências dos snapshots da home em larguras extremas, sem atualização de snapshots.
