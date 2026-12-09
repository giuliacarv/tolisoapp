import { expect, test } from "@playwright/test";
import { gotoStable } from "./utils/stabilize";

test("busca do cabeçalho leva ao catálogo com links para consulta nas lojas", async ({ page }) => {
  await gotoStable(page, "/");
  const form = page.getByTestId("global-header").getByRole("search");
  await form.getByRole("searchbox").fill("busca-sem-correspondencia-pescaoferta");
  await form.getByRole("button", { name: "Buscar", exact: true }).click();

  await expect(page).toHaveURL(/\/ofertas\?q=/);
  await expect(
    page.locator('[aria-label="Pesquisar nas lojas"]').getByRole("link", {
      name: "Pesquisar na Amazon",
    }),
  ).toHaveAttribute("href", /amazon\.com\.br\/s\?k=busca-sem-correspondencia-pescaoferta/);
});

test("catálogo sem correspondências mantém busca nas lojas sem estado de ausência", async ({
  page,
}) => {
  await gotoStable(page, "/ofertas");
  const term = "busca-sem-correspondencia-pescaoferta";
  const catalogSearch = page.getByRole("search").filter({ visible: true }).last();
  await catalogSearch.getByRole("searchbox").fill(term);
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
  await gotoStable(page, "/ofertas");
  const productCard = page
    .getByRole("article")
    .filter({ hasText: "Fone Bluetooth com cancelamento de ruído ANC Pro 5" });
  await expect(productCard).toBeVisible();
  await expect(productCard.getByRole("button", { name: "Oferta expirada" })).toBeDisabled();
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
