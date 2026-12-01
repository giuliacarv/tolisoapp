import { expect, test } from "@playwright/test";

import { gotoStable } from "./utils/stabilize";

const SOLARIS_ROUTES = [
  "/",
  "/ofertas",
  "/cupons",
  "/favoritos",
  "/creditos",
  "/como-funciona",
  "/ajuda",
  "/contato",
  "/termos",
  "/privacidade",
  "/cookies",
  "/afiliados",
  "/entrar",
  "/criar-conta",
  "/recuperar-senha",
  "/design-system",
] as const;

/**
 * Garante que todas as páginas da aplicação compartilhem a mesma identidade
 * visual Solaris (sem temas legados, erros de runtime ou overflow horizontal),
 * além de validar interações-chave de busca, ajuda, créditos e contato.
 */
test.describe("consistência do design system Solaris", () => {
  for (const route of SOLARIS_ROUTES) {
    test(`${route} renderiza no tema Solaris sem erros nem overflow`, async ({ page }) => {
      const runtimeErrors: string[] = [];
      page.on("pageerror", (error) => runtimeErrors.push(error.message));

      await gotoStable(page, route);

      await expect(page.locator(".theme-solaris").first()).toBeVisible();
      await expect(page.locator("header").first()).toBeVisible();
      await expect(page.locator("footer").first()).toBeVisible();

      const legacyCount = await page
        .locator(".theme-obsidian, .theme-vivid, .noir-band, .gilded-frame")
        .count();
      expect(legacyCount).toBe(0);

      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
      expect(runtimeErrors).toEqual([]);
    });
  }

  for (const legacyPath of ["/homepage2", "/homepage3"] as const) {
    test(`${legacyPath} redireciona para a home Solaris (/)`, async ({ page }) => {
      await page.goto(legacyPath);
      await expect(page).toHaveURL(/\/$/);
      await expect(page.locator(".theme-solaris").first()).toBeVisible();
    });
  }

  test("/ajuda filtra perguntas por texto e limpa filtros", async ({ page }) => {
    await gotoStable(page, "/ajuda");

    const search = page.getByLabel("Buscar nas perguntas frequentes");
    await search.fill("nao-existe-termo-xyz");
    await expect(page.getByText("Nenhuma resposta encontrada")).toBeVisible();

    await page.getByRole("button", { name: "Limpar filtros" }).first().click();
    await expect(page.getByText("Nenhuma resposta encontrada")).toHaveCount(0);
  });

  test("/creditos atualiza simulação educativa ao trocar de opção", async ({ page }) => {
    await gotoStable(page, "/creditos");

    const simulator = page.locator('section[aria-labelledby="simulador"]');
    await simulator.getByText("Cupom", { exact: true }).click();
    await expect(simulator.locator('[aria-live="polite"]')).toHaveText("3 créditos");
  });

  test("/contato aponta campos obrigatórios sem enviar dados pela URL", async ({ page }) => {
    await gotoStable(page, "/contato");

    await page.getByRole("button", { name: "Testar validação (sem envio)" }).click();
    await expect(page.getByText("Informe seu nome (mínimo de 2 caracteres).")).toBeVisible();
    await expect(page.getByText("Informe seu e-mail.")).toBeVisible();
    expect(new URL(page.url()).search).toBe("");
  });
});
