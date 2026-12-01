# Correções das jornadas de conta — 01/12/2026

## Objetivo e apresentação

Ação principal: criar conta. Prioridades: dados solicitados, requisitos de preenchimento, resultado do envio. Conteúdo obrigatório: nome (primeiro nome aceito), e-mail, senha, confirmação, aceite explícito dos termos, acesso aos documentos e ao login. Avisos promocionais de créditos e efeitos de vidro foram retirados desta jornada.

Layout: formulário central em coluna única, largura máxima de 30rem, rolagem do documento. Nas páginas de conta o aviso de cookies participa do fluxo abaixo do conteúdo; não deve cobrir campos, aceite ou envio. Solaris com superfícies opacas, campos de 48px e texto de entrada de 16px.

| Estado | Apresentação | Próxima ação | Rede |
|---|---|---|---|
| Antes da hidratação | Aviso de preparação; campos e envio bloqueados | Aguardar/ativar JavaScript | Nenhuma mutação |
| Requisitos ausentes | Erros junto aos campos; resumo no cadastro | Corrigir os campos | Nenhuma mutação |
| Enviando | Dados preservados e controles bloqueados | Aguardar resposta, com limite de 30s | Uma operação POST |
| Falha | Mensagem persistente; dados preservados | Corrigir ou tentar novamente | Sem repetição automática |
| Cadastro recebido sem sessão | Instrução visível para confirmação do e-mail | Conferir e-mail/entrar | Sem login fictício |
| Sessão ausente na redefinição | Recuperação com aviso do motivo | Solicitar novo link | Sem troca de senha |

## Causas encontradas

- Os formulários SSR não tinham método explícito nem bloqueio antes da hidratação. O envio nativo padrão GET podia colocar os campos na URL e recarregar a página.
- O banner fixo de cookies cobria o aceite e o botão no celular, interceptando cliques.
- O resultado do cadastro aparecia apenas em uma notificação temporária, seguido de limpeza do formulário.
- Mistura de tokens dos temas deixava formulário, botões, arredondamento e cores inconsistentes.
- Uma instância antiga de desenvolvimento na porta 8080 consumia memória junto da prévia 8081. Após encerrar somente essa instância verificada, o tempo observado da resposta SSR de cadastro caiu de aproximadamente 16s para 0,3s. Esta medida é local, não um benchmark de produção.

## Proteção e limites

Cadastro, login, recuperação e redefinição usam método POST e campos bloqueados antes da hidratação. O perfil também bloqueia edição antes de ficar pronto. URLs de formulários com parâmetros sensíveis legados são redirecionadas para o caminho limpo, sem cache e sem referência enviada a outras páginas. O servidor recusa submissões nativas de formulário às páginas de autenticação. Isso não apaga entradas anteriores do histórico do navegador.

Não foram criados usuários de teste no Supabase nem enviados e-mails nesta rodada. Os testes de resultado de cadastro interceptam a resposta da fronteira de rede; não comprovam autenticação SMTP, entrega do e-mail ou sessão autenticada real. Esses passos continuam pendentes com uma conta controlada pelo usuário.

## Validação

Validação na cópia local em C:, com alterações preservadas no projeto original em G: e sem publicação externa:

- TypeScript: passou.
- Vitest: 59 testes em 10 arquivos passaram.
- Build cliente/SSR Netlify: passou.
- Playwright: 26/26 cenários de cadastro/navegação/feedback de conta passaram em desktop e celular na prévia compilada. Inclui JavaScript desativado, aceite pelo texto, sequência de blur que perdia clique, validação antes da rede, primeiro nome, POST, URL limpa, falha de rede, confirmação simulada e recuperação sem sessão.
- Matriz visual: 320, 390, 1440 e 1920px em modos claro/escuro, sem overflow, sem cobertura do aviso de cookies, somente rolagem do documento e sem erros JavaScript/rede observados no cadastro. O tema Solaris das contas é claro em ambos os modos do sistema. O contraste insuficiente da borda dos campos foi corrigido depois da primeira medição.
- Lint da aplicação e testes: passou com 11 avisos anteriores de Fast Refresh. O comando na cópia temporária foi `bun run lint --ignore-pattern 'qa-*.mjs'`, pois outra atividade colocou dois scripts descartáveis de QA nessa pasta. O lint sem essa exclusão apontou formatação nesses scripts; eles não foram alterados nem copiados para o projeto.
- Snapshots gerais existentes não foram atualizados nem reexecutados nesta rodada. A verificação de navegador foi focada nas jornadas afetadas.

A prévia em `http://127.0.0.1:8081` passou a usar `bun run preview --host 127.0.0.1 --port 8081` após o build, preservando SSR e funções de servidor. A compilação reduziu a observação de 169 requisições em desenvolvimento para 26 na navegação limpa medida; o checkbox ficou pronto em cerca de 0,8s, contra 5,3s na medição de desenvolvimento. São observações locais, sem garantia para outros dispositivos.

Limites: edição do perfil e redefinição autenticadas, sessão real e entrega de confirmação/recuperação por SMTP continuam pendentes de validação com a conta do usuário. A matriz de contraste/teclado não equivale a uma auditoria completa de acessibilidade do app.
