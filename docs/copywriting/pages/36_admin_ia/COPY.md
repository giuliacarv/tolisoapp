# 36 — Integrações LLM | Inventário editorial pendente

**Rota/superfície:** `/admin/ia` · área interna da Central de Operações.  
**Estado editorial:** inventário do texto implementado, ainda não aprovado como copy canônica. Não tratar este registro como aprovação para reescrever ou mudar semântica.  
**Contrato:** preservar o texto atual até aprovação explícita. A lista de provedores, custos, disponibilidade e limites deve refletir o serviço e os dados do servidor; confirmar preços e regras nas fontes oficiais.

## Textos visíveis registrados

- **Título:** Integrações LLM
- **Subtítulo:** Conexões de modelos para apoiar a preparação editorial de rascunhos.
- **Estado:** Estado no servidor; Nenhum provedor configurado; Nenhum provedor ativo; Configurada, mas desativada; Limite diário atingido; Funcionando no app; Com falha na conexão; Ativa · aguardando teste.
- **Resumo:** Provedor selecionado; Modelo; Configurações detectadas; `{configurados}` de `{total}`; Uso hoje; `{chamadas hoje}/{limite}` chamadas; Est. US$ `{consumo}` / US$ `{orçamento}`.
- **Ação de teste:** Testar provedor ativo; Ative um provedor para testar; Testando conexão…; Testar provedor; Testando…
- **Gestão do provedor:** Inserir API key; Alterar API key; Substituir API key; Configurar conexão; Alterar conexão; Salvar no servidor; Salvando…; Cancelar; Remover; Confirmar remoção; Mostrar API key; Ocultar API key; URL do servidor local; URL base HTTPS do endpoint; API key (opcional); Modelo (opcional); Definir como provedor ativo.
- **Tarifas e reserva:** Cobrança do modelo; Faixa gratuita; Pago por uso; Entrada · US$ por 1 milhão de tokens; Saída · US$ por 1 milhão de tokens; estado de tarifa pendente; aviso para conferir tarifa e franquia na documentação oficial; reserva local baseada no teto de tokens configurado para a requisição.
- **Retenção:** Chave já salva com criptografia no servidor. Deixe em branco para manter a chave atual.
- **Feedback da configuração:** Chave salva com criptografia no servidor; Configuração do provedor atualizada no servidor; Configuração do provedor removida do painel; erros de validação de chave, modelo e endpoint; falhas de salvar/remover preservam o formulário.
- **Configuração global:** Provedor ativo no app; Automático (local → faixa gratuita → pago); Ativar IA no app; Pausar IA no app; feedback de ativação e pausa.
- **Aviso do teste:** O teste envia uma requisição curta e pode consumir cota ou gerar cobrança.
- **Feedback:** conexão confirmada, erro HTTP do provedor, configuração ausente/desativada, orçamento insuficiente ou falha de rede. Mensagens dinâmicas não devem incluir chaves, URLs de endpoint, parâmetros secretos ou corpos brutos de erro.
- **Resumo operacional:** LLM inativa no app; Variáveis detectadas sem provedor ativo; Provedor encontrado, mas desligado; Pausada pelo limite diário local; LLM respondendo normalmente; LLM não está respondendo; Pronta para uso, mas ainda não verificada.
- **Estados dos provedores:** Em uso; Selecionado, mas desativado; Endpoint detectado; Credencial detectada; Sem configuração detectada; Funcionando; Falha no último teste; Falha no último enriquecimento; Ainda não verificado. Fontes: enriquecimento no app; teste manual. Faixas: Local; Tarifa pendente; Pago; Faixa gratuita disponível.
- **Provedores:** Google Gemini; Groq; OpenRouter; Cerebras; Mistral; Ollama / LM Studio; Endpoint compatível com OpenAI; OpenAI.
- **Modelos padrão exibidos no campo:** Gemini `gemini-3.5-flash-lite`; Cerebras `qwen-3.8-27b`; OpenAI `gpt-6.2-sol`. Podem ser substituídos por modelo próprio no painel ou no ambiente do servidor.
- **Grupos:** Opções locais e com faixa gratuita; Endpoints compatíveis; Modelos pagos ou com tarifa pendente. Disponibilidade, limites, cobrança e política de dados devem ser conferidos na documentação do serviço.
- **Descrições técnicas dos provedores:** Gemini — Provedor Google Gemini para geração estruturada. Tarifas, cotas e limites dependem do modelo e do plano; confirme na documentação oficial. Groq — API de inferência Groq. Tarifas, cotas e limites dependem do modelo e do plano; confirme na documentação oficial. OpenRouter — Roteador de modelos. Custo e limites dependem do modelo selecionado e das regras atuais do endpoint. Cerebras — API Cerebras para modelos abertos. Tarifas, cotas e limites dependem do modelo e do plano; confirme na documentação oficial. Mistral — API Mistral para geração estruturada. Tarifas, cotas e limites dependem do modelo e do plano; confirme na documentação oficial. Ollama — Executa modelos pelo endpoint local configurado, sem chamada à API de nuvem; custo operacional e privacidade dependem do ambiente da máquina. Endpoint compatível — Endpoint compatível com OpenAI. Tarifas, limites e política de dados dependem do modelo e do serviço configurados. OpenAI — API OpenAI. Confira preço e limites do modelo na fonte oficial; a ativação do enriquecimento é configurada separadamente.
- **Conexão:** Como conectar; Escolha um provedor e confira preço, limites e política de dados. Configure as variáveis mostradas no cartão no ambiente do servidor. Nunca use prefixo `VITE_` para uma chave. Defina `AI_PROVIDER` e habilite conscientemente com `ADMIN_AI_ENRICHMENT_ENABLED=true`. Reinicie ou publique o servidor e volte para conferir o status.
- **Uso de IA:** O serviço atual usa LLMs para sugerir título, descrição, categoria e destaques em rascunhos. Uma pessoa ainda precisa revisar cada sugestão; preço, estoque e validade não são alterados pela IA.
- **Catálogo:** Provedores reconhecidos pelo serviço. A lista mostra somente adaptadores já existentes no pescaoferta.com. Novos serviços do catálogo comunitário precisam de um adaptador antes de funcionarem aqui. Opções locais e com faixa gratuita; endpoints compatíveis; modelos pagos ou com tarifa pendente.
- **Revisão:** Revise antes de habilitar. A presença de uma variável não confirma que a chave funciona, que há cota disponível ou que o plano continua gratuito. Endpoints personalizados podem cobrar por uso. Limites e custos exibidos por telemetria são estimativas locais, não a fatura do provedor.
- **Referência:** curadoria comunitária serve para descobrir opções; confirmar detalhes na fonte oficial. O repositório citado não é fonte oficial de preço, limites, privacidade ou disponibilidade.
- **Segurança:** chaves e valores de ambiente permanecem no servidor; o painel não armazena credenciais. A presença de variável não confirma funcionamento, cota ou gratuidade. Custos de telemetria são estimativas locais, não fatura.
- **Links:** Documentação do provedor; Abrir repositório de referência.
- **Rodapé:** Use a curadoria comunitária para descobrir opções; confirme cada detalhe na fonte oficial.

## Critérios específicos

- [ ] Responsável editorial aprova este inventário e os estados antes de promover o texto a copy canônica.
- [x] A página não anuncia integração, tarifa, limite ou gratuidade além dos adaptadores e configurações observados.
- [x] Erros de provedores não expõem valores secretos nem URLs de endpoints customizados.
- [x] Mensagens antigas persistidas de falha são sanitizadas antes de aparecer no painel.
- [x] Configuração detectada sem provedor ativo não é apresentada como ausência total de configuração.
- [x] A origem da última falha (teste ou enriquecimento) é identificada corretamente.
- [x] Rota carregou em desktop e mobile sem overflow horizontal; teste confirmou link externo com `noopener noreferrer` e botão de conexão desabilitado quando a IA está desativada.
- [x] Foco por teclado e contraste de texto AA medidos nos temas claro e escuro; nomes, estados, rótulos e associação de erro conferidos na árvore acessível do navegador em desktop e mobile.
- [ ] Compatibilidade com leitor de tela real ainda não verificada.
