import { expect, test } from "@playwright/test";

import { gotoStable } from "./utils/stabilize";

const SOLARIS_ROUTES = [
  "/",
  "/ofertas",
  "/cupons",
  "/creditos",
  "/como-funciona",
  "/ajuda",
  "/contato",
  "/termos",
  "/entrar",
  "/design-system",
] as const;

/**
 * Garante que todas as páginas da aplicação compartilhem a mesma identidade
 * visual Solaris (sem temas legados, erros de runtime ou overflow horizontal).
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

  test("/homepage2 redireciona para a home Solaris (/)", async ({ page }) => {
    await page.goto("/homepage2");
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator(".theme-solaris").first()).toBeVisible();
  });
});
