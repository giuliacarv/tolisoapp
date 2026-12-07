export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <title>Não foi possível carregar esta página | Tô Liso</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body { font: 15px/1.65 "DM Sans", "Manrope", system-ui, -apple-system, sans-serif; background: #f8f5ef; color: #202331; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 32rem; width: 100%; text-align: center; padding: 3rem 2rem; background: #fffefa; border: 1px solid #e4ddd2; border-radius: 1.5rem; box-shadow: 0 18px 40px -30px rgba(32, 35, 49, 0.32); }
      .pill { display: inline-block; padding: 0.3rem 0.85rem; border-radius: 9999px; background: rgba(238, 86, 34, 0.12); color: #d94612; font-size: 0.7rem; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; margin-bottom: 1rem; }
      h1 { font-family: "Space Grotesk", "DM Sans", sans-serif; font-size: 1.8rem; font-weight: 700; letter-spacing: -0.04em; line-height: 1.08; margin: 0 0 0.75rem; }
      p { color: #5b607a; margin: 0 0 1.75rem; }
      .actions { display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap; }
      a, button { display: inline-flex; align-items: center; justify-content: center; min-height: 3rem; padding: 0 1.25rem; border-radius: 0.8rem; font: 600 0.875rem/1 inherit; cursor: pointer; text-decoration: none; border: 1px solid transparent; }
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
