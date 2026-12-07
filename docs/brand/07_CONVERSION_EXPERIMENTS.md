# 07 — Experimentos de conversão | Medir antes de declarar vitória

## Objetivo e métrica primária

A home deve gerar descoberta útil, não cadastro obrigatório. Para catálogo real: proporção de sessões elegíveis com clique externo em oferta real (`sessões com ≥1 clique elegível / sessões elegíveis`), sem confundir clique com venda. Em demo, medir busca externa útil separadamente; não misturar amostras. Para cupons liberados, medir cópia ou resgate confirmado, não “ver detalhes”. Se integração afiliada existir, receita e compras atribuídas são outcomes distintos.

## Plano de testes

| ID | Hipótese | Controle | Variante | Métrica | Guardrail |
|---|---|---|---|---|---|
| E01 | Curiosidade aumenta exploração | Tá barato ou ainda dá pra ficar mais barato? | Você já trabalha demais pra pagar caro. | Clique de oferta por sessão | Taxa de erro, retorno, abandono |
| E02 | Ação aspiracional melhora entrada | Quero pagar menos | Ver ofertas | CTR do hero e clique externo | Não aumentar cliques sem destino útil |
| E03 | Busca antecipada reduz esforço | Ordem das 12 dobras | Busca visualmente mais próxima do hero (sem alterar controle fora do teste) | Busca por sessão e resultado clicado | Performance, mobile, abandono |
| E04 | Economia absoluta facilita decisão | % verificável | % + R$ a menos na compra | Clique de oferta | Report de preço incorreto |
| E05 | Confiança aumenta qualidade | Data de checagem no detalhe | Data visível também no card | Clique elegível e retorno | Sem falsa percepção de garantia |
| E06 | Cupom próximo do checkout cria valor | Ver cupom e condições | Encontrar meu cupom (listagem) | Ação de cupom liberado | Falha de código, reclamações |
| E07 | Identidade comunitária aumenta retorno | CTA simples de canal | Achado bom demais pra guardar só pra gente | Cliques de canal oficial | Saída e opt-out, se mensuráveis |
| E08 | Copy de favoritos cria hábito | Favoritos | Guarda o desejo. Decide na hora certa. | Uso de favoritos e retorno | Taxa de remoção, usabilidade |

## Instrumentação proposta (mapear ao existente; não instalar trackers sem decisão)

Eventos candidatos: `hero_cta_click`, `search_submitted`, `search_no_results`, `offer_view`, `affiliate_click` / `retailer_search_click`, `coupon_view`, `coupon_copy_success`, `favorite_added`, `community_click`, `account_created`, `checkin_completed`, `referral_qualified`, `reward_redeemed`. Usar contratos já existentes quando houver; estes nomes não são ordem de criar schema. Registrar `page`, `variant_id`, `catalog_mode`, `capability_state`, `offer_id` ou `coupon_id` quando apropriado, sem dados pessoais ou segredos. Não chamar busca externa de afiliado. Conversão de loja requer evidência da rede e regras de atribuição.

## Método

1. Validar instrumentação e definir janela, população e evento antes do teste. Separar demo, vazio, live e erro. Excluir tráfego de QA e bots conforme política vigente.
2. Definir baseline, efeito mínimo relevante, tamanho amostral e duração pelo tráfego disponível; não inventar números. Se tráfego baixo, usar teste qualitativo e leitura descritiva.
3. Randomizar de forma estável quando permitido; uma variável por vez; não interromper só porque a variante parece vencedora.
4. Analisar denominadores, exposição, efeito, incerteza, guardrails, segmentos pré-definidos e sazonalidade. Não inferir causalidade de comparação antes/depois sem ressalvas.
5. Aprovação explícita antes de promover variante. Registrar controle, variante, decisão e rollback no fluxo canônico.

## Painel de leitura

CTR hero = cliques hero / exposições; busca útil = sessões com busca seguida de clique relevante / sessões com busca; taxa de ação de cupom = sessões com ação bem-sucedida / sessões elegíveis; retorno D7/D30 = coorte elegível que retornou na janela / coorte inicial, conforme identidade e consentimento disponíveis. Compartilhamentos e indicações válidas separados. Receita/compra somente com atribuição validada. Não prometer “alta conversão” como resultado prévio.
