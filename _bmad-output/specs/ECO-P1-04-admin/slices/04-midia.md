# 04 — Imagens do catálogo

Status: planejada, não executada. Contratos globais e gates: [plano](../README.md).

Contrato: operador envia imagem utilizável com origem registrada; rascunho privado não publica arquivo automaticamente.

Fronteira: `createMediaUpload`, `completeMediaUpload`, `listCatalogMedia`, `selectOfferMedia` e política de Storage. Valores iniciais propostos: JPEG/PNG/WebP, até 5 MiB e até 6000×6000px; verificar assinatura real e rejeitar arquivo inválido, SVG/HTML e pixel bomb. Fixar configuração e testar os limites antes de ativar. Não buscar imagem de URL arbitrária no servidor.

Entrega revisável: upload com progresso, erro e retentativa; biblioteca com seleção, alt e licença/origem. URL assinada curta para privados. Publicação libera somente cópia de mídia autorizada; rollback da publicação não torna prova privada pública. Imagens públicas não contêm evidência confidencial. A primeira versão não promete eliminar da internet imagens anteriormente publicadas.

Verificação: Storage RLS com anônimo/consumidor/editor/owner; upload forjado, extensão/MIME divergente, tamanho/dimensões limite, arquivo órfão após falha, seleção concorrente e link assinado expirado. Retenção proposta de uploads privados órfãos: sete dias, configurada e documentada antes da ativação, sem apagar mídia referenciada. Testar política com probe em ambiente isolado.

Capturar upload/erro/seletor desktop/mobile, compare-screenshots com editor existente e screenshot-critique como último gate visual. Delegado: apresentação de progresso. Mantêm-se verdes opção de URL autorizada e publicação sem upload. Feedback que muda a fatia: formatos ou dimensões exigidos por fontes reais; direitos de imagem não são presumidos.
