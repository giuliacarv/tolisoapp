import { test, expect } from "@playwright/test";
import { gotoStable } from "./utils/stabilize";

for (const flow of [
  {
    path: "/confirmar-email",
    code: "Código de confirmação",
    submit: "Confirmar e-mail",
    success: "E-mail confirmado. Agora você pode entrar na sua conta.",
  },
  {
    path: "/redefinir-senha",
    code: "Código de recuperação",
    submit: "Salvar nova senha",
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
      await page
        .getByLabel("Confirmar nova senha", { exact: true })
        .fill("different-test-password");
      await submit.click();
      await expect(page.getByText("Repita a mesma senha nos dois campos.")).toBeVisible();
      expect(submissions).toBe(0);
      await page.getByLabel("Confirmar nova senha", { exact: true }).fill("test-only-new-password");
    }
    await submit.click();
    await expect(page.locator("form").getByRole("alert")).toBeVisible();
    await expect(page.getByLabel("E-mail", { exact: true })).toHaveValue(
      "otp-test@example.invalid",
    );
    await expect(page.getByLabel(flow.code, { exact: true })).toHaveValue("123456");
    await expect(submit).toBeEnabled();
    expect(submissions).toBe(1);
    expect(new URL(page.url()).search).toBe("");
    await page.screenshot({ path: testInfo.outputPath("otp-form.png"), fullPage: true });
    success = true;
    await submit.click();
    await expect(page.getByText(flow.success, { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ir para o login", exact: true })).toBeVisible();
    expect(submissions).toBe(2);
    if (flow.path === "/redefinir-senha") {
      await expect(page.getByLabel("Nova senha", { exact: true })).toHaveValue("");
      await expect(submit).toBeDisabled();
    }
  });
}
