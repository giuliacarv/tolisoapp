# 06 — Cadastro editorial de cupons

Status: planejada, não executada. Contratos globais e gates: [plano](../README.md).

Contrato: condições e eventual código de cupom são persistidos, revisados e apresentados corretamente; sem alegação de resgate/validação automática.

Fronteira: DraftCoupon e adaptador público de CouponService, conferência/publicação compartilhando autorização/transação/auditoria da fatia 03. Investigar consumidores existentes antes de adicionar campo nullable `code` ao schema, tipo público e UI. Diferenciar oferta automática sem código de cupom com código; a primeira não recebe botão “Copiar código”. Não preencher código inventado nem colocá-lo só na descrição.

Entrega revisável: `/admin/cupons`, editor de código/tipo/valor/mínimo/condições/loja/origem/validade, preview do cartão público e cópia quando código existir. Reutilizar os componentes editoriais comuns; não duplicar segurança ou workflow. Zero cupons continua estado de lançamento válido.

Verificação: porcentagem >100 e valor inválido negados; limite de compra, código vazio, benefício sem código, expirado e revisão antiga; duplicação sem revisão herdada; copiar código corresponde ao persistido; rascunhos inacessíveis e mesma matriz de publicação da fatia 03. Nenhum teste exige aplicar cupom na loja externa.

Capturar editor e cartão com/sem código; compare-screenshots com cupons públicos e screenshot-critique como último gate visual. Delegado: composição dos campos condicionais. Mantêm-se verdes zero cupons e ofertas de produto. Feedback que muda a fatia: condições reais da fonte exigem outro tipo de benefício.
