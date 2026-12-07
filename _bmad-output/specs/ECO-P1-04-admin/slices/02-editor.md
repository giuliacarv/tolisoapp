# 02 — Editor de ofertas e prévia privada

Status: planejada, não executada. Contratos globais e gates: [plano](../README.md).

Contrato: rascunho incompleto salva e reabre; editar um publicado não muda a vitrine. Dados persistidos aparecem com versão e horário de confirmação.

Fronteira: `saveOfferDraft({id,expectedVersion,input})`, `getOfferDraft`, schema DraftProduct e `getPublicationReadiness`. A primeira criação também recebe uma chave de operação para que um POST repetido não crie dois rascunhos. Extração de regras comuns do manifesto; o adaptador de prévia compartilha apresentação e conversões com os cards/detalhes públicos, sem inserir fixture em produção.

Entrega revisável: `/admin/produtos/novo`, `/admin/produtos/$id`, formulário por seções, URL de imagem permitida, prévia com selo e checklist. Salvar explícito; confirmar saída se houver mudanças. Valor monetário pt-BR e calendário no fuso exibido. ID/slug público preservados após publicação. Conferência comercial feita em ação explícita separada, vinculada à versão e invalidada quando o conteúdo comercial mudar.

Verificação: salvar com campos ausentes, reload e recuperação; erro por campo preserva input; POST antes da hidratação bloqueado; duplo envio; duas abas com conflito e cópia das mudanças; fonte/link/preço inválido; revisão invalidada por alteração comercial; demonstração nunca entra em consulta pública. GET da prévia por usuário comum/anônimo negado. Capturar editor completo desktop/mobile, erro, conflito e vazio; comparar com referência via compare-screenshots e executar screenshot-critique como último gate visual.

Delegado: decomposição de componentes e máscaras de input sem perda de precisão. Mantêm-se verdes regras do manifesto e leitura pública. Feedback que muda a fatia: necessidade operacional de outros campos. Não implementar autosave, offline ou editor HTML nesta versão.
