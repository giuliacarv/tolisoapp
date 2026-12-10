import { createServer, loadEnv } from "vite";

const isolateLlmEnvForVisualTests =
  (process.env.PESCAOFERTA_PLAYWRIGHT_ISOLATED ?? process.env.TOLISO_PLAYWRIGHT_ISOLATED) ===
  "true";
const llmEnvironmentName =
  /^(?:GEMINI|GROQ|CEREBRAS|OPENROUTER|MISTRAL|OLLAMA|AI_|OPENAI|ADMIN_AI)/;

function clearLlmEnvironmentForVisualTests() {
  if (!isolateLlmEnvForVisualTests) return;
  for (const name of Object.keys(process.env)) {
    if (llmEnvironmentName.test(name)) process.env[name] = "";
  }
  process.env.ADMIN_AI_ENRICHMENT_ENABLED = "false";
}

const serverEnv = loadEnv("development", process.cwd(), "");
for (const [name, value] of Object.entries(serverEnv)) {
  if (
    !name.startsWith("VITE_") &&
    !(isolateLlmEnvForVisualTests && llmEnvironmentName.test(name))
  ) {
    process.env[name] ??= value;
  }
}
clearLlmEnvironmentForVisualTests();

const server = await createServer();
// Vite resolves its config and env files during createServer(), so clear again afterward.
clearLlmEnvironmentForVisualTests();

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
