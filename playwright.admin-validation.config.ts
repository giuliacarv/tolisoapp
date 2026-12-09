import { defineConfig } from "@playwright/test";
import { loadAdminValidationEnvironment } from "./scripts/admin-validation-environment";

const config = loadAdminValidationEnvironment();
const port = 8117;
export default defineConfig({
  testDir: "./tests/admin-validation",
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 240_000,
  expect: { timeout: 30_000 },
  outputDir: "test-results/admin-validation",
  reporter: "list",
  use: { baseURL: `http://127.0.0.1:${port}`, trace: "off", video: "off", screenshot: "off" },
  webServer: {
    command: "bun run dev",
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    timeout: 180_000,
    env: {
      VITE_SUPABASE_URL: config.url,
      VITE_SUPABASE_PUBLISHABLE_KEY: config.publicKey,
      VITE_SUPABASE_ANON_KEY: "",
      SUPABASE_SECRET_KEY: config.secret,
      SUPABASE_SERVICE_ROLE_KEY: "",
      ADMIN_LOCAL_SANDBOX: "false",
      PESCAOFERTA_PLAYWRIGHT_ISOLATED: "true",
      PESCAOFERTA_DEV_PORT: String(port),
      VITE_SITE_URL: `http://127.0.0.1:${port}`,
    },
  },
});
