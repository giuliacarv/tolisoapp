import { expect, test } from "@playwright/test";

import { gotoInteractive, gotoStable } from "./utils/stabilize";

test("header global aparece uma vez nas rotas públicas e de conta", async ({ page }) => {
  for (const path of ["/", "/ofertas", "/cupons", "/favoritos", "/como-funciona", "/entrar"]) {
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
    await header.getByRole("button", { name: "Buscar produto ou loja" }).click();
  }

  const searchForm = header.getByRole("search", { name: "Buscar produto ou loja" });
  await searchForm.getByRole("searchbox").fill("fone bluetooth");
  await searchForm.getByRole("button", { name: "Buscar", exact: true }).click();

  await expect(page).toHaveURL(/\/ofertas(?:\?|$)/);
  await expect.poll(() => new URL(page.url()).searchParams.get("q")).toBe("fone bluetooth");
  await expect(page.locator("#busca-catalogo")).toHaveValue("fone bluetooth");
});

test("menu de categorias usa categorias carregadas no catálogo", async ({ page }, testInfo) => {
  await gotoStable(page, "/");
  const header = page.getByTestId("global-header");

  if (testInfo.project.name === "mobile") {
    await header.getByRole("button", { name: "Abrir menu" }).click();
    await header.getByRole("button", { name: "Categorias" }).click();
  } else {
    const categoryTrigger = header.getByRole("button", { name: "Categorias" });
    await expect(categoryTrigger).toBeEnabled();
    await categoryTrigger.click();
    await expect(categoryTrigger).toHaveAttribute("aria-expanded", "true");
  }

  const categoryLinks = header.getByRole("region", { name: "Categorias" }).getByRole("link");
  await expect(categoryLinks.first()).toBeVisible();
  await categoryLinks.first().click();

  await expect(page).toHaveURL(/\/ofertas\?q=/);
  await expect(page.locator("#busca-catalogo")).not.toHaveValue("");
});

test("contador e gaveta usam os mesmos favoritos da página", async ({ page }) => {
  await gotoStable(page, "/ofertas");
  const productCard = page.getByRole("article").first();
  const favoriteButton = productCard.getByRole("button", {
    name: /^Adicionar .+ aos favoritos$/,
  });
  await expect(favoriteButton).toBeVisible();
  const label = await favoriteButton.getAttribute("aria-label");
  const productName = label?.match(/^Adicionar (.+) aos favoritos$/)?.[1];
  expect(productName).toBeTruthy();

  await favoriteButton.click();
  const savedTrigger = page.getByTestId("global-header").getByRole("button", {
    name: "Favoritos, 1 item",
  });
  await expect(savedTrigger).toBeVisible();
  await savedTrigger.click();

  const drawer = page.getByRole("dialog", { name: "Achados guardados" });
  await expect(drawer.getByRole("heading", { name: productName! })).toBeVisible();
  const detailsLink = drawer.getByRole("link", { name: "Ver detalhes" });
  if (await detailsLink.count()) {
    await expect(detailsLink).toBeVisible();
  } else {
    await expect(drawer.getByText(/Oferta expirada|Indisponível/)).toBeVisible();
  }
  await expect(drawer.getByRole("button", { name: /Cupons/ })).toHaveCount(0);
  await drawer.getByRole("button", { name: `Remover ${productName} dos favoritos` }).click();

  await expect(
    drawer.getByText("Encontrou algo que gostou? Guarde aqui para rever depois."),
  ).toBeVisible();
  await drawer.getByRole("button", { name: "Fechar" }).click();
  await expect(
    page.getByTestId("global-header").getByRole("button", { name: "Favoritos" }),
  ).toBeVisible();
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
    if (width < 768) await expect(mobileNavigation).toBeVisible();
    else await expect(mobileNavigation).toBeHidden();
  }
});

test("header desktop compacta após rolagem", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "A compactação se aplica ao layout desktop.");
  await gotoInteractive(page, "/");
  const header = page.getByTestId("global-header");
  await page.evaluate(() => window.scrollTo(0, 400));
  await expect(header).toHaveAttribute("data-compact", "true");
});

test("menu móvel fecha com Escape e devolve o foco ao botão", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Interação exclusiva do menu móvel.");
  await gotoInteractive(page, "/");

  const trigger = page
    .getByTestId("global-header")
    .locator('button[aria-controls="sol-mobile-menu"]');
  await expect(trigger).toBeEnabled();
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");

  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
});
