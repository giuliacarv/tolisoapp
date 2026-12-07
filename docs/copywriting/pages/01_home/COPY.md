# 01 — Homepage — 12 dobras | Copy oficial proposta

**Rota/superfície:** `/`  
**Prioridade/estado:** P1 · existente  
**Objetivo:** Transformar pesquisa em vantagem percebida e hábito, sem forçar cadastro.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

# Versão-alvo de lançamento — 12 dobras aprovadas

A ordem é a apresentada na proposta aprovada. Dobra 08 vem antes de créditos. As dobras 10, 11 e 12 exigem composição editorial; não simular comunidade/blog. O header e footer são tratados na superfície global. As seções são canônicas e o layout preserva Solaris; títulos e frases são mantidos, com duas correções de precisão explicitadas ao final.

## Dobra 01 — Hero principal

**Eyebrow:** O CLUBE DE QUEM NÃO GOSTA DE PAGAR CARO

**Headline (H1):** Tá barato ou ainda dá pra ficar **mais barato?**

**Subheadline:** Garimpamos ofertas, cupons e oportunidades de economia em diferentes lojas para você comprar o que precisa sem gastar mais do que deveria.

**CTA primário:** Quero pagar menos  
**Destino:** seção de ofertas reais / `#sol-ofertas`, se disponível.  
**CTA secundário:** Encontrar cupons  
**Destino:** `#sol-cupons` ou rota de cupons com conteúdo e condições reais.

**Microcopy:** Acesso gratuito às ofertas públicas. Sem cadastro obrigatório.

**Assinatura:** Todo mundo fica liso. Só não precisa pagar caro.

### Variantes A/B (não substituir controle sem aprovação)

| Headline | Gatilho |
|---|---|
| Antes de pagar caro, passa no Tô Liso. | Hábito |
| Seu dinheiro não nasceu pra pagar preço cheio. | Identificação e rebeldia |
| Você já trabalha demais pra pagar caro. | Valorização do esforço |
| O mesmo produto. Menos dinheiro saindo do seu bolso. | Aversão à perda |
| Comprar o que você quer. Gastar menos do que imaginava. | Desejo |
| Seu salário deu trabalho. Seu desconto não precisa dar. | Conveniência |
| A vida já tá cara demais pra pagar preço cheio. | Identificação coletiva |
| Menos dinheiro no carrinho. Mais dinheiro na sua vida. | Benefício emocional |
| Antes de fechar o carrinho, abre o Tô Liso. | Gatilho contextual |
| Economizar é bom. Saber que fez um baita negócio é melhor ainda. | Orgulho |

Aquisição: “Você já trabalha demais pra pagar caro.” Home: controle acima.

## Dobra 02 — Barra de benefícios

| Título | Complemento |
|---|---|
| Garimpado por gente de verdade | Curadoria humana de oportunidades. |
| Descontos para o seu bolso | Ofertas e condições especiais. |
| Sem cadastro obrigatório | Explore as ofertas públicas à vontade. |
| Compre direto na loja | Sem custo adicional pelo nosso link. |

Renderizar apenas benefícios comprovados. Não usar ticker de lojas como prova de parceria. Se ticker mantido, legenda “Lojas com ofertas publicadas” somente com itens reais; em demo “Exemplos de lojas para pesquisa”, sem alegação de parceria.

## Dobra 03 — Busca de produtos

**Eyebrow:** ENCONTRE SEU PRÓXIMO ACHADO  
**Headline:** O que você quer comprar pagando menos?  
**Subheadline:** De uma air fryer ao celular que você namora há meses. Comece procurando por aqui.  
**Placeholder:** Qual produto você está procurando?  
**Label acessível:** Buscar produto ou loja  
**CTA:** Buscar  
**Sugestões:** Air fryer · Celulares · Perfumes · Notebooks · Tênis (somente se termos relevantes; não inferir popularidade sem dados).

## Dobra 04 — Categorias

