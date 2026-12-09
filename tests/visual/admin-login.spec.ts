import { expect, test } from "@playwright/test";
import { gotoStable } from "./utils/stabilize";

test.describe("Login administrativo (/admin/login)", () => {
  test("envia cabeçalhos privados e remove credenciais da URL em /admin/login", async ({
    page,
    baseURL,
  }) => {
    await page.context().addCookies([
      {
        name: "pescaoferta_local_admin_role",
        value: "anonymous",
        url: baseURL ?? "http://127.0.0.1:8080",
      },
    ]);
    const response = await page.request.get("/admin/login", { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(response.headers()["referrer-policy"]).toBe("no-referrer");

    const stripped = await page.request.get("/admin/login?email=a@b.com&token=123456", {
      maxRedirects: 0,
    });
    expect(stripped.status()).toBe(303);
    expect(stripped.headers().location).toBe("/admin/login");
  });

  test("renderiza formulário sem senha, sem overflow horizontal e sem expor o e-mail autorizado", async ({
    page,
    baseURL,
  }) => {
    await page.context().addCookies([
      {
        name: "pescaoferta_local_admin_role",
        value: "anonymous",
        url: baseURL ?? "http://127.0.0.1:8080",
      },
    ]);
    await gotoStable(page, "/admin/login");
    await expect(page.getByRole("heading", { name: "Entrar no painel", level: 1 })).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await expect(page.getByLabel("E-mail", { exact: true })).toBeVisible();

    const bodyText = await page.locator("body").innerText();
    expect(bodyText.toLowerCase()).not.toContain("giuliajcarva");
    const placeholder = await page
      .getByLabel("E-mail", { exact: true })
      .getAttribute("placeholder");
    expect(placeholder?.toLowerCase() ?? "").not.toContain("giuliajcarva");

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test("impede envio nativo sem JavaScript em /admin/login", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    await context.addCookies([
      {
        name: "pescaoferta_local_admin_role",
        value: "anonymous",
        url: baseURL ?? "http://127.0.0.1:8080",
      },
    ]);
    const page = await context.newPage();
    await page.goto("/admin/login");
    await expect(page.locator("form")).toHaveAttribute("method", "post");
    await expect(page.getByLabel("E-mail", { exact: true })).toBeDisabled();
    await expect(page.locator('form button[type="submit"]')).toBeDisabled();
    await expect(page.locator("noscript")).toContainText("JavaScript", { useInnerText: true });
    await context.close();
  });

  test("sair do /admin redireciona para /admin/login e bloqueia retorno sem sessão", async ({
    page,
  }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login$/);
    await expect(page.getByRole("heading", { name: "Entrar no painel", level: 1 })).toBeVisible();
    await page.getByRole("button", { name: /Entrar como Gestora/i }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(
      page.getByRole("heading", { name: "Central de operações", level: 1 }),
    ).toBeVisible();

    const openNav = page.getByRole("button", {
      name: "Abrir navegação administrativa",
      exact: true,
    });
    if (await openNav.isVisible()) await openNav.click();
    await page.getByRole("button", { name: /^Sair(?: do painel)?$/ }).click();
    await expect(page).toHaveURL(/\/admin\/login$/);
    await expect(page.getByRole("heading", { name: "Entrar no painel", level: 1 })).toBeVisible();

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login$/);

    // Restaura sessão do sandbox local para os demais testes visuais
    await page.getByRole("button", { name: /Entrar como Gestora/i }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(
      page.getByRole("heading", { name: "Central de operações", level: 1 }),
    ).toBeVisible();
  });

  test("valida campos, rejeita e-mail não autorizado no servidor e conclui fluxo de código até /admin", async ({
    page,
    baseURL,
  }) => {
    await page.context().addCookies([
      {
        name: "pescaoferta_local_admin_role",
        value: "anonymous",
        url: baseURL ?? "http://127.0.0.1:8080",
      },
    ]);
    await gotoStable(page, "/admin/login");

    // 1. E-mail vazio valida antes da rede
    let serverCalls = 0;
    await page.route("**/_serverFn/**", async (route) => {
      if (route.request().method() === "POST") serverCalls += 1;
      return route.continue();
    });

    await page.getByRole("button", { name: "Enviar código de acesso", exact: true }).click();
    await expect(page.getByLabel("E-mail", { exact: true })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(serverCalls).toBe(0);

    // 2. E-mail não autorizado bate no serverFn real e recebe recusa preservando o campo
    await page.getByLabel("E-mail", { exact: true }).fill("intruso@exemplo.com");
    await page.getByRole("button", { name: "Enviar código de acesso", exact: true }).click();
    await expect(
      page.locator("form").getByRole("alert").filter({ hasText: "não está autorizado" }),
    ).toBeVisible();
    await expect(page.getByLabel("E-mail", { exact: true })).toHaveValue("intruso@exemplo.com");
    expect(serverCalls).toBe(1);

    // 3. Fluxo completo de envio e verificação de código simulando resposta do servidor
    await page.unroute("**/_serverFn/**");
    let stepMock: "request" | "verify-fail" | "verify-ok" = "request";
    await page.route("**/_serverFn/**", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      if (stepMock === "request") {
        return route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({
            result: {
              ok: true,
              message: "Código de acesso enviado para o seu e-mail.",
            },
          }),
        });
      }
      if (stepMock === "verify-fail") {
        return route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({
            result: {
              ok: false,
              code: "invalid_code",
              message: "Código inválido ou expirado.",
            },
          }),
        });
      }
      return route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          result: {
            ok: true,
            redirectTo: "/admin",
          },
        }),
      });
    });

    await page.getByLabel("E-mail", { exact: true }).fill("autorizado@exemplo.com");
    await page.getByRole("button", { name: "Enviar código de acesso", exact: true }).click();
    await expect(page.getByLabel("Código de acesso", { exact: true })).toBeVisible();

    // Validação client-side de código inválido
    await page.getByLabel("Código de acesso", { exact: true }).fill("12");
    await page.getByRole("button", { name: "Entrar no painel", exact: true }).click();
    await expect(page.getByLabel("Código de acesso", { exact: true })).toHaveAttribute(
      "aria-invalid",
      "true",
    );

    // Erro de verificação preserva valores
    stepMock = "verify-fail";
    await page.getByLabel("Código de acesso", { exact: true }).fill("123456");
    await page.getByRole("button", { name: "Entrar no painel", exact: true }).click();
    await expect(
      page.locator("form").getByRole("alert").filter({ hasText: "Código inválido ou expirado." }),
    ).toBeVisible();
    await expect(page.getByLabel("Código de acesso", { exact: true })).toHaveValue("123456");

    // Sucesso redireciona para /admin (simula cookie de sessão criado pelo servidor no verifyOtp)
    stepMock = "verify-ok";
    await page.context().addCookies([
      {
        name: "pescaoferta_local_admin_role",
        value: "owner",
        url: baseURL ?? "http://127.0.0.1:8080",
      },
    ]);
    await page.getByRole("button", { name: "Entrar no painel", exact: true }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(
      page.getByRole("heading", { name: "Central de operações", level: 1 }),
    ).toBeVisible();
  });
});
