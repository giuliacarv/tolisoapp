import { expect, test } from "@playwright/test";

import { gotoInteractive, gotoStable } from "./utils/stabilize";

test("header global aparece uma vez nas rotas públicas e de conta", async ({ page }) => {
  for (const path of [
    "/",
    "/ofertas",
    "/cupons",
    "/favoritos",
    "/como-funciona",
    "/sobre-nos",
    "/entrar",
  ]) {
    await gotoInteractive(page, path);
    await expect(page.getByTestId("global-header")).toHaveCount(1);
  }

  await gotoInteractive(page, "/admin/login");
  await expect(page.getByTestId("global-header")).toHaveCount(0);
});

test("busca global abre o catálogo com o termo aplicado", async ({ page }, testInfo) => {
  await gotoStable(page, "/");
  const header = page.getByTestId("global-header");

  if (testInfo.project.name === "mobile") {
    await expect(header.getByRole("searchbox")).toBeVisible();
  }

  const searchForm = header.getByRole("search", { name: "Buscar produto ou loja" });
  await searchForm.getByRole("searchbox").fill("fone bluetooth");
  await searchForm.getByRole("button", { name: "Buscar", exact: true }).click();

  await expect(page).toHaveURL(/\/ofertas(?:\?|$)/);
  await expect.poll(() => new URL(page.url()).searchParams.get("q")).toBe("fone bluetooth");
  await expect(page.locator("#busca-catalogo")).toHaveValue("fone bluetooth");
});

test("categorias levam ao catálogo carregado", async ({ page }, testInfo) => {
  await gotoStable(page, "/");

  if (testInfo.project.name === "mobile") {
    await page
      .getByRole("navigation", { name: "Navegação móvel" })
      .getByRole("link", { name: "Categorias" })
      .click();
    await expect(page).toHaveURL(/\/categorias$/);
    return;
  }

  const header = page.getByTestId("global-header");
  const trigger = header.getByRole("button", { name: "Categorias", exact: true });
  await expect(trigger).toBeEnabled();
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");

  const links = header.getByRole("region", { name: "Todas as categorias" }).getByRole("link");
  await expect(links.first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();

  await trigger.click();
  await links.first().click();
  await expect(page).toHaveURL(/\/(?:ofertas|categorias)/);
});

test("contador do carrinho usa os mesmos favoritos da página", async ({ page }, testInfo) => {
  await gotoStable(page, "/ofertas");
  const favoriteButton = page
    .getByRole("article")
    .first()
    .getByRole("button", { name: /^Adicionar .+ aos favoritos$/ });
  await expect(favoriteButton).toBeVisible();
  const label = await favoriteButton.getAttribute("aria-label");
  const productName = label?.match(/^Adicionar (.+) aos favoritos$/)?.[1];
  expect(productName).toBeTruthy();

  await favoriteButton.click();
  const area =
    testInfo.project.name === "mobile"
      ? page.getByRole("navigation", { name: "Navegação móvel" })
      : page.getByTestId("global-header");
  await area.getByRole("link", { name: "Carrinho, 1 item" }).click();

  await expect(page).toHaveURL(/\/favoritos$/);
  await expect(page.getByText(productName!).first()).toBeVisible();
  await page.getByRole("button", { name: `Remover ${productName} dos favoritos` }).click();

  await expect(page.getByText("Nenhum achado guardado")).toBeVisible();
  await expect(area.getByRole("link", { name: "Carrinho", exact: true })).toBeVisible();
});

test("navegação fixa não causa overflow entre breakpoints", async ({ page }) => {
  await gotoStable(page, "/");
  const header = page.getByTestId("global-header");

  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(header).toBeVisible();

    const dimensions = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth + 1);

    const mobileNavigation = page.getByRole("navigation", { name: "Navegação móvel" });
    if (width < 1024) await expect(mobileNavigation).toBeVisible();
    else await expect(mobileNavigation).toBeHidden();
  }
});
