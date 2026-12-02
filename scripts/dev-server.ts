import { createServer } from "vite";

const server = await createServer();

try {
  await server.listen();
  server.printUrls();
  server.bindCLIShortcuts({ print: true });
} catch (error) {
  await server.close();
  throw error;
}

const close = () => void server.close();
process.once("SIGINT", close);
process.once("SIGTERM", close);
