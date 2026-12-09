import { join } from "node:path";
import { serve } from "srvx/node";
import { serveStatic } from "srvx/static";

async function start() {
  const { default: app } = await import("./dist/server/server.js");
  const server = serve({
    middleware: [serveStatic({ dir: join(__dirname, "dist/client") })],
    fetch: (request) => app.fetch(request),
  });
  await server.ready();
}

start().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
