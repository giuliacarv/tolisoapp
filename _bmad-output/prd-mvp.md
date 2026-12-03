# PRD — EconomizAI MVP

Atualizado em 02/12/2026. Brownfield; descreve o produto existente e o menor lançamento verificável, sem tratar todos os elementos da interface como operacionais.

## Produto

EconomizAI ajuda pessoas no Brasil a encontrar ofertas e cupons válidos em lojas. Essa proposta é inferida das rotas, conteúdo e cadastro de catálogo. Os documentos existentes não estabelecem uma persona formal, uma regra comercial de monetização nem um acordo de afiliação. Não declare parceria ou comissão sem evidência.

## Escopo mínimo do lançamento

O produto precisa entregar descoberta comercial com dados reais, fonte e validade verificadas, links corretos e um estado vazio honesto. O catálogo atual não contém produtos ou cupons; portanto a proposta central ainda não pode ser demonstrada em produção. O catálogo pode ser mantido por processo editorial controlado usando o manifesto e o gerador SQL existentes. Não há necessidade comprovada de coleta automática.

O escopo de conta escolhido na documentação de produto inclui perfil, favoritos e histórico recente sincronizado, além da experiência local para visitantes. O app implementa essas jornadas, mas a validação final de sessão e e-mail com uma conta controlada ainda está pendente.

O MVP pode começar com ofertas verificadas de produtos e zero cupons, conforme DEC-012. A interface deve informar quando não houver cupons disponíveis.

## Fora do MVP ou demonstrativo

- Créditos e saldo demonstrativo, pagamentos, resgates e validação operacional de cupons.
- Comparação automática de preços, inteligência artificial, alertas automáticos e fila offline/Realtime.
- Formulário de contato ativo, painel administrativo, coleta automática ou alegação de afiliação.
- Conteúdo comercial de mock como dado publicável.

## Requisitos rastreáveis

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
| REQ-CRED-01 | Não apresentar créditos, pagamentos ou resgates como operacionais. Liberar essa área exige produto, backend e autorização próprios; não faz parte deste MVP. |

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
