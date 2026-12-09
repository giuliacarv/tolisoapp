# Diagnóstico de entrega SMTP — ECO-P0-02

Verificação em 03/12/2026, solicitada pelo usuário. Evidência obtida pelo conector Gmail em formato metadata, sem ler ou registrar códigos, senhas ou links de autenticação. Nenhuma configuração do servidor SMTP foi alterada nesta etapa.

## Evidência

| Verificação | Resultado |
| --- | --- |
| Duas confirmações, 15h05 e 15h09 BRT | SPF PASS, DKIM PASS, DMARC PASS |
| Mensagem de recuperação solicitada pelo site, 15h29 BRT | Recebida em INBOX, UNREAD; SPF PASS, DKIM PASS, DMARC PASS |
| Transporte até Gmail | TLS 1.3 |
| Servidor de saída observado | pro119.dnspro.com.br, 186.209.113.107 |
| DNS reverso e direto | PTR do IP aponta ao host; A do host retorna o mesmo IP |
| Message-ID nas três mensagens | Gmail acrescentou identificador com SMTPIN_ADDED_MISSING@mx.google.com |
| Reputação global e listas de bloqueio | Não determinada. Consulta web Spamhaus indisponível; isso não prova presença nem ausência em lista |

O registro de Message-ID indica ausência desse cabeçalho na entrega ao Gmail. É uma falha verificável de formação da mensagem; não comprova sozinho a causa da classificação anterior como spam. SPF/DKIM/DMARC não precisam ser alterados com base nesta amostra. A classificação INBOX nesta caixa após retirada do spam não comprova entrega global nem reputação boa.

O teste de recuperação solicitou somente o envio. Nenhum link foi aberto, código consumido ou senha alterada. O corpo resumido da mensagem ainda era baseado em link; não representa validação da recuperação por código.

## Bloqueio e correção proposta

Painel https://grupometha.com.br:2083 aberto no Edge, sem sessão. A correção de submissão SMTP no Exim pode exigir WHM/root ou suporte da hospedagem; cPanel comum não equivale a acesso de administrador do servidor. Aguardando login e identificação do nível de acesso. Não procurar credenciais em outras pastas nem alterar toda a configuração do servidor por tentativa.

Correção a avaliar pelo administrador: assegurar Message-ID único e válido para cada mensagem submetida por SMTP autenticado, antes da assinatura DKIM, preservando um Message-ID já existente. Restringir a regra ao fluxo autorizado quando possível. Investigar na origem Supabase ou na submissão Exim; não inserir esse cabeçalho no HTML do template.

## Solicitação técnica pronta para o suporte — não enviada

Assunto: Mensagens SMTP autenticadas chegam ao Gmail sem Message-ID

Identificamos ausência de Message-ID nos e-mails transacionais do pescaoferta.com, remetente app1@grupometha.com.br, enviados pelo Supabase via SMTP autenticado ao servidor pro119.dnspro.com.br (186.209.113.107). O Gmail acrescenta um identificador contendo SMTPIN_ADDED_MISSING@mx.google.com. SPF, DKIM e DMARC passam e o transporte usa TLS 1.3; PTR/A também conferem.

Exemplos para localizar nos logs Exim, em 03/12/2026 (BRT):

- 15h05:46: 1xZBBj-0000000CctZ-05uF
- 15h09:39: 1xZBFU-0000000Cgvn-0myo
- 15h29:15: 1xZBYS-0000000D58e-0S3S

Solicitamos verificar a geração/preservação de Message-ID no fluxo SMTP autenticado, antes da assinatura DKIM, e a reputação/limitações do IP de saída. Favor informar a alteração proposta e confirmar que não afeta outros remetentes nem enfraquece autenticação. Após correção, precisamos validar que uma mensagem nova chega com Message-ID de origem, SPF/DKIM/DMARC aprovados e sem reescrita pelo Gmail.

## Aceite pendente

Após acesso/correção, fazer um novo envio para caixa controlada, ler somente metadados e verificar cabeçalho de origem, autenticação e pasta. Uma segunda caixa/provedor controlado ainda precisa ser disponibilizada para comparação. Não declarar solução universal de spam com base numa única caixa.

## Referências

- [Diretrizes Gmail: Message-ID, autenticação e reputação](https://support.google.com/mail/answer/81126?hl=pt-BR).
- [Exim atual: tratamento de Message-ID em mensagens locais/submission](https://exim.org/exim-html-current/doc/html/spec_html/ch-message_processing.html).
- [cPanel: mensagens que chegam sem Message-ID](https://support.cpanel.net/hc/en-us/articles/360062402934-The-message-ID-header-is-missing-from-some-email-messages-that-arrive-at-my-server).

## Inspeção autenticada no cPanel — continuação de 03/12/2026
Usuário abriu sessão no Chrome. Email Deliverability > domínio principal grupometha.com.br confirmou DKIM Valid, SPF Valid, DMARC Valid e Reverse DNS (PTR) Valid; Mail HELO pro119.dnspro.com.br. Tools identifica Shared IP Address 186.209.113.107 e conta grupometha. Acompanhar entrega, filtrado para a caixa controlada, retornou seis registros de êxito com resultado Aceito, incluindo o teste de 15h29:15. Relatório mantido aberto para revisão. A lista de ferramentas disponível é de cPanel de usuário, sem Exim Configuration Manager/WHM. Nenhuma configuração foi alterada. Ajuste do Message-ID continua dependente de administrador da origem SMTP/WHM ou suporte da hospedagem; não é uma mudança nos registros DNS que o painel validou. Ainda não existe prova de reputação global nem de resolução universal do spam.

## Inspeção WHM — continuação de 03/12/2026
Usuário abriu o WHM no Chrome. Sessão identificada como methaage, pacote Revenda Developer. Menu completo expandido: Email oferece relatórios de entrega, solução de problemas, transmissores e resumo de envio. Exim Configuration Manager e administração de serviços não estão disponíveis. Não foi tentado contornar ACL nem alterar permissões. O bloqueio é o nível de acesso da revenda, não ausência de sessão WHM. Correção precisa ser aplicada pela hospedagem com administração Exim ou na origem Supabase. Pedido ao suporte acima permanece pronto e não enviado. Nenhuma configuração remota alterada nesta continuação.
