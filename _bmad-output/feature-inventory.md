# Inventário funcional

Base: inspeção do código/documentação da branch e leitura somente de metadados remotos em 02/12/2026. A consulta de administração confirma contagens e configuração RLS, mas não substitui a checagem REST pública. Quando o workspace não tem configuração, o resultado está marcado como bloqueado.

| Área | Finalidade e regra | Estado atual | Dependências, exceções e aceite |
| --- | --- | --- | --- |
| Home Solaris | Entrada pública e descoberta de catálogo | IMPLEMENTADA; evidência histórica de Playwright consta no documento de usuário final | A validação desta missão precisa reexecutar a suíte local; estado visual por navegador é separado de conteúdo real. |
| Ofertas e detalhes | Navegar produtos ativos e levar ao destino validado | BLOQUEADA por conteúdo: tabela products tem 0 linhas | Serviços e rotas existem. Sem dados reais, disponibilidade, preço e destino comercial não podem ser aceitos. |
| Cupons e detalhes | Exibir código, condições e expiração conferidos | SEM CONTEÚDO, opcional no lançamento (DEC-012) | A consulta administrativa encontrou zero cupons. A interface deve indicar a ausência. |
| Busca, categoria, filtro e loja | Encontrar itens do catálogo | IMPLEMENTADA, sem prova comercial com catálogo vazio | Testar com itens autorizados e atuais antes de considerar a jornada comercial validada. |
| Catálogo Supabase | Leitura de stores/categories/products/coupons | VALIDADA quanto às contagens administrativas e RLS habilitada; REST local BLOQUEADA sem configuração no checkout C: | Leitura administrativa em 02/12: 2 lojas, 6 categorias, 0 produtos, 0 cupons; RLS ativa nas 7 tabelas. A consulta ao usuário anônimo precisa ser repetida com config pública quando disponível. |
| Cadastro e confirmação | Criar conta e exigir confirmação por e-mail | IMPLEMENTADA; entrega final BLOQUEADA | Registro anterior mostra Auth aceitou o envio e atualizou confirmation_sent_at. Entrega ao destinatário não foi verificada no Track Delivery. |
| Login, sessão, refresh e logout | Acesso autenticado por cookies HttpOnly e desafio TOTP quando a conta exige AAL2 | IMPLEMENTADA; login por UI móvel validado no projeto isolado; jornada real integral BLOQUEADA | Em mobile 390×844, POST de login no app local chegou a `/minha-conta` e renderizou perfil de conta QA. O site publicado também abriu `/entrar` com campos ativos, mas nenhum login de conta real foi enviado. Refresh, logout e metadados de cookie ainda precisam de homologação. |
| Recuperação/redefinição de senha | Solicitar e concluir alteração de senha | IMPLEMENTADA, validação real pendente | Exige e-mail entregue, callback real e sessão válida; erros e parâmetros sensíveis não devem vazar na URL. |
| Perfil | Persistir nome e dados permitidos da conta | IMPLEMENTADA, validação real pendente | Tabela privada, autenticação e RLS; testar com sessão real e falhas de rede. |
| Gestão de conta do usuário final | Editar perfil, trocar senha com validação da senha atual, solicitar troca de e-mail, encerrar sessões, exportar dados, gerir TOTP e excluir a conta | IMPLEMENTADA NO CÓDIGO; HOMOLOGAÇÃO REAL PENDENTE | Operações privadas no servidor; senha e códigos trafegam por POST; MFA exige AAL2 quando cadastrado. Exclusão exige reautenticação por e-mail e frase explícita, usa chave Auth privada no servidor e cascatas de perfil/favoritos/histórico; cache e armazenamento local associado são limpos após sucesso. Homologar entrega do e-mail, chave privada, possíveis FKs restritivas e a jornada real. Política revisada de forma operacional, ainda pendente de revisão jurídica; pedidos além de autoexclusão não têm canal oficial publicado. |
| Favoritos | Salvar/remover; local para visitante e Supabase por conta | IMPLEMENTADA no checkout; visitante comprovado no deploy público; sincronização UI autenticada ainda pendente | Playwright local 6/6 desktop/mobile; no site público atual, contexto móvel isolado salvou, abriu `/favoritos`, persistiu após recarga e removeu sem escrita Supabase. Serviço 3/3; PGlite 2/2; API/RLS com JWTs Auth reais passou 13/13 no projeto isolado. O login de UI móvel no app local chegou ao painel QA, mas o teste seguinte expirou ao abrir o fixture e não gravou favorito. Importação explícita limitada a 12 produtos públicos. |
| Histórico recente | Até 12 itens, local para visitante e sincronizado na conta | IMPLEMENTADA; proteção de escrita e isolamento têm validação histórica | RPCs conferem visibilidade e identidade; validar sessão real e resultado atualizado do servidor. |
| RLS e grants de conta | Proteger dados privados e limitar operações | VALIDADA em auditoria documentada e RLS=true na consulta de 02/12 | O isolamento SQL com rollback passou segundo db/README.md; não repetir escrita remota nesta missão. |
| Créditos | Demonstrar conceito e explicar estado real | FORA DO MVP / SIMULADA | Saldo demonstrativo não representa conta, débito ou benefício. |
| Pagamento e resgate | Benefício transacional | FORA DO MVP / AUSENTE | Não construir no front isoladamente; depende de produto, serviço seguro e autorização. |
| Contato | Solicitar suporte | FORA DO MVP / desativado | A interface informa indisponibilidade; não existe operação persistente comprovada. |
| Termos, privacidade e cookies | Informar usuário e preferências | PARCIAL | Conteúdo existe; Política de Privacidade é provisória e aguarda revisão jurídica. |
| Operação editorial | Cadastrar e expirar itens reais | PARCIAL | Manifesto e gerador SQL local existem; não há painel administrativo. Nenhuma escrita remota será feita sem autorização. |
| Netlify e domínio público | Servir release SSR em conta autorizada | PARCIAL | A equipe `giuliajcarva` contém o site `pescaoferta-pescaoferta` com deploy `ready`; smoke HTTPS das rotas passou. O deploy não informa branch/commit; domínio canônico, Auth autenticado, variáveis/callbacks e rollback ainda não foram comprovados. Ver `current-state.md`. |
| IA, preço comparativo, alertas | Expansões de produto | FORA DO MVP | Não anunciar nem manter como fluxo funcional de lançamento. |

## Leitura de status

- VALIDADA: comportamento/evidência específica executada.
- IMPLEMENTADA: código está presente, mas a integração ou jornada não foi comprovada.
- PARCIAL: somente parte do contrato está realizada.
- SIMULADA: usa valor ou serviço demonstrativo.
- AUSENTE: não há implementação.
- COM DEFEITO: existe reprodução atual de falha.
- BLOQUEADA: requisito depende de dado, conta, decisão ou ambiente externo.
- FORA DO MVP: intencionalmente adiada.
