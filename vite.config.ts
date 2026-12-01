import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import netlify from "@netlify/vite-plugin-tanstack-start";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  return {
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
    define: {
      "import.meta.env.VITE_SITE_URL": JSON.stringify(env.VITE_SITE_URL || process.env.URL || ""),
    },
    server: { host: "127.0.0.1", port: 8080, strictPort: true },
  };
});
