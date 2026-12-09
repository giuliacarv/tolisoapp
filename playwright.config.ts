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

// Keep browser tests on an isolated Vite port; PW_TEST_PORT allows concurrent local runs.
const requestedTestPort = process.env.PW_TEST_PORT?.trim() ?? "";
const requestedTestPortNumber = Number(requestedTestPort);
const testPort =
  /^\d+$/.test(requestedTestPort) &&
  requestedTestPortNumber >= 1024 &&
  requestedTestPortNumber <= 65535
    ? requestedTestPort
    : "8083";
const BASE_URL = process.env.PW_BASE_URL ?? "http://127.0.0.1:" + testPort;
const chromiumPath = resolveChromiumPath();
const requestedWebServerTimeoutMs = Number(process.env.PW_TEST_WEBSERVER_TIMEOUT_MS);
const webServerTimeoutMs =
  Number.isInteger(requestedWebServerTimeoutMs) && requestedWebServerTimeoutMs > 0
    ? requestedWebServerTimeoutMs
    : process.env.CI
      ? 120_000
      : 300_000;
const isolatedLlmEnvironment = Object.fromEntries(
  [
    "GEMINI_API_KEY",
    "GEMINI_MODEL",
    "GROQ_API_KEY",
    "GROQ_MODEL",
    "CEREBRAS_API_KEY",
    "CEREBRAS_MODEL",
    "OPENROUTER_API_KEY",
    "OPENROUTER_MODEL",
    "MISTRAL_API_KEY",
    "MISTRAL_MODEL",
    "OLLAMA_BASE_URL",
    "OLLAMA_API_KEY",
    "OLLAMA_MODEL",
    "AI_PROVIDER",
    "AI_MODEL",
    "AI_BASE_URL",
    "AI_API_KEY",
    "OPENAI_API_KEY",
    "OPENAI_MODEL",
    "ADMIN_AI_DAILY_BUDGET_USD",
    "ADMIN_AI_MAX_CALLS_PER_DAY",
    "ADMIN_AI_CALL_RESERVE_USD",
  ].map((name) => [name, ""]),
);
const isolatedAdminStatePath =
  process.env.PW_LIVE_BACKEND === "1" || process.env.PW_BASE_URL
    ? null
    : join(tmpdir(), `pescaoferta-admin-playwright-${process.pid}-${randomUUID()}`, "operations.json");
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
    // Visual tests keep backend and LLM credentials empty and never inherit a developer's
    // configured providers. This prevents real credentials from changing the UI or being used.
    // Opt in to a live backend explicitly when verifying deployed account integration.
    env: {
      ...isolatedLlmEnvironment,
      ADMIN_LOCAL_SANDBOX: "true",
      ADMIN_AI_ENRICHMENT_ENABLED: "false",
      PESCAOFERTA_PLAYWRIGHT_ISOLATED: "true",
      ...(isolatedAdminStatePath ? { PESCAOFERTA_MERCADOLIVRE_AUTO_APPROVED: "" } : {}),
      PESCAOFERTA_DEV_PORT: new URL(BASE_URL).port || "8080",
      ...(isolatedAdminStatePath ? { PESCAOFERTA_ADMIN_STATE_PATH: isolatedAdminStatePath } : {}),
      ...(process.env.PW_LIVE_BACKEND === "1"
        ? {
            // The live-backend opt-in forwards only public Auth/catalog config to the server.
            // Keep server-side credentials out of browser-test processes.
            VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL ?? "",
            VITE_SUPABASE_PUBLISHABLE_KEY: process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "",
            VITE_SUPABASE_ANON_KEY: process.env.VITE_SUPABASE_ANON_KEY ?? "",
            SUPABASE_SECRET_KEY: "",
            SUPABASE_SERVICE_ROLE_KEY: "",
          }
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
    timeout: webServerTimeoutMs,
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
