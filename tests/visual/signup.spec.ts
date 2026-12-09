import { test, expect } from "@playwright/test";

test("cadastro aponta os requisitos ausentes e aceita o clique no texto dos termos", async ({
  page,
}) => {
  await page.goto("/criar-conta");
  const submit = page.getByRole("button", { name: "Criar minha conta", exact: true });
  await expect(submit).toBeEnabled();
  const termsText = page.getByText(
    "Li e aceito os termos de uso e a política de privacidade do pescapromo.com.",
    { exact: true },
  );
  await termsText.click();
  await termsText.click();
  await submit.click();
  await expect(page.getByLabel("Seu nome", { exact: true })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(page.getByLabel("E-mail", { exact: true })).toHaveAttribute("aria-invalid", "true");
  await expect(
    page.getByText("É necessário aceitar os termos para continuar.", { exact: true }),
  ).toBeVisible();
  await page
    .getByText("Li e aceito os termos de uso e a política de privacidade do pescapromo.com.", {
      exact: true,
    })
    .click();
  await expect(page.getByRole("checkbox")).toBeChecked();
  expect(new URL(page.url()).search).toBe("");
});

for (const outcome of ["confirmation", "network-error"] as const) {
  test(`cadastro com primeiro nome usa POST e mostra ${outcome} sem dados na URL`, async ({
    page,
  }) => {
    await page.goto("/criar-conta");
    const submit = page.getByRole("button", { name: "Criar minha conta", exact: true });
    await expect(submit).toBeEnabled();
    await page.getByLabel("Seu nome", { exact: true }).fill("Ana");
    await page.getByLabel("E-mail", { exact: true }).fill("signup-test@example.invalid");
    await page.getByLabel("Senha", { exact: true }).fill("only-a-test-password");
    await page.getByLabel("Confirmar senha", { exact: true }).fill("only-a-test-password");
    await page.getByRole("checkbox").check();
    // The external account service is intercepted: never create test users in production.
    await page.route("**/_serverFn/**", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      if (outcome === "network-error") return route.abort("failed");
      return route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ result: { signedIn: false } }),
      });
    });
    const sent = page.waitForRequest(
      (request) => request.method() === "POST" && request.url().includes("/_serverFn/"),
    );
    await submit.click();
    const request = await sent;
    expect(new URL(request.url()).search).toBe("");
    expect(new URL(page.url()).search).toBe("");
    if (outcome === "confirmation") {
      await expect(page.getByRole("heading", { name: "Confira seu e-mail" })).toBeVisible();
      await expect(page.getByLabel("Código de confirmação", { exact: true })).toBeVisible();
      await expect(page.locator("main form")).toHaveCount(1);
    } else {
      await expect(page.locator("main form").getByRole("alert")).toBeVisible();
      await expect(page.getByLabel("Seu nome", { exact: true })).toHaveValue("Ana");
      await expect(submit).toBeEnabled();
    }
  });
}

test("URL de um envio legado é limpa antes de renderizar o cadastro", async ({ request }) => {
  const response = await request.get(
    "/criar-conta?email=legacy%40example.invalid&password=fake-test-only",
    { maxRedirects: 0 },
  );
  expect(response.status()).toBe(303);
  expect(response.headers()["location"]).toBe("/criar-conta");
  expect(response.headers()["cache-control"]).toContain("no-store");
  expect(response.headers()["referrer-policy"]).toBe("no-referrer");
});
