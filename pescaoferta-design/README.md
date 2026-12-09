# PescaOferta — referência do redesign aprovado

Status: pacote de handoff recebido em 08/12/2026; a implementação do novo design na interface não faz parte deste checkpoint.

## Fonte canônica

Arquivo: `pescaoferta-design.zip`, pasta Google Drive **Economizai & ToLiso - Projeto**. Acesso pelo Drive autorizado da responsável; não tornar público o arquivo para facilitar downloads.

- SHA-256: `b7ee65f9493715b3a165899344850466235bb1b6e3b73d487cf27e01a620c818`
- Tamanho: 6.558.897 bytes; 130 arquivos: 81 SVG, 22 PNG, 22 HTML, 3 Markdown, 1 JSON, 1 CSS.
- Integridade ZIP conferida. Esta pasta no Git contém o índice e um extrato dos tokens CSS, **não** o conteúdo integral do ZIP.
- O pacote substitui `toliso-design` como referência para futuros trabalhos de design. Solaris permanece a interface implementada até a migração aprovada.

## Estrutura do pacote original

| Caminho | Conteúdo |
| --- | --- |
| `design-system/pescaoferta.css` | Tokens e componentes do canvas, incluindo .hd-*, .of2, .cp2, .qst, .mega, .bnav e .slogo. |
| `design-system/tokens.json` | Cores, tipografia, espaços, raios e sombras das três paletas. |
| `design-system/BRANDBOOK.md` | Regras de marca, voz, personagens, cores, layout, créditos e rodapé. |
| `assets/svg/feira/` | Logo, versões negativas, símbolo, rosto, selos, cupom, sticker, etiquetas e glifos. |
| `assets/svg/pix/`, `assets/svg/encarte/` | Alternativas de paleta. |
| `assets/svg/personagens/` | 18 personagens em 36 SVGs; versões normal e negativa. O pacote os descreve como placeholders. |
| `telas/` | 22 HTML + 22 PNG em desktop 1440 px e mobile 390 px. |
| `PROMPT_CLAUDE_CODE.md` | Handoff para a implementação; seguir as regras atuais do repositório em caso de conflito. |

## Regras aprovadas no handoff

- Marca textual **PescaOferta**; wordmark **pescaoferta.**; slogan “Desconto de verdade. Sem história de pescador.”
- Paleta escolhida: Feira Festa (`.t-feira`); fonte Bricolage Grotesque, títulos 800 com font-stretch 80%.
- Texto nunca sobre `--coin`. Selos de desconto em `--pop` com `--ink`. Um botão limão de conversão por tela; ink para executar; texto com ícone para navegar.
- Clareza antes da metáfora: botão “Copiar cupom”, confirmação “Cupom fisgado!”.
- Céu, chiclete e uva são confetes pontuais; um personagem por bloco. Não inventar urgência.
- Logos oficiais das lojas não acompanham o ZIP; preservar `data-logo-slot`.
- Não inferir que créditos, compra de créditos, resgate, verificação ou histórico de preços estão operacionalmente disponíveis apenas por aparecerem em um mockup. Respeitar as regras existentes de negócio.

## Inventário de telas (HTML + PNG)

- inicio-desktop, inicio-mobile, ofertas-desktop, cupons-mobile, categorias-mobile
- carrinho-mobile, minha-rede-vazia-mobile, conta-desktop, conta-mobile
- cadastro-popup-mobile, resgate-mobile, creditos-insuficientes-mobile, entrar-mobile
- como-funciona-desktop, mega-menu-desktop
- marca, paletas, sistema-cores, sistema-tipografia, sistema-espaco, sistema-componentes, sistema-voz-icones

## Compatibilidade e pendências

1. O JSON original ainda contém `"name": "Tô Liso"` e referências antigas na descrição de tokens. O CSS também tem comentários legados. Não interpretar esses textos como decisão de branding.
2. A sombra `--shadow-lift` de Feira diverge entre CSS (#E2DBCB) e JSON (#C6D6BC). O extrato versionado preserva o CSS original; reconciliar antes da implementação.
3. O prompt propõe a branch `rebrand-pescaoferta`, incompatível com [RULES_GITHUB.md](../RULES_GITHUB.md). Trabalhar exclusivamente em `aprovar`; não criar branch adicional.
4. Antes de aplicar, mapear as telas às rotas, componentes e serviços existentes, ler a governança editorial e obter aprovação para alterações funcionais. Não alterar banco, autenticação, infraestrutura ou regras de negócio por inferência visual.
5. Comparar screenshots de 390 px e 1440 px; validar foco, contraste, alvos de toque, acessibilidade, tipos, lint, testes e build.
6. A arte final dos personagens e logos de lojas continua pendente no handoff. Não inventar arquivos, estados ou dados comerciais.

## Extrato versionado

[Tokens de tema CSS](design-system/theme-reference.css) — primeiras quatro declarações de tema e variáveis de layout do CSS original. Não importar diretamente na aplicação sem revisão de integração.

Para obter o pacote completo, baixar o ZIP original no Drive autorizado, conferir o SHA-256 acima e extrair a pasta `pescaoferta-design/` localmente. Não substituir as rotas/componentes atuais por HTML estático.
