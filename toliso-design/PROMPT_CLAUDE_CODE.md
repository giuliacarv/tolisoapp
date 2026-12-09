# Prompt para o Claude Code

Cole o texto abaixo no Claude Code, com o terminal aberto na raiz do repositório `tolisoapp` e a pasta `toliso-design/` copiada para dentro dele.

---

Quero aplicar no app o redesign aprovado do Tô Liso. A fonte da verdade visual está em `toliso-design/`:

- `toliso-design/telas/*.png` são as referências exatas (desktop 1440 px, mobile 390 px) e `telas/*.html` mostram a estrutura e as classes de cada tela.
- `toliso-design/design-system/toliso.css` e `tokens.json` têm todos os tokens e componentes; use a paleta `.t-feira`.
- `toliso-design/design-system/BRANDBOOK.md` tem as regras (cores, mascote, voz, créditos, rodapé).
- `toliso-design/assets/svg/feira/` tem logo, mascote e ilustrações.

Como trabalhar:

1. Antes de mudar qualquer coisa, leia a estrutura do projeto (framework, roteamento, onde ficam estilos e componentes, como os dados de ofertas e cupons chegam) e me mostre um plano curto: qual tela do pacote corresponde a qual rota/componente do app, o que é só visual e o que exige lógica nova (créditos, conquistas, carrinho com soma em R$ e em créditos, resgate de cupom). Espere eu aprovar.
2. Crie uma branch `redesign-v4`.
3. Primeiro a base: copie os SVGs para a pasta de assets do projeto, carregue a fonte Bricolage Grotesque e transforme `toliso.css`/`tokens.json` em tokens do projeto (CSS variables ou o tema do framework que o app usa). Não invente cores nem tamanhos fora dos tokens.
4. Depois os componentes compartilhados, nesta ordem: header desktop (`.hd-*`, navegação em cima + faixa de busca), header e navegação inferior mobile (`.bnav`), rodapé, card de oferta (`.of2`), cupom (`.cp2`), selo de créditos (`.cr-pill`, `.coin`), conquistas (`.qst`), mega menu (`.mega`), pop-ups e formulários.
5. Depois as telas, uma por vez, mobile primeiro: início, ofertas, cupons, categorias, carrinho, conta, cadastro, resgate, créditos insuficientes, entrar, como funciona.
6. Mantenha toda a lógica e os dados que já existem; troque só a camada visual, exceto onde o plano aprovado disser o contrário. Copy em português do Brasil igual às telas.
7. Depois de cada tela: rode o projeto, abra a rota em 390 px e em 1440 px, tire screenshot e compare com o PNG correspondente em `toliso-design/telas/`. Corrija diferenças de espaçamento, tamanho de fonte, cor e alinhamento antes de seguir.
8. Acessibilidade: contraste AA, foco visível, `aria-label` em botões só de ícone, alvos de toque de 44 px.
9. Faça commits pequenos por componente/tela e, no fim, abra um pull request com um resumo do que mudou e o que ficou pendente.

Pendências que não estão no pacote e não devem ser inventadas: logos oficiais das lojas (deixe o selo `.slogo` com `data-logo-slot`), checkout de compra de créditos (deixe “Comprar créditos — em breve”) e regras reais de crédito no backend (use os valores do brandbook como configuração).