**Headline:** Tem desconto pra quase tudo que você quer.  
**Subheadline:** Daquele produto que você precisa ao que está há meses na sua lista de desejos. Descubra oportunidades por categoria.  
**CTA:** Ver tudo / Explorar catálogo completo.

| Categoria | Descrição |
|---|---|
| Eletrônicos | Tecnologia boa, sem preço assustador. |
| Casa e cozinha | Deixe sua casa mais completa gastando menos. |
| Beleza e cuidados | Cuide de você sem descuidar do bolso. |
| Moda e acessórios | Estilo não precisa custar uma fortuna. |
| Informática | Faça um upgrade no equipamento, não nas dívidas. |
| Games | Mais diversão. Menos gasto. |
| Eletrodomésticos | Compras grandes merecem descontos à altura. |
| Cursos e produtos digitais | Invista em conhecimento sem gastar além da conta. |
| Pet | Seu melhor amigo merece o melhor. Seu bolso também. |

Não criar categorias ou contagens fictícias. Se cobertura ainda pequena, alternativa: “Encontre achados por categoria.”

## Dobra 05 — Vitrine de ofertas

**Eyebrow:** GARIMPO TÔ LISO  
**Headline:** Achados que fazem seu dinheiro valer mais.  
**Subheadline:** Produtos em promoção, condições especiais e oportunidades selecionadas para quem gosta de fazer bons negócios.  
**Rótulo de grupo:** Achados em destaque (somente seleção realmente destacada)  
**CTA da seção:** Ver todas as ofertas.

### Card — contrato de conteúdo

`{produto}` · `{loja}` · `{preço atual}` · `{preço de referência}` · `{percentual}` · `R$ {economia} a menos na compra.` · `Conferido pela equipe Tô Liso em {data}` · `{condições}` · `Ver oferta na loja` · `Guardar esse achado`.

Exemplo apenas editorial (não inserir em seed nem produção): Air Fryer 5L, de R$ 399,90 por R$ 299,90, 25% OFF arredondado, R$ 100,00 a menos na compra. Loja e data reais são obrigatórias no produto comercial. Se referência inválida, omitir percentual, economia e preço riscado. CTA detalhe versus externo conforme destino real. Ver página de ofertas/detalhe para estados.

## Dobra 06 — Cupons de desconto

**Eyebrow:** ANTES DE FINALIZAR O CARRINHO  
**Headline:** O desconto que faltava pode estar em um cupom.  
**Subheadline:** Já escolheu o que vai comprar? Confira se existe um cupom para pagar ainda menos na sua loja favorita.  
**CTA do card:** Ver cupom e condições.  
**CTA da seção:** Descobrir mais cupons.

Exemplo ilustrativo editorial: 15% OFF; Desconto em produtos selecionados; Consulte as condições, a compra mínima e a validade. Não publicar exemplo como real. Exibir código somente quando liberado; se consulta externa, “Consultar na loja”.

## Dobra 07 — Como funciona

**Headline:** Você já trabalhou para ganhar seu dinheiro. Deixa o garimpo com a gente.

| Passo | Título | Texto |
|---|---|---|
| 01 | A gente garimpa | Procuramos ofertas e cupons em diferentes lojas. |
| 02 | Você escolhe | Confira os preços, descontos e condições das oportunidades. |
| 03 | Seu bolso agradece | Aproveite o que vale a pena diretamente na loja responsável. |

**CTA contextual (se houver):** Encontrar meu próximo achado.

## Dobra 08 — Diferencial competitivo e confiança

**Eyebrow:** NEM TODO DESCONTO MERECE O SEU DINHEIRO  
**Headline:** Tem promoção que só é boa pra quem vende.

Preço riscado não é garantia de economia. Cupom anunciado nem sempre funciona. E uma etiqueta enorme de desconto não significa que você encontrou um bom negócio.

Por isso, o Tô Liso combina tecnologia e curadoria humana para ajudar você a identificar oportunidades com mais informação.

