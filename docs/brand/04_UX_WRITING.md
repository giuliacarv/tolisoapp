# 04 — UX Writing e microcopy

**Contrato:** texto deve refletir efeito real da ação. Usar interpolação de dados seguros, nunca placeholders literais em produção. Se um recurso não existir, não mostrar CTA funcional.

## Biblioteca canônica

| Contexto | Texto |
|---|---|
| Acessar oferta real | Ver oferta na loja |
| Detalhes | Ver detalhes |
| Cupom público com código liberado | Ver cupom |
| Cupom apenas consultável | Ver cupom e condições / Consultar na loja (conforme destino) |
| Copiar código disponível | Copiar meu cupom |
| Cópia concluída | Cupom copiado! Agora é só conferir as condições na loja. |
| Cópia falhou | Não conseguimos copiar. Tente novamente ou selecione o código. |
| Compartilhar | Compartilhar esse achado |
| Favoritar | Guardar esse achado |
| Favorito adicionado | Achado guardado! |
| Remover favorito | Remover dos favoritos |
| Favorito removido | Achado removido dos favoritos. |
| Oferta expirada | Essa oportunidade já passou. Bora encontrar outra? |
| Cupom expirado | Esse cupom perdeu a validade. Confira outras oportunidades. |
| Busca sem correspondência | Sem mensagem de ausência; manter busca/filtros e pesquisa externa disponível. |
| Busca externa | Pesquisar diretamente nas lojas |
| Favoritos vazios | Encontrou algo que gostou? Guarde aqui para rever depois. |
| Erro de conexão | Opa, algo não carregou. Tente novamente. |
| Carregamento de ofertas | Buscando os achados... |
| Verificado | Conferido pela equipe Tô Liso em {data} (somente com registro real) |
| Verificação pendente | Oferta aguardando verificação |
| Preço potencialmente alterado | O preço pode ter mudado desde a última conferência. |
| Check-in validado | Check-in feito! Seus créditos chegaram. |
| Indicação pendente | Seu convite está aguardando validação. |
| Indicação aprovada | Mais um amigo no Clube. Mais créditos para você. |
| Créditos insuficientes | Faltam {quantidade} créditos para desbloquear esse benefício. |
| Convite | Chama aquele amigo que também adora pagar menos. |

## Estados complementares

| Estado | Título / texto | CTA |
|---|---|---|
| Fallback visual público | Usar somente produtos simbólicos já existentes, sem rótulo de demonstração/ausência e sem tratá-los como prova comercial. | Pesquisar nas lojas |
| Busca/filtros sem correspondência | Omitir grade, mensagem e contagem; manter busca, filtros ativos, limpar filtros e links externos quando houver termo. | Pesquisar nas lojas |
| Busca/filtros sem correspondência | Omitir grade, mensagem e contagem; manter busca, filtros ativos, limpar filtros e links externos quando houver termo. | Pesquisar nas lojas |
| Erro de catálogo | Não conseguimos carregar as ofertas agora. | Tentar novamente |
| Sem cupom liberado | O código ainda não está disponível por aqui. Confira as condições na loja, se houver link. | Consultar na loja, somente se link válido |
| Cupons sem itens elegíveis | Ocultar grade, mensagem e contagem; manter filtros e links externos existentes. | Páginas de promoção das lojas |
| Oferta indisponível | Essa oferta não está disponível no momento. | Ver outras ofertas |
| Link ausente | Link da loja indisponível. | Sem CTA externo |
| Validade ausente | Validade não informada pela loja. | — |
| Checagem ausente | Sem verificação registrada. | — |
| Preço de referência ausente | Mostrar apenas preço conhecido; sem percentual/economia. | — |
| Desconto condicionado | Preço com {condição}; confira as regras. | Ver condições |
| Sessão expirada | Sua sessão terminou. Entre novamente para continuar. | Entrar |
| Formulário inválido | Confira os campos indicados e tente novamente. | Corrigir dados |
| Ação em progresso | Salvando... / Entrando... / Enviando... | Desabilitar duplicidade, aria-busy |
| Ação falhou | Não foi possível concluir. Tente novamente. | Tentar novamente |
| Suporte desativado | Nosso atendimento ainda não está disponível por aqui. | Central de ajuda |
| Créditos/resgates sem operação ativa | Ocultar saldo, simulação, CTA e superfície pública de crédito. | Nenhum CTA |

## Formulários e autenticação

Campos: Nome, E-mail, Senha, Código de confirmação, Nova senha. Exibir/ocultar senha com rótulo acessível. Não expor e-mails/segredos em URLs, logs ou analytics. Em recuperação: mensagem neutra “Se este e-mail estiver associado a uma conta, siga as instruções enviadas.” respeitando o fluxo e evitando enumeração. Mensagens de envio dependem do retorno do servidor. Preservar valores seguros após erro. Não inventar duração de OTP, política de senha ou prazo de resposta.

Conta por chave é uma proposta do MVP, não a autenticação atual: “Guarde sua Chave Tô Liso. Ela é necessária para acessar seus créditos em outro dispositivo.” Se não houver recuperação, avisar “Se perder a chave e não tiver uma sessão válida, você poderá perder o acesso à conta.” Nunca copiar automaticamente, compartilhar ou inserir chave em link de convite. Só mostrar esse fluxo após implementação aprovada.

## Dados e acessibilidade

- Valores em BRL e datas localizadas; calcular economia só com referência válida e preço comparável; “R$ {valor} a menos na compra”, nunca “a menos no seu bolso”.
- Rótulos de erro legíveis por tecnologia assistiva; manter `aria-label`, `aria-live`, `role=alert`, foco e teclado. Não substituir label por placeholder; status não pode depender apenas de cor.
- Mensagens de sucesso só após confirmação da ação. Texto de CTA corresponde ao destino e não implica compra concluída.
- Não reusar “verificado” para exemplos, nem “cupom válido” se a checagem não prova uso atual. Não afirmar comparação de todas as lojas.
- Estados devem estar presentes em mobile e desktop; regras de negócios e mensagens de segurança mantêm significado original.

## Vocabulário editorial

| Evitar | Priorizar |
|---|---|
| Catálogo público | Ofertas, achados (se reais) |
| Usuário | Você, membro do Clube (somente membro real) |
| Consultar catálogo | Encontrar ofertas |
| Monetização | Como o Clube se mantém |
| Destino externo | Loja responsável |
| Fonte identificada | Loja e origem da oferta |
| Realizar check-in | Fazer check-in |
| Consumir créditos | Usar créditos |
| Efetuar resgate | Desbloquear benefício |
| Plataforma inovadora / experiência única / solução completa | Benefício ou prova concretos |
| Oferta imperdível / desconto garantido | Economia demonstrável / conferido em {data} |
