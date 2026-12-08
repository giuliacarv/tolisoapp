import { test, expect } from "@playwright/test";
import { gotoStable } from "./utils/stabilize";

for (const flow of [
  {
    path: "/confirmar-email",
    code: "Código de confirmação",
    submit: "Confirmar e-mail",
    success: "E-mail confirmado. Continue para acessar sua conta.",
  },
  {
    path: "/redefinir-senha",
    code: "Código de recuperação",
    submit: "Redefinir senha",
    success: "Senha atualizada. Entre com sua nova senha.",
  },
]) {
  test(`${flow.path} valida antes da rede, preserva falha e confirma resultado`, async ({
    page,
  }, testInfo) => {
    let submissions = 0;
    let success = false;
    await page.route("**/_serverFn/**", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      submissions += 1;
      expect(new URL(route.request().url()).search).toBe("");
      if (!success) return route.abort("failed");
      return route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ result: { ok: true } }),
      });
    });
    await gotoStable(page, flow.path);
    const submit = page.getByRole("button", { name: flow.submit, exact: true });
    await expect(submit).toBeEnabled();
    await submit.click();
    await expect(page.getByLabel("E-mail", { exact: true })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(page.getByLabel(flow.code, { exact: true })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(submissions).toBe(0);
    await page.getByLabel("E-mail", { exact: true }).fill("otp-test@example.invalid");
    await page.getByLabel(flow.code, { exact: true }).fill("123456");
    if (flow.path === "/redefinir-senha") {
      await page.getByLabel("Nova senha", { exact: true }).fill("test-only-new-password");
      await page.getByLabel("Repita a nova senha", { exact: true }).fill("different-test-password");
      await submit.click();
      await expect(page.getByText("Repita a mesma senha nos dois campos.")).toBeVisible();
      expect(submissions).toBe(0);
      await page.getByLabel("Repita a nova senha", { exact: true }).fill("test-only-new-password");
      const mfaCode = page.getByLabel(
        "Código do autenticador (se sua conta usar verificação em duas etapas)",
        { exact: true },
      );
      await expect(mfaCode).toBeVisible();
      await mfaCode.fill("123");
      await submit.click();
      await expect(mfaCode).toHaveAttribute("aria-invalid", "true");
      expect(submissions).toBe(0);
      await mfaCode.fill("654321");
    }
    await submit.click();
    await expect(page.locator("main form").getByRole("alert")).toBeVisible();
    await expect(page.getByLabel("E-mail", { exact: true })).toHaveValue(
      "otp-test@example.invalid",
    );
    await expect(page.getByLabel(flow.code, { exact: true })).toHaveValue("123456");
    if (flow.path === "/redefinir-senha") {
      await expect(
        page.getByLabel("Código do autenticador (se sua conta usar verificação em duas etapas)"),
      ).toHaveValue("654321");
    }
    await expect(submit).toBeEnabled();
    expect(submissions).toBe(1);
    expect(new URL(page.url()).search).toBe("");
    await page.screenshot({ path: testInfo.outputPath("otp-form.png"), fullPage: true });
    success = true;
    await submit.click();
    await expect(page.getByText(flow.success, { exact: true })).toBeVisible();
    await expect(
      page.getByRole("status").getByRole("link", { name: "Entrar", exact: true }),
    ).toBeVisible();
    expect(submissions).toBe(2);
    if (flow.path === "/redefinir-senha") {
      await expect(page.getByLabel("Nova senha", { exact: true })).toHaveValue("");
      await expect(submit).toBeDisabled();
    }
  });
}

test("recuperação solicita novo código quando falta o segundo fator", async ({ page }) => {
  let submissions = 0;
  await page.route("**/_serverFn/**", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    submissions += 1;
    return route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ result: { ok: false, reason: "mfa_required" } }),
    });
  });

  await gotoStable(page, "/redefinir-senha");
  await page.getByLabel("E-mail", { exact: true }).fill("otp-test@example.invalid");
  await page.getByLabel("Código de recuperação", { exact: true }).fill("123456");
  await page
    .getByLabel("Código do autenticador (se sua conta usar verificação em duas etapas)", {
      exact: true,
    })
    .fill("654321");
  await page.getByLabel("Nova senha", { exact: true }).fill("test-only-new-password");
  await page.getByLabel("Repita a nova senha", { exact: true }).fill("test-only-new-password");
  await page.getByRole("button", { name: "Redefinir senha", exact: true }).click();

  await expect(page.getByLabel("Código de recuperação", { exact: true })).toHaveValue("");
  await expect(
    page.getByText("Solicite um novo código de recuperação para concluir."),
  ).toBeVisible();
  await expect(page.getByText("Informe o código do autenticador da sua conta.")).toBeVisible();
  await expect(page.getByLabel("Nova senha", { exact: true })).toHaveValue(
    "test-only-new-password",
  );
  expect(submissions).toBe(1);
});