| Pilar | Texto |
|---|---|
| Gente de verdade por trás dos achados. | A tecnologia ajuda. O olhar humano faz parte da seleção. |
| Verificação com data e condições. | Você sabe quando aquela oportunidade foi conferida. |
| Seu dinheiro continua sob seu controle. | Você decide se vale a pena comprar, quando e onde. |

**Fecho:** A gente encontra. Você decide.

Nota próxima aos dados: “Preços, estoque, frete e condições podem mudar na loja após a última conferência.”

## Dobra 09 — Créditos e recompensas (somente sistema transacional ativo)

**Eyebrow:** VANTAGENS DE FAZER PARTE DO CLUBE  
**Headline:** Seu dinheiro não precisa sair do bolso para você ganhar benefícios.  
**Subheadline:** Participe do Clube Tô Liso, acumule créditos pelas atividades disponíveis e use-os para desbloquear benefícios selecionados.

**Atividades:** Faça check-in · Convide seus amigos · Desbloqueie benefícios (apenas as habilitadas).  
**CTA:** Ativar minha Conta Tô Liso.  
**Microcopy:** Sem cobrança para ativação, conforme as regras vigentes.

Não usar promessa de saldo ou conta anônima no estado atual. Em demo, seção comercial oculta; se requisito de preservar simulador, link discreto “Conhecer a prévia de créditos”, claramente ilustrativo.

## Dobra 10 — Comunidade

**Eyebrow:** FAÇA PARTE DO CLUBE  
**Headline:** Achado bom demais pra guardar só pra gente.

Sabe aquele amigo que sempre encontra tudo mais barato? Agora imagine ter uma comunidade inteira procurando oportunidades e compartilhando descontos com você.

Receba ofertas, cupons e achados selecionados diretamente no seu celular.

**CTAs:** Entrar no grupo do WhatsApp · Entrar no Telegram.  
**Microcopy:** Participação gratuita nos canais gratuitos oficiais.

Apenas canais oficiais ativos e URLs verificadas; ocultar bloco se nenhum estiver pronto. Não afirmar contribuição de membros já existente; adaptar à variante pré-lançamento se necessário.

## Dobra 11 — Blog

**Nome editorial:** Manual do Liso.  
**Headline:** Não é só sobre ganhar desconto. É sobre parar de perder dinheiro.  
**Subheadline:** Aprenda a identificar falsas promoções, escapar de ciladas, encontrar bons negócios e fazer seu dinheiro render mais.

| Chamadas editoriais sugeridas | Ângulo |
|---|---|
| 7 sinais de que aquela promoção não é tão boa quanto parece | Autoproteção |
| O barato que sai caro: como identificar uma falsa economia | Aversão à perda |
| Antes de parcelar uma compra, faça estas contas | Controle financeiro |
| Como descobrir se vale a pena esperar a próxima promoção | Inteligência de compra |
| O frete que engole seu desconto | Revelação |
| Por que comprar algo desnecessário com 70% OFF ainda é gastar dinheiro | Consumo consciente |

**CTA:** Aprender a comprar melhor. Exibir apenas artigos realmente publicados; os títulos acima são pauta, não publicação fictícia. Sem blog ativo, ocultar.

## Dobra 12 — Encerramento

**Headline:** Da próxima vez que for comprar alguma coisa, lembra da gente.  
**Subheadline:** Seu dinheiro deu trabalho para entrar. Vale a pena pensar antes de deixar ele sair.  
**CTA:** Encontrar meu próximo achado.  
**Marca:** TÔ LISO.  
**Tagline:** Desconto pra não ficar mais liso.

# Versão operacional — DEMO / pré-lançamento

**Hero (texto aprovado):** O CLUBE DE QUEM NÃO GOSTA DE PAGAR CARO  
**H1:** Antes de pagar caro, passa no Tô Liso.  
**Texto:** Estamos construindo um jeito mais inteligente de encontrar ofertas, descobrir cupons e fazer seu dinheiro valer mais.

