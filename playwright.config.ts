import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

/**
 * Resolve o executável do Chromium.
 *
 * Em ambientes de CI/sandbox onde o download padrão do Playwright não está
 * disponível, permitimos apontar para um binário já instalado através de
 * `PW_CHROMIUM_PATH`. Caso nenhum caminho seja encontrado, deixamos `undefined`
 * para que o Playwright use sua resolução padrão.
 */
function resolveChromiumPath(): string | undefined {
  const candidates = [process.env.PW_CHROMIUM_PATH, "/chromium-1194/chrome-linux/chrome"].filter(
    (value): value is string => Boolean(value),
  );

  return candidates.find((candidate) => existsSync(candidate));
}

// Keep browser tests on a dedicated Vite cache/port, separate from local dev.
const BASE_URL = process.env.PW_BASE_URL ?? "http://127.0.0.1:8083";
const chromiumPath = resolveChromiumPath();
const isolatedAdminStatePath =
  process.env.PW_LIVE_BACKEND === "1" || process.env.PW_BASE_URL
    ? null
    : join(tmpdir(), `toliso-admin-playwright-${process.pid}-${randomUUID()}`, "operations.json");
const externalTargetIgnores = isolatedAdminStatePath === null ? [/admin-.*\.spec\.ts$/] : [];

export default defineConfig({
  testDir: "./tests/visual",
  snapshotDir: "./tests/visual/__screenshots__",
  fullyParallel: false,
  updateSnapshots: "none",
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  timeout: 90_000,
  expect: {
    timeout: 30_000,
    toHaveScreenshot: {
      timeout: 30_000,
      // Tolerância mínima para variações de antialiasing entre execuções.
      maxDiffPixelRatio: 0.01,
      animations: "disabled",
      caret: "hide",
      scale: "css",
    },
  },
  use: {
    baseURL: BASE_URL,
    ...devices["Desktop Chrome"],
    deviceScaleFactor: 1,
    launchOptions: chromiumPath ? { executablePath: chromiumPath } : undefined,
  },
  webServer: {
    // Visual tests keep public backend credentials empty and never inject a mock catalog.
    // Opt in to a live backend explicitly when verifying deployed account integration.
    env: {
      ADMIN_LOCAL_SANDBOX: "true",
      ADMIN_AI_ENRICHMENT_ENABLED: "false",
      ECONOMIZAI_DEV_PORT: new URL(BASE_URL).port || "8080",
      ...(isolatedAdminStatePath ? { TOLISO_ADMIN_STATE_PATH: isolatedAdminStatePath } : {}),
      ...(process.env.PW_LIVE_BACKEND === "1"
        ? {}
        : {
            VITE_SUPABASE_URL: "",
            VITE_SUPABASE_PUBLISHABLE_KEY: "",
            VITE_SUPABASE_ANON_KEY: "",
          }),
    },
    command: "bun run dev",
    url: BASE_URL,
    // Never attach admin write tests to a developer's already-running server/state.
    reuseExistingServer: isolatedAdminStatePath === null && !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    // Suíte principal de regressão visual (não inclui os extremos).
    {
      name: "desktop",
      testIgnore: [/responsive-extremes\.spec\.ts/, ...externalTargetIgnores],
      use: { viewport: { width: 1280, height: 900 } },
    },
    {
      name: "mobile",
      testIgnore: [/responsive-extremes\.spec\.ts/, ...externalTargetIgnores],
      use: { viewport: { width: 390, height: 844 } },
    },
    // Extremos de largura: só os cenários de overflow/responsividade.
    {
      name: "xs-280",
      testMatch: /responsive-extremes\.spec\.ts/,
      use: { viewport: { width: 280, height: 720 } },
    },
    {
      name: "wide-1920",
      testMatch: /responsive-extremes\.spec\.ts/,
      use: { viewport: { width: 1920, height: 1080 } },
    },
  ],
});
