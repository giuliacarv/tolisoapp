# PRD — pescaoferta.com MVP

Atualizado em 02/12/2026. Brownfield; descreve o produto existente e o menor lançamento verificável, sem tratar todos os elementos da interface como operacionais.

## Produto

pescaoferta.com ajuda pessoas no Brasil a encontrar ofertas e cupons válidos em lojas. Essa proposta é inferida das rotas, conteúdo e cadastro de catálogo. Os documentos existentes não estabelecem uma persona formal, uma regra comercial de monetização nem um acordo de afiliação. Não declare parceria ou comissão sem evidência.

## Escopo mínimo do lançamento

O produto precisa entregar descoberta comercial com dados reais, fonte e validade verificadas, links corretos e um estado vazio honesto. O catálogo atual não contém produtos ou cupons; portanto a proposta central ainda não pode ser demonstrada em produção. O catálogo pode ser mantido por processo editorial controlado usando o manifesto e o gerador SQL existentes. Não há necessidade comprovada de coleta automática.

O escopo de conta escolhido na documentação de produto inclui perfil, favoritos e histórico recente sincronizado, além da experiência local para visitantes. O app implementa essas jornadas, mas a validação final de sessão e e-mail com uma conta controlada ainda está pendente.

O MVP pode começar com ofertas verificadas de produtos e zero cupons, conforme DEC-012. A interface deve informar quando não houver cupons disponíveis.

## Fora do MVP ou demonstrativo

- Pagamentos, compra de créditos, ledger no servidor e validação operacional de cupons.
- Comparação automática de preços, inteligência artificial, alertas automáticos e fila offline/Realtime.
- Formulário de contato ativo, coleta automática ou alegação de afiliação.
- Conteúdo comercial de mock como dado publicável.

## Requisitos rastreáveis

Em 03/12/2026, o usuário solicitou planejar um painel administrativo próprio (DEC-014, ECO-P1-04). É extensão planejada da operação editorial; não está implementada nem é bloqueio adicional para lançar com o processo editorial atual. A especificação executável está em [ECO-P1-04](specs/ECO-P1-04-admin/README.md).

| ID | Requisito e aceite |
| --- | --- |
| REQ-CAT-01 | Mostrar somente ofertas reais, publicáveis, não expiradas e com loja, preço, validade, fonte e destino conferidos. Um mock nunca pode aparecer como oferta real. |
| REQ-CAT-02 | Permitir lista, detalhe, busca, categoria e loja sobre o catálogo público. Sem configuração, qualquer demonstração deve estar identificada. Com configuração completa e resposta vazia, mostrar zero resultados; não substituir a resposta por mocks. Configuração parcial ou inválida deve explicar a indisponibilidade. |
| REQ-CAT-03 | Cupons são opcionais no lançamento. Quando houver cupons, mostrar somente os que têm código, condição, validade e fonte verificadas. A ausência de cupons deve ficar explícita. |
| REQ-ACC-01 | Cadastro, confirmação, login, recuperação, redefinição e logout usam fronteira de servidor e credenciais em POST, sem expor valores na URL. A confirmação de e-mail é exigida; o app não declara entrega baseada apenas no aceite SMTP. |
| REQ-ACC-02 | Usuário autenticado pode consultar e salvar perfil. Estados de hidratação, envio, erro e sucesso são visíveis e preservam os campos em falhas. |
| REQ-ACC-03 | Visitantes mantêm favoritos locais; usuários autenticados podem salvar, remover e importar explicitamente itens públicos, com persistência isolada por conta. |
| REQ-ACC-04 | Visitantes mantêm histórico local. Usuários autenticados consultam e limpam histórico sincronizado e podem importar explicitamente até 12 itens públicos, mantendo ordem e deduplicação. |
| REQ-PRIV-01 | Termos, privacidade e cookies devem corresponder ao comportamento real. Política provisória precisa de revisão jurídica antes de publicação; esta documentação não é parecer legal. |
| REQ-REL-01 | Publicação exige conta Netlify autorizada, origem pública definida, variáveis corretas, callbacks do Supabase, HTTPS, smoke tests e rollback. Build verde isoladamente não satisfaz o requisito. |
| REQ-OPS-01 | Conteúdo de catálogo tem fonte, autorização de uso, verificação de disponibilidade e validade, processo de atualização e evidência de expiração/remoção. |
| REQ-CRED-01 | Decisão da Giulia em 08/12/2026: créditos, conquistas e resgate são permitidos na interface pública, com saldo no navegador, sem valor financeiro, até existir ledger no servidor. Compra de créditos e pagamentos seguem desabilitados. |
| REQ-ADM-01 | Somente operadores explicitamente autorizados acessam dados e operações administrativos, com proteção de servidor e banco. Usuários comuns não se promovem. |
| REQ-ADM-02 | Salvar e reabrir rascunhos incompletos, com falhas por campo, dados preservados e detecção de edição concorrente. Editar publicado mantém a versão pública até publicação explícita. |
| REQ-ADM-03 | Publicar, pausar e arquivar com validação comercial, versão, autorização e auditoria em operação atômica; preservar IDs, URLs e referências existentes. |
| REQ-ADM-04 | Exibir situação pública efetiva, pendências de revisão/validade, filtros, prévia privada e histórico. Não fabricar métricas ou evidência de conferência. |
| REQ-ADM-05 | Gerenciar imagens, lojas, categorias, fontes e cupons conforme os contratos públicos, direitos de uso e proteção de dependências; cupons continuam opcionais. |
| REQ-ADM-06 | Operação administrativa responsiva e acessível em Solaris, com teste de autorização por API, falhas, concorrência e jornada até a leitura pública. |
| REQ-ADM-07 | Disponibilizar no `/admin` cinco entradas de produtos afiliados — manual, CSV, URL assistida, feed e API oficial — com capacidades reais por fonte, prévia, proveniência e convergência no mesmo editor/revisão/publicação. A entrada manual deve passar o gate ponta a ponta antes de iniciar a implementação das outras quatro. Extensão planejada em 07/12/2026, não homologada. |
| REQ-ADM-08 | Importações e sincronizações têm execução persistente, resultado por item, idempotência, retomada, controle de duplicidade/concorrência e preservação de edições humanas; atualização comercial gera proposta revisável sem publicação automática. |
| REQ-ADM-09 | Gerar e persistir links afiliados por provedor no editor de ofertas. Exigir comprovação antes de habilitar automação, manter alternativa manual e separar parametrização de teste da publicação. |

## Jornadas

### Visitante

Abre a home Solaris, navega pelas ofertas/cupons públicos, busca e filtra. O catálogo vazio deve explicar que ainda não há itens disponíveis, sem inventar ofertas. Favoritos e histórico locais só persistem neste navegador.

### Usuário autenticado

Cria conta e confirma o endereço; entra, mantém sessão em cookies HttpOnly e acessa perfil, favoritos e histórico. Ações sensíveis têm feedback persistente, falha explícita e não repetem silenciosamente. O fechamento do lançamento exige uma sessão real validada no host final quando a conta estiver no escopo.

## Decisões de produto pendentes

1. Qual fonte autorizada fornecerá os primeiros itens comerciais e quem responderá por atualizar/retirar conteúdo?
2. Qual volume inicial de ofertas verificadas atende ao lançamento?
3. O nível do plano Supabase é suficiente quanto à proteção contra senhas vazadas, ou esse controle será requisito de lançamento com custo?
4. Qual profissional revisará Termos e Política de Privacidade?

Até essas respostas, não fixe uma quantidade mínima arbitrária de ofertas, não faça upgrade e não publique.
