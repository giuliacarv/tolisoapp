import { expect, test } from "@playwright/test";
import { gotoStable } from "./utils/stabilize";

test("busca na home exibe links para consulta nas lojas", async ({ page }) => {
  await gotoStable(page, "/");
  await page.getByRole("textbox", { name: "Buscar ofertas" }).fill("fone bluetooth");
  await page.getByRole("button", { name: "Buscar", exact: true }).click();

  const offers = page.locator("#sol-ofertas");
  await expect(offers).toBeFocused();
  const amazon = offers.getByRole("link", { name: "Buscar na Amazon" });
  await expect(amazon).toHaveAttribute("href", /amazon\.com\.br\/s\?k=fone%20bluetooth/);
  await expect(amazon).toHaveAttribute("target", "_blank");
  await expect(offers.getByRole("link", { name: "Buscar no Mercado Livre" })).toBeVisible();
});

test("catálogo simbólico aparece sem reativar produtos vencidos", async ({ page }) => {
  await gotoStable(page, "/");
  const productCard = page
    .getByRole("article")
    .filter({ hasText: "Fone Bluetooth com cancelamento de ruído ANC Pro 5" });
  await expect(productCard).toBeVisible();
  await expect(productCard.getByRole("button", { name: "Oferta expirada" })).toBeDisabled();
  await expect(page.locator("#sol-categorias button[aria-pressed]")).toHaveCount(6);
  await expect(page.getByRole("button", { name: /Simular resgate/i })).toHaveCount(0);
});