Enquanto preparamos nossos próximos achados, aproveite a busca para pesquisar produtos diretamente nas lojas.

**CTA:** Pesquisar produtos.  
**Aviso:** Plataforma em pré-lançamento. Os preços e cupons demonstrativos são ilustrativos.  
**Assinatura:** Todo mundo fica liso. Só não precisa pagar caro.

| Dobra | Variante operacional |
|---|---|
| 02 | “Pesquise direto nas lojas” / “Explore sem cadastro” se verdadeiro; não alegar curadoria concluída |
| 03 | “O que você quer comprar?” · “Buscar produto ou loja” · “Buscar” |
| 04 | “Explore por categoria” · “Produtos ilustrativos para conhecer a experiência.” |
| 05 | “Conheça a prévia dos achados” · “Estes produtos e preços são exemplos. Consulte as lojas para saber as condições atuais.” · Pesquisar nas lojas |
| 06 | “Uma prévia dos cupons” · “Os cupons exibidos são exemplos fictícios e não podem ser usados.” · Ver exemplos (se mantidos); nenhum resgate real |
| 07 | “Pesquisar antes de comprar ficou mais simples.” · 1. Busque um produto. 2. Confira preços e condições nas lojas. 3. Decida se vale a pena. |
| 08 | “Nem tudo que parece promoção está barato.” · “Estamos preparando a curadoria do Tô Liso. Por enquanto, confira as condições diretamente nas lojas.” |
| 09 | Ocultar benefício real; se simulador mantido, “Conheça a prévia de créditos” · “Apenas demonstração. Nenhum crédito real é debitado.” |
| 10 | Ocultar se canais indisponíveis |
| 11 | Ocultar se blog indisponível |
| 12 | Headline e texto originais, CTA “Pesquisar produtos” |

Se houver catálogo real mas vazio: hero “Antes de pagar caro, passa no Tô Liso.”; “Ainda estamos preparando os primeiros achados. Enquanto isso, pesquise produtos diretamente nas lojas.”; CTA Pesquisar produtos. Não usar exemplos fictícios como fallback de catálogo real. Em falha: “Não conseguimos carregar as ofertas agora.” + Tentar novamente. Em loading: “Buscando os achados...” e skeleton; não mostrar vazio prematuramente.

## SEO/OG

LIVE_READY: título “Tô Liso | Ofertas, promoções e cupons de desconto”; descrição “Encontre ofertas e cupons selecionados, confira as condições e compre diretamente na loja. Antes de pagar caro, passe no Tô Liso.” Se cupons não estão disponíveis, remover referência a cupom ativo. DEMO: “Tô Liso | Prévia e pesquisa de produtos” / “Conheça o Tô Liso e pesquise produtos diretamente nas lojas. A vitrine de demonstração contém exemplos ilustrativos.” Manter canonical de SITE_URL real; revisar imagem OG e alt, JSON-LD WebSite e Twitter sem inventar URL ou oferta.

## Ajustes explícitos em relação à proposta aprovada

“R$ 100,00 a menos no seu bolso” corrigido para “R$ 100,00 a menos na compra” (correção indicada no final da auditoria). “Sem cobrança para ativação, conforme as regras previstas para o MVP” ajustado para “conforme as regras vigentes” somente se comprovado; caso contrário ocultar. Nenhuma alteração do conceito ou ordem das 12 dobras.

## Critérios específicos

- [ ] 12 dobras na ordem definida na versão-alvo; gates e ocultações justificados no estado atual.
- [ ] Hero literal e CTAs adequados em demo/live/vazio; nenhum exemplo parece oferta real.
- [ ] Busca/filtros e âncoras funcionam; layout mobile/desktop preservado.
- [ ] Cupons sem liberação, créditos e canais inativos não prometem ação; títulos e metadados coerentes.
- [ ] Nenhuma alteração de backend, autenticação ou dados para fazer a copy funcionar.
