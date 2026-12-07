import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import netlify from "@netlify/vite-plugin-tanstack-start";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const projectRoot = process.cwd();
  const isGoogleDriveRoot = process.platform === "win32" && /^g:\\meu drive\\/i.test(projectRoot);
  const forcePolling = process.env.ECONOMIZAI_FS_POLLING === "1";
  const customPort = Number(process.env.ECONOMIZAI_DEV_PORT);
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
      // Supabase supplies the database; this app does not use Deno Edge Functions.
      netlify({ dev: { database: { enabled: false }, edgeFunctions: { enabled: false } } }),
      react(),
    ],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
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
    },
    server: {
      host: "127.0.0.1",
      port: devPort,
      strictPort: true,
      ...(watchOptions ? { watch: watchOptions } : {}),
    },
  };
});
