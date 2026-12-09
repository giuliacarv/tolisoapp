import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { gotoInteractive } from "./utils/stabilize";

const uniqueCouponCode = (prefix: string) =>
  `${prefix}${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;

test.describe("Cadastro editorial de cupons", () => {
  test.beforeEach(async ({ page, baseURL }) => {
    await page.context().addCookies([
      {
        name: "pescaoferta_local_admin_role",
        value: "owner",
        url: baseURL ?? "http://127.0.0.1:8080",
      },
    ]);
  });

  test("expõe nos campos os limites de tamanho aceitos pelo servidor", async ({ page }) => {
    await gotoInteractive(page, "/admin/cupons");
    await page
      .getByRole("button", { name: /Novo cupom|Cadastrar primeiro cupom/ })
      .first()
      .click();

    await expect(page.locator("#coupon-title")).toHaveAttribute("maxlength", "240");
    await expect(page.locator("#coupon-description")).toHaveAttribute("maxlength", "1000");
    await expect(page.locator("#coupon-code")).toHaveAttribute("maxlength", "80");
    await expect(page.locator("#coupon-source-url")).toHaveAttribute("maxlength", "2000");
    await expect(page.locator("#coupon-destination-url")).toHaveAttribute("maxlength", "2000");
    await expect(page.locator("#coupon-terms")).toHaveAttribute("maxlength", "4000");
  });

  test("impede um segundo rascunho com identidade comercial já cadastrada", async ({ page }) => {
    const suffix = Date.now().toString(36);
    const firstTitle = "Cupom original " + suffix;
    const duplicateTitle = "Cupom repetido " + suffix;
    const code = "REUSO10" + randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();
    const normalizedVariant = `${code.slice(0, 4)} ${code.slice(4).toLowerCase()}`;
    const expiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const expiryLocal = new Date(expiry.getTime() - expiry.getTimezoneOffset() * 60_000)
      .toISOString()
      .slice(0, 16);

    await gotoInteractive(page, "/admin/cupons");
    await page
      .getByRole("button", { name: /Novo cupom|Cadastrar primeiro cupom/ })
      .first()
      .click();
    await page.locator("#coupon-store").selectOption("str_amazon");
    await page.locator("#coupon-title").fill(firstTitle);
    await page.locator("#coupon-code").fill(code);
    await page.locator("#coupon-discount-value").fill("10");
    await page.locator("#coupon-expires").fill(expiryLocal);
    await page.getByRole("button", { name: "Salvar rascunho" }).click();
    await expect(page.getByText(`Rascunho "${firstTitle}" salvo com sucesso.`)).toBeVisible();

    await page
      .getByRole("button", { name: /Novo cupom|Cadastrar primeiro cupom/ })
      .first()
      .click();
    await page.locator("#coupon-store").selectOption("str_amazon");
    await page.locator("#coupon-title").fill(duplicateTitle);
    await page.locator("#coupon-code").fill(normalizedVariant);
    await page.locator("#coupon-discount-value").fill("10");
    await page.locator("#coupon-expires").fill(expiryLocal);
    await page.getByRole("button", { name: "Salvar rascunho" }).click();

    await expect(
      page.getByText(
        "Já existe um cupom com a mesma loja, código, validade e condições. Reabra o cadastro existente para editar em vez de criar outro.",
      ),
    ).toBeVisible();
    await expect(page.getByRole("region", { name: "Criar novo cupom editorial" })).toBeVisible();
    await expect(page.locator("#coupon-title")).toHaveValue(duplicateTitle);
    await expect(page.locator("#coupon-code")).toHaveValue(code);
    await expect(page.locator("article").filter({ hasText: firstTitle })).toHaveCount(1);
    await expect(page.locator("article").filter({ hasText: duplicateTitle })).toHaveCount(0);
  });

  test("cria, edita e recupera um rascunho após recarregar", async ({ page }) => {
    const uniqueSuffix = Date.now().toString(36);
    const originalTitle = "Rascunho de cupom Playwright " + uniqueSuffix;
    const updatedTitle = originalTitle + " revisado";
    const code = uniqueCouponCode("TESTE10");

    await gotoInteractive(page, "/admin/cupons");
    await expect(page.getByRole("heading", { name: "Cupons editoriais", level: 1 })).toBeVisible();
    await page
      .getByRole("button", { name: /Novo cupom|Cadastrar primeiro cupom/ })
      .first()
      .click();
    await expect(page.getByRole("region", { name: "Criar novo cupom editorial" })).toBeVisible();

    await page.locator("#coupon-store").selectOption("str_amazon");
    await page.locator("#coupon-title").fill(originalTitle);
    await page.locator("#coupon-code").fill(code.toLowerCase());
    await page.locator("#coupon-discount-value").fill("10");
    await page.getByRole("button", { name: "Salvar rascunho" }).click();

    await expect(
      page.getByText('Rascunho "' + originalTitle + '" salvo com sucesso.'),
    ).toBeVisible();
    const originalCard = page.locator("article").filter({ hasText: originalTitle });
    await expect(originalCard).toBeVisible();
    await expect(originalCard).toContainText("Rascunho");
    await expect(originalCard).toContainText("Nunca conferido");

    await page.reload();
    const persistedCard = page.locator("article").filter({ hasText: originalTitle });
    await expect(persistedCard).toBeVisible();
    await persistedCard.getByRole("button", { name: "Editar" }).click();
    await expect(page.getByRole("region", { name: "Editar cupom editorial" })).toBeVisible();
    await expect(page.locator("#coupon-code")).toHaveValue(code);
    await page.locator("#coupon-title").fill(updatedTitle);
    await page.getByRole("button", { name: "Salvar rascunho" }).click();

    await expect(
      page.getByText('Rascunho "' + updatedTitle + '" salvo com sucesso.'),
    ).toBeVisible();
    await page.reload();
    await expect(page.locator("article").filter({ hasText: updatedTitle })).toBeVisible();
    await expect(page.getByRole("heading", { name: originalTitle, exact: true })).toHaveCount(0);
  });

  test("retry após perder a resposta mantém um único cupom", async ({ page }) => {
    const title = "Retry de cupom " + Date.now().toString(36);
    const code = uniqueCouponCode("RETRY10");
    let responseLost = false;

    await gotoInteractive(page, "/admin/cupons");
    await page
      .getByRole("button", { name: /Novo cupom|Cadastrar primeiro cupom/ })
      .first()
      .click();
    await page.locator("#coupon-store").selectOption("str_amazon");
    await page.locator("#coupon-title").fill(title);
    await page.locator("#coupon-code").fill(code);
    await page.locator("#coupon-discount-value").fill("10");

    await page.route("**/_serverFn/**", async (route) => {
      if (route.request().method() === "POST" && !responseLost) {
        responseLost = true;
        await route.fetch();
        await route.abort("failed");
        return;
      }
      await route.continue();
    });

    await page.getByRole("button", { name: "Salvar rascunho" }).click();
    await expect.poll(() => responseLost).toBe(true);
    await expect(page.getByRole("region", { name: "Criar novo cupom editorial" })).toBeVisible();
    await expect(page.locator("#coupon-title")).toHaveValue(title);

    await page.getByRole("button", { name: "Salvar rascunho" }).click();
    await expect(page.getByText('Rascunho "' + title + '" salvo com sucesso.')).toBeVisible();
    await expect(page.locator("article").filter({ hasText: title })).toHaveCount(1);
  });

  test("preserva os campos e aponta o percentual inválido", async ({ page }) => {
    const uniqueSuffix = Date.now().toString(36);
    const title = "Rascunho com revisão de campo " + uniqueSuffix;
    const code = uniqueCouponCode("CAMPO10");
    await gotoInteractive(page, "/admin/cupons");
    await page
      .getByRole("button", { name: /Novo cupom|Cadastrar primeiro cupom/ })
      .first()
      .click();
    await page.locator("#coupon-store").selectOption("str_amazon");
    await page.locator("#coupon-title").fill(title);
    await page.locator("#coupon-code").fill(code);
    await page.locator("#coupon-discount-value").fill("101");
    await page.getByRole("button", { name: "Salvar rascunho" }).click();

    await expect(page.locator("#coupon-discount-value")).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#coupon-title")).toHaveValue(title);
    await expect(page.locator("#coupon-code")).toHaveValue(code);
    await expect(page.getByText("O desconto percentual não pode ultrapassar 100%.")).toBeVisible();

    await page.locator("#coupon-discount-value").fill("10");
    await page.getByRole("button", { name: "Salvar rascunho" }).click();
    await expect(page.getByText('Rascunho "' + title + '" salvo com sucesso.')).toBeVisible();
  });
});
