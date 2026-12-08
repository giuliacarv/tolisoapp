import { expect, test } from "@playwright/test";
import { gotoStable } from "./utils/stabilize";

test("busca na home exibe links para consulta nas lojas", async ({ page }) => {
  await gotoStable(page, "/");
  await page.getByRole("textbox", { name: "Buscar ofertas" }).fill("fone bluetooth");
  await page.locator("#sol-busca").getByRole("button", { name: "Buscar", exact: true }).click();

  const offers = page.locator("#sol-ofertas");
  await expect(offers).toBeFocused();
  const amazon = offers.getByRole("link", { name: "Buscar na Amazon" });
  await expect(amazon).toHaveAttribute("href", /amazon\.com\.br\/s\?k=fone%20bluetooth/);
  await expect(amazon).toHaveAttribute("target", "_blank");
  await expect(offers.getByRole("link", { name: "Buscar no Mercado Livre" })).toBeVisible();
});

test("busca sem correspondência oculta cards e texto de ausência", async ({ page }) => {
  await gotoStable(page, "/");
  await page
    .getByRole("textbox", { name: "Buscar ofertas" })
    .fill("busca-sem-correspondencia-toliso");
  await page.locator("#sol-busca").getByRole("button", { name: "Buscar", exact: true }).click();

  const offers = page.locator("#sol-ofertas");
  await expect(offers).toBeFocused();
  await expect(offers.getByText(/Não encontramos ofertas para essa busca/)).toHaveCount(0);
  await expect(offers.getByText(/achados disponíveis/)).toHaveCount(0);
  await expect(offers.getByRole("button", { name: "Limpar filtros" })).toBeVisible();
  await expect(offers.getByRole("link", { name: "Buscar na Amazon" })).toBeVisible();
});

test("catálogo sem correspondências mantém busca nas lojas sem estado de ausência", async ({
  page,
}) => {
  await gotoStable(page, "/ofertas");
  const term = "busca-sem-correspondencia-toliso";
  const catalogSearch = page.getByRole("search", { name: "Buscar no catálogo de ofertas" });
  await catalogSearch.getByRole("searchbox", { name: /Busque por produto/ }).fill(term);
  await catalogSearch.getByRole("button", { name: "Buscar", exact: true }).click();

  await expect(page.getByText("Pesquisar nas lojas", { exact: true })).toBeVisible();
  await expect(
    page.locator('[aria-label="Pesquisar nas lojas"]').getByRole("link", {
      name: "Pesquisar na Amazon",
    }),
  ).toBeVisible();
  await expect(
    page.getByText(/Conferir produtos reais|Ainda não encontramos esse achado/),
  ).toHaveCount(0);
  await expect(page.getByText(/Nenhuma oferta encontrada|ofertas encontradas/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Limpar filtros/ }).first()).toBeVisible();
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

test("cartão compacto permite usar detalhes e favoritos pelo teclado", async ({ page }) => {
  await gotoStable(page, "/ofertas");
  const productCard = page.getByRole("article").first();
  const detailsButton = productCard.getByRole("button", { name: /Ver detalhes de/ });
  const favoriteButton = productCard.getByRole("button", {
    name: /Adicionar .* aos favoritos|Remover .* dos favoritos/,
  });

  await expect(productCard).toBeVisible();
  for (let index = 0; index < 100; index += 1) {
    await page.keyboard.press("Tab");
    if (await detailsButton.evaluate((element) => element === document.activeElement)) break;
  }
  await expect(detailsButton).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(detailsButton).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(favoriteButton).toBeFocused();
  await page.keyboard.press("Space");
  await expect(favoriteButton).toHaveAttribute("aria-pressed", "true");
});

test("listagem sem cupons mantém as páginas das lojas sem aviso de ausência", async ({ page }) => {
  await gotoStable(page, "/cupons");

  await expect(
    page.getByRole("heading", { name: "Antes de pagar, procura um cupom." }),
  ).toBeVisible();
  await expect(page.getByText("Ainda não temos cupons publicados nesta seleção.")).toHaveCount(0);
  await expect(page.getByText("Não encontramos cupons para essa busca.")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Ver promoções na Amazon" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver ofertas no Mercado Livre" })).toBeVisible();
});
