import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import netlify from "@netlify/vite-plugin-tanstack-start";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const projectRoot = process.cwd();
  const isGoogleDriveRoot = process.platform === "win32" && /^g:\\meu drive\\/i.test(projectRoot);
  const isIsolatedVisualTestServer =
    command === "serve" &&
    (process.env.PESCAOFERTA_PLAYWRIGHT_ISOLATED ?? process.env.TOLISO_PLAYWRIGHT_ISOLATED) ===
      "true";
  const forcePolling =
    (process.env.PESCAOFERTA_FS_POLLING ?? process.env.ECONOMIZAI_FS_POLLING) === "1";
  const customPort = Number(process.env.PESCAOFERTA_DEV_PORT ?? process.env.ECONOMIZAI_DEV_PORT);
  const devPort =
    Number.isInteger(customPort) && customPort > 0 && customPort <= 65_535 ? customPort : 8080;
  const watchOptions =
    isGoogleDriveRoot || forcePolling
      ? {
          usePolling: true,
          interval: 1_000,
          ignored: [
            "**/node_modules/**",
            "**/.git/**",
            "**/.agents/**",
            "**/.netlify/**",
            "**/db/**",
            "**/dist/**",
            "**/docs/**",
            "**/tests/**",
          ],
        }
      : undefined;

  return {
    ...(devPort !== 8080 ? { cacheDir: `node_modules/.vite-${devPort}` } : {}),
    plugins: [
      tailwindcss(),
      tanstackStart({ server: { entry: "server" } }),
      // Playwright exercises TanStack's request handling directly. Netlify's dev middleware
      // rereads local config for every request and exhausts file handles in long Bun test runs.
      // Keep the adapter for normal development and production builds.
      ...(isIsolatedVisualTestServer
        ? []
        : [netlify({ dev: { database: { enabled: false }, edgeFunctions: { enabled: false } } })]),
      react(),
    ],
    resolve: {
      alias: {
        ...(isIsolatedVisualTestServer
          ? {
              "@/services/shopee-api-transport.server": fileURLToPath(
                new URL("./tests/visual/utils/shopee-api-fixture.mjs", import.meta.url),
              ),
            }
          : {}),
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
      dedupe: ["react", "react-dom"],
    },
    environments: {
      client: {
        optimizeDeps: {
          include: [
            "@tanstack/router-core",
            "@tanstack/router-core/isServer",
            "@tanstack/router-core/ssr/client",
            "seroval",
          ],
        },
      },
    },
    define: {
      "import.meta.env.VITE_SITE_URL": JSON.stringify(env.VITE_SITE_URL || process.env.URL || ""),
      "import.meta.env.VITE_CATALOG_LOCAL_PREVIEW_ENABLED": JSON.stringify(
        command === "serve" && !isIsolatedVisualTestServer,
      ),
    },
    server: {
      host: "127.0.0.1",
      port: devPort,
      strictPort: true,
      watch: {
        ...watchOptions,
        // Local sandbox writes and Graphify's ignored cache are not app sources.
        // Watching them reloads an active admin form after every local save or graph update.
        ignored: [
          "**/node_modules/**",
          "**/.git/**",
          "**/.local-admin-data/**",
          "**/graphify-out/**",
          ...(watchOptions?.ignored ?? []),
        ],
      },
    },
  };
});
