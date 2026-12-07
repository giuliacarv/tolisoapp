# Funil de persuasão e conversão | Da descoberta ao hábito

## Conceito

A Tô Liso não precisa convencer alguém a comprar o que não queria. Precisa entrar na jornada de uma compra que já faz sentido, reduzir esforço e aumentar qualidade da decisão. A conversão primária não é cadastro: é uma ação de descoberta útil. AIDA, PAS, aversão à perda, identidade social e formação de hábito são frameworks de planejamento, não prova empírica de desempenho.

```mermaid
flowchart TD
 A[Atenção: Você já trabalha demais pra pagar caro] --> B[Identificação: Nem tudo que parece promoção está barato]
 B --> C[Desejo: Veja o que pode encontrar pagando menos]
 C --> D[Confiança: Curadoria humana e condições transparentes]
 D --> E[Conversão: Acessar oferta ou usar cupom disponível]
 E --> F[Retenção: Antes de comprar, consulte o Tô Liso]
 F --> G[Propagação: Achado bom é compartilhado]
 G --> A
```

| Etapa | Copy | Mecanismo | Superfície | Evento / indicador |
|---|---|---|---|---|
| Atenção | Você já trabalha demais pra pagar caro. | Identificação + AIDA | Anúncios, hero | CTR do hero e origem |
| Identificação | Nem tudo que parece promoção está barato. | PAS: problema sem exagero | Hero/confiança/blog | Busca por sessão |
| Desejo | Veja o que você pode encontrar pagando menos. | Benefício tangível | Vitrine/categorias | Views de oferta |
| Confiança | Curadoria humana. Condições transparentes. | Prova factual | Card/detalhe/como funciona | Clique qualificado, report de erro |
| Conversão | Ver oferta na loja / Ver cupom | Ação contextual | Oferta/cupom | Clique externo ou ação de cupom bem-sucedida |
| Retenção | Antes de fechar o carrinho, abre o Tô Liso. | Gatilho contextual | Favoritos, conteúdo, canais | Retorno D7/D30 |
| Propagação | Achado bom é compartilhado. | Moeda social e utilidade | Compartilhamento, indicação | Compartilhamentos; indicações válidas |
| Monetização (outcome) | Disclosure, não promessa | Modelo de afiliados | Link elegível | Compras atribuídas, comissão |

## Jornada por intenção

- **Busca por produto:** anúncio específico → busca ou oferta → conferir preço/loja/data → clique na loja → guardar se ainda não decidiu.
- **Busca por cupom:** página de cupons → loja → regras, validade e código, se liberado → ação real → loja. Sem código, levar à página oficial somente quando houver destino real; não esconder essa limitação.
- **Descoberta casual:** home → categoria → achados → detalhes → ação ou compartilhamento. Não usar relógios falsos para induzir compra.
- **Confiança:** conteúdo sobre falsas promoções → curadoria → prova → oferta correspondente quando real. Não forçar cadastro após artigo.
- **Comunidade:** valor entregue → convite opcional para canal ativo → retorno voluntário. Cadastro só para recurso que o exige; indicação deve ser válida e antifraude.

## Ordem de implementação

Primeiro clareza da marca e acesso a ação real; depois evidência no card e detalhe; depois conta/retorno, comunidade e recompensas quando liberadas. Medir com `docs/brand/07_CONVERSION_EXPERIMENTS.md`. Não misturar modo demo com tráfego de ofertas reais, nem clique com venda. Não instalar novos trackers sem validação de privacidade e escopo.

## Roteiro de distribuição (proposta)

Aquisição: headline de esforço e preço cheio; Google/SEO com termos concretos de ofertas e cupons; redes com achado verdadeiro e condição. Retenção: conteúdo, favoritos e canais existentes. Indicação: compartilhar o valor, não pressionar. Recompensa só após confirmação do sistema. Toda campanha deve conduzir a página cuja ação funciona no estado atual.
