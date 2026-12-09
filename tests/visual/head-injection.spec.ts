import { expect, test } from "@playwright/test";

// O Netlify injeta um comentário e uma quebra de linha logo após o charset. O
// texto solto no <head> quebra a hidratação se o React precisar procurar ali um
// elemento que ele não trata como "hoistable", como um <script> inline.
test("a home hidrata mesmo com texto injetado no head pela hospedagem", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && /hydrat/i.test(message.text())) errors.push(message.text());
  });
  await page.route(
    (url) => url.pathname === "/",
    async (route) => {
      const response = await route.fetch();
      const html = await response.text();
      await route.fulfill({
        response,
        body: html.replace(/<meta charset="utf-8"\s*\/?>/i, "$&\n<!-- hospedagem -->"),
      });
    },
  );

  await page.goto("/");
  // As categorias só aparecem depois da hidratação; antes disso não há erro a observar.
  await expect(page.locator("#sol-categorias nav a").first()).toBeAttached({ timeout: 30_000 });

  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
  expect(errors).toEqual([]);
});
