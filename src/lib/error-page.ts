export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <title>Não foi possível carregar esta página | EconomizAI</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body { font: 15px/1.6 "Poppins", system-ui, -apple-system, sans-serif; background: #f4f3f8; color: #1b1f3b; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 28rem; width: 100%; text-align: center; padding: 2.5rem 2rem; background: #fff; border-radius: 2rem; box-shadow: 0 12px 32px -16px rgba(27, 31, 59, 0.2); }
      .pill { display: inline-block; padding: 0.3rem 0.85rem; border-radius: 9999px; background: rgba(238, 86, 34, 0.12); color: #d94612; font-size: 0.7rem; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; margin-bottom: 1rem; }
      h1 { font-size: 1.5rem; font-weight: 800; letter-spacing: -0.03em; line-height: 1.15; margin: 0 0 0.75rem; }
      p { color: #5b607a; margin: 0 0 1.75rem; }
      .actions { display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap; }
      a, button { display: inline-flex; align-items: center; justify-content: center; min-height: 2.875rem; padding: 0 1.5rem; border-radius: 9999px; font: 600 0.875rem/1 inherit; cursor: pointer; text-decoration: none; border: 1px solid transparent; }
      .primary { background: #ee5622; color: #fff; }
      .secondary { background: #fff; color: #1b1f3b; border-color: #e5e4ee; }
    </style>
  </head>
  <body>
    <main class="card">
      <span class="pill">Erro inesperado</span>
      <h1>Não foi possível carregar esta página</h1>
      <p>Algo deu errado do nosso lado. Tente atualizar ou voltar para o início.</p>
      <div class="actions">
        <button type="button" class="primary" onclick="location.reload()">Tentar novamente</button>
        <a class="secondary" href="/">Voltar ao início</a>
      </div>
    </main>
  </body>
</html>`;
}
