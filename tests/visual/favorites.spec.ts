import { expect, test } from "@playwright/test";
import { gotoStable } from "./utils/stabilize";

test("visitante favorita um produto simbólico e mantém a escolha ao recarregar", async ({
  page,
}) => {
  const productName = "Fone Bluetooth com cancelamento de ruído ANC Pro 5";
  await gotoStable(page, "/ofertas/fone-bluetooth-anc-pro-5");

  const favoriteButton = page.getByRole("button", {
    name: `Adicionar ${productName} aos favoritos`,
  });
  await expect(page.getByRole("heading", { name: productName })).toBeVisible();
  await expect(favoriteButton).toBeEnabled();
  await expect(favoriteButton).toHaveAttribute("aria-pressed", "false");
  await favoriteButton.click();
  await expect(
    page.getByRole("button", { name: `Remover ${productName} dos favoritos` }),
  ).toHaveAttribute("aria-pressed", "true");

  await page.reload();
  await expect(
    page.getByRole("button", { name: `Remover ${productName} dos favoritos` }),
  ).toHaveAttribute("aria-pressed", "true");

  await gotoStable(page, "/favoritos");
  const savedFavoriteButton = page
    .getByRole("button", { name: `Remover ${productName} dos favoritos` })
    .first();
  await expect(savedFavoriteButton).toBeVisible();
  await savedFavoriteButton.click();
  await expect(page.getByText("Nenhum achado guardado", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Nenhum achado guardado", { exact: true })).toBeVisible();
});

test("visitante limpa a lista de favoritos pela página Favoritos", async ({ page }) => {
  const productName = "Fone Bluetooth com cancelamento de ruído ANC Pro 5";
  await gotoStable(page, "/ofertas/fone-bluetooth-anc-pro-5");
  await page.getByRole("button", { name: `Adicionar ${productName} aos favoritos` }).click();

  await gotoStable(page, "/favoritos");
  await expect(page.getByRole("button", { name: "Limpar favoritos" })).toBeVisible();
  await page.getByRole("button", { name: "Limpar favoritos" }).click();
  await expect(page.getByText("Nenhum achado guardado", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Nenhum achado guardado", { exact: true })).toBeVisible();
});
