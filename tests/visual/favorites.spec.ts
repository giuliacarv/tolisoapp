import { expect, test } from "@playwright/test";
import { gotoStable } from "./utils/stabilize";

test("visitante favorita um produto no card sem abrir o detalhe", async ({ page }) => {
  await gotoStable(page, "/ofertas");

  const favoriteButton = page
    .getByRole("button", {
      name: /^Adicionar .+ aos favoritos$/,
    })
    .first();
  await expect(favoriteButton).toBeVisible();

  const label = await favoriteButton.getAttribute("aria-label");
  const productName = label?.match(/^Adicionar (.+) aos favoritos$/)?.[1];
  expect(productName).toBeTruthy();

  await favoriteButton.click();
  const savedButton = page
    .getByRole("button", { name: `Remover ${productName} dos favoritos` })
    .first();
  await expect(savedButton).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/\/ofertas$/);

  await gotoStable(page, "/favoritos");
  await expect(
    page.getByRole("button", { name: `Remover ${productName} dos favoritos` }).first(),
  ).toBeVisible();
});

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
