import { getRequestUrl } from "@tanstack/react-start/server";

/** Sandbox is an explicit development capability, never a production fallback. */
export function assertLocalAdminSandbox() {
  const development = import.meta.env.DEV || process.env.NODE_ENV === "test";
  if (!development || process.env.ADMIN_LOCAL_SANDBOX !== "true") {
    throw new Error(
      "Administração indisponível: configure o backend. Sandbox exige desenvolvimento local e ADMIN_LOCAL_SANDBOX=true.",
    );
  }
  let url: URL;
  try {
    url = getRequestUrl();
  } catch {
    if (process.env.NODE_ENV === "test") return;
    throw new Error("Sandbox administrativo requer uma requisição local.");
  }
  if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
    throw new Error("Sandbox administrativo permitido somente em localhost.");
  }
}
