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

- A crítica sugeriu reduzir o texto promocional do cabeçalho. O texto é copy aprovada; preservar as strings enquanto a composição visual pode ser refinada.
- A linha dupla da primeira candidata vinha do painel geral de resultados e do quadro individual. Foi removida no refinamento descrito abaixo, mantendo um único quadro por produto.
- Títulos longos podem terminar com reticências no cartão compacto. O nome completo permanece nos dados e no detalhe; não encurtar copy nem produto para caber em uma linha.
- O espaço em branco em algumas fotos está na composição das imagens já existentes. `object-contain` mantém cada produto inteiro dentro do quadro; não recortar nem editar os ativos para a revisão.
- A rolagem do drawer foi confirmada no limite inferior. A grade final usa a rolagem natural da página, mantendo “Carregar mais” acessível por teclado.
- O diálogo de filtros não precisa de descrição adicional além do título acessível; `aria-describedby={undefined}` declara essa escolha sem inserir copy nova.

## Refinamento após feedback da responsável

Em 07/12/2026, a responsável descreveu a primeira candidata como rígida e amadora. A direção foi ajustada para uma vitrine editorial mais aberta, preservando Solaris, as strings aprovadas, os dados existentes e os estados operacionais:

- A grade deixou de ficar dentro de um painel com altura e rolagem próprias; a página rola naturalmente.
- As molduras externas repetidas foram retiradas. Cada produto mantém uma área de imagem arredondada, com fundo suave e movimento discreto no hover.
- O grid usa três colunas em desktop médio, quatro em desktop amplo, duas a partir de 360 px e uma abaixo disso, dando mais área útil aos nomes e às imagens.
- Disponibilidade aparece abaixo da imagem como texto com indicador discreto; a loja fica abaixo do preço. Ambos deixam de cobrir a foto.
- Nomes usam tamanho confortável, preço atual ganha hierarquia e o preço anterior continua secundário e riscado.
- A barra lateral mantém sua superfície leve e rolável; no celular, o drawer existente continua disponível.

Capturas finais feitas no preview deste checkout: desktop 1024 × 768, desktop 1280 × 900, mobile 390 × 844 e drawer mobile aberto. Os checks focados da página passaram em desktop, mobile, 280 px e 1920 px, sem overflow ou erros de console.
