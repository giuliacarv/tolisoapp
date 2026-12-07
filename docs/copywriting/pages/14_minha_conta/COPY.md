# 14 — Minha conta | Copy oficial proposta

**Rota/superfície:** `/minha-conta`  
**Prioridade/estado:** P1 · existente  
**Objetivo:** Organizar perfil e achados sem prometer carteira inexistente.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

**Contrato de leitura:** texto comercial abaixo é versão-alvo; condições e notas são instruções internas, não texto a renderizar. Textos entre `{}` são variáveis que devem receber dados reais. Não exibir recursos não comprovados. Preserve o comportamento atual quando houver conflito de escopo.

**Eyebrow:** SEU ESPAÇO  
**H1:** Minha conta.  
**Texto:** Seu perfil, seus achados guardados e os produtos que você viu recentemente.  
**Perfil:** Seus dados · Editar perfil · Salvar alterações · Sair (conforme ações existentes).
**Favoritos:** Seus achados guardados. · Ver todos os favoritos.  
**Histórico:** Aquele achado que você viu e quase deixou escapar. · Rever produtos.  
**Importação local:** “Traga para sua conta os achados guardados neste navegador.” · Importar favoritos deste dispositivo / Importar histórico deste dispositivo.  
**Nota:** Somente itens disponíveis e elegíveis no catálogo atual podem ser importados; informe limite do histórico conforme regra existente.

**Toasts:** Perfil atualizado. / {n} favoritos importados. / {n} itens de histórico importados. / Nenhum item elegível para importar. / Histórico apagado da sua conta.  
**Remoção:** Remover dos favoritos; Limpar histórico (confirmação conforme fluxo).  
**Sessão:** Sua sessão terminou. Entre novamente para continuar.  
**Erro:** Não conseguimos concluir essa ação. Tente novamente.

**Carteira e convites:** somente com gates confirmados; não mostrar saldo ou link de indicação falso.  
**Perfil e segurança:** editar perfil, alterar senha, solicitar troca de e-mail, gerir sessões, exportar dados e solicitar exclusão da conta; a exclusão exige confirmação por e-mail e pela frase “EXCLUIR MINHA CONTA”.  
**SEO:** Minha conta | Tô Liso; manter noindex.

## Atualização autorizada em 06/12/2026

A responsável autorizou implementar a exclusão autogerenciada da conta e atualizar a política de privacidade. A tela informa a confirmação adicional por código enviado ao e-mail cadastrado, a remoção dos dados ativos vinculados à conta, o tratamento de retenções legais e as diferenças entre armazenamento local deste dispositivo e de outros navegadores.

## Critérios específicos

- [ ] Importação e remoção respeitam itens válidos; sem saldo inventado, noindex preservado.
