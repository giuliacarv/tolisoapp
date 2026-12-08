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

## Estado público vigente e precedência

- A decisão editorial da responsável em 04/12/2026 substitui as variantes antigas `DEMO` e `LIVE_EMPTY` para a vitrine de produtos: o conjunto simbólico já existente pode compor a experiência pública final sem rótulo de demonstração, aviso de pré-lançamento ou aviso de ausência de ofertas.
- O fallback não autoriza criar/alterar registros, preços, descontos, datas, lojas ou URLs, nem apresentar preço, disponibilidade, parceria ou condição comercial como comprovados. Produtos comerciais do backend continuam sujeitos à fonte autorizada, revisão e validade de ECO-P0-01.
- Sem configuração de catálogo ou após consulta bem-sucedida sem produtos, a UI usa o fallback atual. Falha de backend permanece como erro com retry; não converter erro em vazio nem em fallback.
- Cupons, créditos, resgates, suporte e demais jornadas seguem o estado operacional real. Não expor cupom/crédito simbólico nem habilitar ação para justificar uma frase editorial.

A marca permanece estável. Preservar a copy aprovada, hierarquia e CTAs; não adicionar avisos de demonstração/ausência à vitrine. Manter loading e erro distintos e acessíveis. Variantes antigas por estado permanecem apenas como histórico editorial e não devem ser aplicadas à interface pública quando conflitarem com esta decisão.

## SEO e compartilhamento

Manter o título e a descrição alinhados à marca e à superfície pública aprovada. Não usar título ou meta de “prévia/demonstração”. Só incluir afirmações comerciais específicas, cupons ativos, preço, disponibilidade, avaliações ou dados estruturados quando houver evidência correspondente; nunca inferir isso do fallback simbólico. Ajustar OG/Twitter/JSON-LD sem inventar domínio, produto ou oferta.

## Funil

A estratégia detalhada e o comportamento desejado por etapa estão em [Funil](../copywriting/02_FUNIL_PERSUASAO_CONVERSAO.md), com experimentos em [07](07_CONVERSION_EXPERIMENTS.md). Priorizar valor antes do cadastro, ação real antes de gamificação, retenção por utilidade e indicação genuína.
