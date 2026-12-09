import { test, expect } from "@playwright/test";
import { gotoStable } from "./utils/stabilize";

test("área privada sem sessão encaminha para o login e preserva destino", async ({ page }) => {
  const response = await page.request.get("/minha-conta", { maxRedirects: 0 });
  expect(response.headers()["cache-control"]).toContain("no-store");
  await page.goto("/minha-conta");
  await expect(page).toHaveURL(/\/entrar\?/);
  await expect(page.getByRole("heading", { name: "Bem-vindo de volta" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Minha conta", exact: true })).toHaveCount(0);
});

test("callback inválido apresenta uma orientação recuperável", async ({ page }) => {
  await page.goto("/auth/callback");
  await expect(page).toHaveURL(/\/entrar\?authError=(?:1|true)/);
  await expect(
    page.getByRole("alert").filter({ hasText: "Solicite um novo código" }),
  ).toBeVisible();
});

test("callback de troca de e-mail retorna ao perfil da conta", async ({ page }) => {
  const response = await page.request.get(
    "/auth/callback?type=email_change&next=%2Fminha-conta%23perfil",
    { maxRedirects: 0 },
  );
  expect(response.status()).toBe(303);
  expect(response.headers()["location"]).toBe("/minha-conta#perfil");
  expect(response.headers()["cache-control"]).toContain("no-store");
});

test("callback não permite redirecionamento para outro domínio", async ({ page }) => {
  const response = await page.request.get(
    "/auth/callback?type=email_change&next=https%3A%2F%2Fevil.example%2F",
    { maxRedirects: 0 },
  );
  expect(response.status()).toBe(303);
  expect(response.headers()["location"]).toBe("/minha-conta");
});

test("link antigo de recuperação orienta a pedir outro código", async ({ page }) => {
  await page.goto("/auth/callback?next=%2Fredefinir-senha");
  await expect(page).toHaveURL(/\/recuperar-senha\?/);
  await expect(
    page.getByRole("alert").filter({ hasText: "Este link de recuperação não pode ser usado." }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Solicitar código de recuperação", exact: true }),
  ).toBeEnabled();
});

test("redefinição exige e-mail e código mesmo sem sessão de login", async ({ page }) => {
  await page.goto("/redefinir-senha");
  await expect(page).toHaveURL(/\/redefinir-senha$/);
  await expect(page.getByRole("heading", { name: "Escolha uma nova senha" })).toBeVisible();
  await expect(page.getByLabel("E-mail", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Código de recuperação", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Redefinir senha", exact: true })).toBeEnabled();
});

test("home permite acessar conta sem acionar serviços Lovable", async ({ page }) => {
  const forbidden: string[] = [];
  const runtimeErrors: string[] = [];
  page.on("pageerror", (error) => runtimeErrors.push(error.message));
  page.on("request", (request) => {
    if (/lovable\.(dev|app)|lovable-api|__lovable/i.test(request.url()))
      forbidden.push(request.url());
  });
  await page.goto("/");
  // No celular o acesso é pelo atalho de conta, que leva à tela de entrada.
  const loginLink = page
    .getByRole("link", { name: /^(?:Entrar|Minha conta)$/ })
    .filter({ visible: true })
    .first();
  await expect(loginLink).toBeVisible();
  await loginLink.click();
  await expect(page.getByLabel("E-mail", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Entrar", exact: true })).toBeVisible();
  expect(forbidden).toEqual([]);
  expect(runtimeErrors.filter((message) => /Hydration failed/i.test(message))).toEqual([]);
});

for (const path of [
  "/entrar",
  "/recuperar-senha",
  "/criar-conta",
  "/confirmar-email",
  "/redefinir-senha",
]) {
  test(`formulário ${path} impede envio nativo sem JavaScript`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(path);
    const accountForm = page.locator("main form");
    await expect(accountForm).toHaveAttribute("method", "post");
    await expect(page.getByLabel("E-mail", { exact: true })).toBeDisabled();
    await expect(accountForm.locator('button[type="submit"]')).toBeDisabled();
    await expect(page.locator("noscript")).toContainText("JavaScript", { useInnerText: true });
    await context.close();
  });
}

for (const scenario of [
  {
    path: "/entrar",
    submit: "Entrar",
    requiresBackendConfiguration: true,
  },
  {
    path: "/recuperar-senha",
    submit: "Solicitar código de recuperação",
    requiresBackendConfiguration: false,
  },
]) {
  test(`${scenario.path} ${scenario.requiresBackendConfiguration ? "indica a configuração necessária" : "informa campos obrigatórios sem enviar dados e mantém falha de rede visível"}`, async ({
    page,
  }) => {
    let submissions = 0;
    await page.route("**/_serverFn/**", (route) => {
      if (route.request().method() !== "POST") return route.continue();
      submissions += 1;
      return route.abort("failed");
    });
    await page.goto(scenario.path);
    const submit = page.getByRole("button", { name: scenario.submit, exact: true });
    if (scenario.requiresBackendConfiguration) {
      await expect(
        page.getByText("Configure a URL e a chave pública do Supabase para habilitar o login.", {
          exact: true,
        }),
      ).toBeVisible();
      await expect(submit).toBeDisabled();
      expect(submissions).toBe(0);
      return;
    }
    await expect(submit).toBeEnabled();
    await page.getByLabel("E-mail", { exact: true }).focus();
    await submit.click();
    await expect(page.getByText("Informe seu e-mail.", { exact: true })).toBeVisible();
    expect(submissions).toBe(0);
    await page.getByLabel("E-mail", { exact: true }).fill("account-feedback@example.invalid");
    await submit.click();
    await expect(page.locator("main form").getByRole("alert")).toBeVisible();
    expect(submissions).toBe(1);
    await expect(page.getByLabel("E-mail", { exact: true })).toHaveValue(
      "account-feedback@example.invalid",
    );
    await expect(submit).toBeEnabled();
    expect(new URL(page.url()).search).toBe("");
  });
}

test("aceite de termos aparece somente no cadastro público", async ({ page }) => {
  await gotoStable(page, "/entrar");
  await expect(page.getByRole("checkbox", { name: /aceito os termos/i })).toHaveCount(0);
  await expect(page.getByLabel(/código de confirmação/i)).toHaveCount(0);
  await gotoStable(page, "/criar-conta");
  await expect(page.getByRole("checkbox", { name: /aceito os termos/i })).toBeVisible();
});

test("Minha conta autenticada mantém o cabeçalho da loja", async ({ page }) => {
  await page.route("**/_serverFn/**", async (route) => {
    await route.fulfill({
      json: {
        result: {
          configured: true,
          mfaRequired: false,
          user: {
            id: "fixture-account",
            email: "header@example.invalid",
            name: "Conta teste",
            activation: null,
          },
          favorites: [],
          recent: [],
          fullName: "Conta teste",
        },
      },
    });
  });

  await gotoStable(page, "/");
  const header = page.getByTestId("global-header");
  await header
    .getByRole("link", { name: "Minha conta", exact: true })
    .filter({ visible: true })
    .click();
  await expect(page).toHaveURL(/\/minha-conta$/);
  await expect(
    header.getByRole("button", { name: "Buscar", exact: true }).filter({ visible: true }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Minha conta", exact: true })).toBeAttached();
});
