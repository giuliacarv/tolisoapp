# 21 — Componentes globais, navegação e SEO | Copy oficial proposta

**Rota/superfície:** `header/footer/cards/modais/404`  
**Prioridade/estado:** P0 · existente  
**Objetivo:** Consolidar identidade em toda a aplicação e preservar contratos compartilhados.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

## Header
**Marca:** TÔ LISO. (texto acessível: Tô Liso — início).  
**Navegação:** Ofertas · Cupons · Categorias · Lojas · Como funciona · Comunidade · Manual do Liso (somente rotas/âncoras existentes e habilitadas).  
**Conta:** Entrar / Minha conta; Favoritos; Créditos somente quando o sistema transacional real estiver ativo; sem link para saldo ou prévia simbólica.
**Busca:** Buscar produto ou loja.  
**Catálogo público:** usar a identidade aprovada e os produtos simbólicos existentes apenas como fallback visual; sem rótulos DEMO/LIVE_EMPTY, pré-lançamento ou ausência e sem alegações comerciais não comprovadas.

## Footer
**Marca:** TÔ LISO.  
**Texto comercial:** O clube de quem não gosta de pagar caro. Garimpamos ofertas e oportunidades para ajudar você a comprar melhor.  
**Assinatura:** Todo mundo fica liso. Só não precisa pagar caro.
**Navegar:** Ofertas · Cupons · Como funciona · Favoritos (links reais).  
**Clube:** Sobre nós · Manual do Liso · Comunidade · Créditos (se habilitados).  
**Suporte:** Central de ajuda · Contato (rotular disponibilidade).  
**Legal:** Termos de uso · Privacidade · Cookies · Afiliados.  
**Rodapé:** © {ano} Tô Liso. Preços e condições sujeitos a alterações pelas lojas.  
**Disclosure real:** Quando aplicável, podemos receber comissão por compras elegíveis feitas pelos nossos links, sem custo adicional para você. Se não há afiliados: “Nesta etapa, as buscas nas lojas não usam links de afiliados.” Não inventar rede social; ocultar ícones sem URL oficial.

## Cards e modais
Usar contratos de ofertas e cupons nos respectivos COPYs e biblioteca UX. Modal de saída (se existente): “Você está indo para {loja}.” · “Confira preço, frete, estoque e condições na loja.” · Continuar para a loja / Voltar. Mostrar disclosure se afiliado. Não exibir simulação de crédito ou resgate; nunca usar confirmação de compra para clique externo.

## Ticker, pesquisa externa e estados
Ticker: “Lojas com ofertas publicadas” somente com publicação verificável; ocultar na ausência e não chamar lojas de parceiras sem confirmação. O fallback de produtos não comprova publicação. Atalhos: “Pesquisar diretamente nas lojas” · “Ver resultados em {loja}”.
**404:** Esse achado saiu do mapa. · “Não encontramos a página que você procura.” · Voltar ao início / Ver ofertas (se disponíveis).  
**Erro global:** Algo não carregou como deveria. · Tentar novamente / Voltar ao início.  
**Acessibilidade:** Pular para o conteúdo principal · Abrir menu · Fechar menu · Buscar · Mostrar/ocultar senha conforme ação. Não trocar rótulo funcional por piada.

## SEO e marca transversal
Títulos de rota “{página} | Tô Liso”. Home e estados conforme master. OG/Twitter/JSON-LD, imagem/alt, nome do site, footer, título de aba e textos de compartilhamento devem ter marca consistente. Não modificar canonical/domain, emails, entidades jurídicas ou nomes técnicos por troca global. Revisar sitemap e noindex sem expor rotas privadas. Não inserir ratings, disponibilidade, desconto ou dados estruturados não comprovados.

## Critérios específicos

- [ ] Sem nome legado público inadvertido; sem links fictícios; meta e noindex coerentes.
- [ ] Modais e cards seguem estados reais; navegação responsiva e acessível; sem alteração de entidades jurídicas/infra.
