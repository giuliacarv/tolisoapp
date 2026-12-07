# 02 — Copywriting Master | Fonte editorial

**Status:** V1, aprovada como direção na conversa de 03/12/2026. A copy de lançamento é alvo condicionado a capacidades verificadas. O texto efetivamente aplicável é o do estado operacional correspondente.

## Arquitetura da mensagem

| Camada | Mensagem |
|---|---|
| Marca | Todo mundo fica liso. Só não precisa pagar caro. |
| Aquisição | Você já trabalha demais pra pagar caro. |
| Hero home | Tá barato ou ainda dá pra ficar mais barato? |
| Produto | Garimpamos ofertas, cupons e oportunidades de economia em diferentes lojas para você comprar o que precisa sem gastar mais do que deveria. |
| Confiança | Tem promoção que só é boa pra quem vende. |
| Mecanismo | A gente garimpa. Você escolhe. Seu bolso agradece. |
| Comunidade | Achado bom demais pra guardar só pra gente. |
| Hábito | Antes de fechar o carrinho, abre o Tô Liso. |
| CTA padrão | Ver oferta na loja; Ver cupom e condições; Buscar. |

## Índice das doze dobras (ordem editorial oficial)

1. Hero — Tá barato ou ainda dá pra ficar mais barato?
2. Barra de benefícios — curadoria, economia, acesso público, compra na loja.
3. Busca — O que você quer comprar pagando menos?
4. Categorias — Tem desconto pra quase tudo que você quer.
5. Vitrine — Achados que fazem seu dinheiro valer mais.
6. Cupons — O desconto que faltava pode estar em um cupom.
7. Como funciona — Você já trabalhou para ganhar seu dinheiro. Deixa o garimpo com a gente.
8. Confiança — Tem promoção que só é boa pra quem vende.
9. Créditos — Seu dinheiro não precisa sair do bolso para você ganhar benefícios.
10. Comunidade — Achado bom demais pra guardar só pra gente.
11. Blog — Não é só sobre ganhar desconto. É sobre parar de perder dinheiro.
12. Encerramento — Da próxima vez que for comprar alguma coisa, lembra da gente.

A íntegra, CTAs, rótulos, estados e condições estão em [Home](../copywriting/pages/01_home/COPY.md). A ordem é uma decisão editorial; no MVP ocultar dobras indisponíveis, sem renumerar a documentação e sem placeholders comerciais em produção.

## Páginas e textos canônicos

O índice completo está em [Mapa](../copywriting/00_MAPA_DE_IMPLEMENTACAO.md). A pasta `../copywriting/pages/` contém um par COPY/PROMPT por superfície; é a fonte da redação exata por página. Não criar uma segunda lista de strings divergente neste master. O [copybook](06_CAMPAIGNS_SWIPE_FILE.md) é banco de campanha, não substitui as strings aprovadas de interface.

## Versões e precedência

- `DEMO`: deixar demonstração visível, sem promessa de oferta, código, crédito ou resgate real. Preferir busca externa honesta.
- `LIVE_EMPTY`: integração disponível mas sem itens verificáveis. Não anunciar volume, disponibilidade, desconto ou urgência.
- `LIVE_READY`: apenas dados publicados elegíveis; copy da home-alvo com gates individuais. Cupom visível não equivale a código liberado; conta não equivale a créditos.
- `ERROR` e `LOADING`: informar situação, não confundir falha com catálogo vazio.

A marca permanece estável em todos os estados. Avisos ficam próximos à ação ou ao dado, não dominam a headline. Se o conteúdo literal aprovado estiver em conflito com uma capacidade, usar variante prevista; caso ausente, bloquear a promessa e propor ajuste para aprovação.

## SEO e compartilhamento

Título inicial comercial: “Tô Liso | Ofertas, promoções e cupons de desconto”. Meta: “Encontre ofertas e cupons selecionados, confira as condições e compre diretamente na loja. Antes de pagar caro, passe no Tô Liso.” Só usar quando catálogo/cupons justificarem. Título em demo: “Tô Liso | Prévia e pesquisa de produtos”. Meta em demo: “Conheça o Tô Liso e pesquise produtos diretamente nas lojas. A vitrine de demonstração contém exemplos ilustrativos.” Ajustar OG/Twitter/JSON-LD à capacidade e marca; não inventar domínio, preço, disponibilidade, avaliações ou dados estruturados.

## Funil

A estratégia detalhada e o comportamento desejado por etapa estão em [Funil](../copywriting/02_FUNIL_PERSUASAO_CONVERSAO.md), com experimentos em [07](07_CONVERSION_EXPERIMENTS.md). Priorizar valor antes do cadastro, ação real antes de gamificação, retenção por utilidade e indicação genuína.
