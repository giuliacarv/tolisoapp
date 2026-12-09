import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { join, resolve } from "node:path";

function capturePath(testInfo: TestInfo, filename: string): string {
  const captureDirectory =
    process.env.PESCAOFERTA_ACCOUNT_VISUAL_CAPTURE_DIR ??
    process.env.TOLISO_ACCOUNT_VISUAL_CAPTURE_DIR;
  return captureDirectory ? join(captureDirectory, filename) : testInfo.outputPath(filename);
}

async function capture(
  page: Page,
  testInfo: TestInfo,
  filename: string,
  fullPage = true,
): Promise<void> {
  const captureDirectory =
    process.env.PESCAOFERTA_ACCOUNT_VISUAL_CAPTURE_DIR ??
    process.env.TOLISO_ACCOUNT_VISUAL_CAPTURE_DIR;
  const path = capturePath(testInfo, filename);
  if (captureDirectory) await mkdir(captureDirectory, { recursive: true });
  await page.screenshot({ path, fullPage });
}

async function captureElement(
  locator: Locator,
  testInfo: TestInfo,
  filename: string,
): Promise<void> {
  const captureDirectory =
    process.env.PESCAOFERTA_ACCOUNT_VISUAL_CAPTURE_DIR ??
    process.env.TOLISO_ACCOUNT_VISUAL_CAPTURE_DIR;
  const path = capturePath(testInfo, filename);
  if (captureDirectory) await mkdir(captureDirectory, { recursive: true });
  await locator.screenshot({ path });
}

async function openFixture(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const fixturePath = resolve(
    process.cwd(),
    "tests/visual/fixtures/account-dashboard.html",
  ).replaceAll("\\", "/");
  const fixtureModulePath = fixturePath.replace(/\.html$/, "-fixture.tsx");
  const fixtureUrl = `/@fs/${encodeURI(fixturePath)}`;
  const moduleResponse = await page.request.get(`/@fs/${encodeURI(fixtureModulePath)}`, {
    timeout: 30_000,
  });
  expect(moduleResponse.ok(), "fixture React module compiles before navigation").toBe(true);
  const documentResponse = await page.request.get(fixtureUrl, { timeout: 30_000 });
  expect(documentResponse.ok(), "fixture HTML is available before navigation").toBe(true);

  const response = await page.goto(fixtureUrl, {
    waitUntil: "commit",
    timeout: 15_000,
  });
  expect(response?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1, name: "Minha conta." })).toBeVisible({
    timeout: 60_000,
  });
  await page.addStyleTag({
    content: "*,*::before,*::after{animation:none!important;transition:none!important}",
  });
  await page.evaluate(() => document.fonts.ready);
}

test("fixture visual da conta renderiza a visão geral e o drawer sem overflow", async ({
  page,
}, testInfo) => {
  const runtimeErrors: string[] = [];
  page.on("pageerror", (error) => runtimeErrors.push(error.message));
  await openFixture(page);

  await expect(page.getByRole("region", { name: "Dados do perfil" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Resumo da sua conta" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sair da conta" })).toBeEnabled();

  const dimensions = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth + 1);
  expect(runtimeErrors).toEqual([]);

  const initialWidth = page.viewportSize()?.width ?? 0;
  await capture(page, testInfo, `account-dashboard-${initialWidth}-overview.png`);
  if (initialWidth === 1280) {
    await captureElement(
      page.getByRole("region", { name: "Dados do perfil" }),
      testInfo,
      "account-dashboard-profile-card.png",
    );
    await captureElement(
      page.getByRole("region", { name: "Resumo da sua conta" }),
      testInfo,
      "account-dashboard-summary-cards.png",
    );
  }

  await page.setViewportSize({ width: 1024, height: 768 });
  const editProfileBox = await page.getByRole("button", { name: "Editar perfil" }).boundingBox();
  const logoutBox = await page.getByRole("button", { name: "Sair da conta" }).boundingBox();
  if (!editProfileBox || !logoutBox) throw new Error("Ações do perfil não foram renderizadas.");
  expect(
    Math.abs(editProfileBox.y - logoutBox.y),
    "ações do perfil precisam permanecer alinhadas em 1024 px",
  ).toBeLessThan(2);
  await capture(page, testInfo, "account-dashboard-1024-overview.png", false);

  await page.setViewportSize({ width: 390, height: 844 });
  await capture(page, testInfo, "account-dashboard-390-overview.png");
  const trigger = page.getByRole("button", { name: "Abrir todas as seções do painel" });
  const headingBox = await page
    .getByRole("heading", { level: 1, name: "Minha conta." })
    .boundingBox();
  const triggerBox = await trigger.boundingBox();
  if (!headingBox || !triggerBox) throw new Error("Cabeçalho ou menu móvel ausente.");
  expect(
    triggerBox.y + triggerBox.height,
    "menu móvel deve ficar acima do título principal",
  ).toBeLessThan(headingBox.y);
  await expect(page.locator('header p[aria-live="polite"]')).toBeVisible();
  await trigger.focus();
  await trigger.press("Enter");
  const drawer = page.getByRole("dialog");
  await expect(drawer).toBeVisible();
  const drawerTitleBox = await drawer
    .getByRole("heading", { name: "Seções da conta" })
    .boundingBox();
  const drawerNavBox = await drawer
    .getByRole("navigation", { name: "Menu completo da conta" })
    .boundingBox();
  if (!drawerTitleBox || !drawerNavBox)
    throw new Error("Cabeçalho ou navegação do drawer ausente.");
  expect(
    drawerNavBox.y - (drawerTitleBox.y + drawerTitleBox.height),
    "navegação do drawer deve começar próxima ao título",
  ).toBeLessThan(48);
  await capture(page, testInfo, "account-dashboard-390-drawer-open.png", false);
  await page.keyboard.press("Escape");

  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.evaluate((button) => button.blur());

  await page.setViewportSize({ width: 280, height: 720 });
  await capture(page, testInfo, "account-dashboard-280-overview.png");
  const narrowHeadingBox = await page
    .getByRole("heading", { level: 1, name: "Minha conta." })
    .boundingBox();
  const narrowTriggerBox = await trigger.boundingBox();
  if (!narrowHeadingBox || !narrowTriggerBox)
    throw new Error("Cabeçalho ou menu móvel não cabe em 280 px.");
  expect(
    narrowTriggerBox.y + narrowTriggerBox.height,
    "menu móvel deve continuar acima do título em telas estreitas",
  ).toBeLessThan(narrowHeadingBox.y);
  await expect(page.locator('header p[aria-live="polite"]')).toBeHidden();

  for (const width of [280, 390, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const { clientWidth, scrollWidth } = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(scrollWidth, `overflow horizontal em ${width}px`).toBeLessThanOrEqual(clientWidth + 1);
  }
});
