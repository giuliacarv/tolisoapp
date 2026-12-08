import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

export const ADMIN_VALIDATION_PROJECT = "qphnnxlrhkjpdvetwtlr";
export const ADMIN_VALIDATION_URL = `https://${ADMIN_VALIDATION_PROJECT}.supabase.co`;

/** Only the existing isolated project is allowed; never inherit production credentials. */
export function resolveAdminValidationEnvironment(values: Record<string, string | undefined>) {
  if (values.VITE_SUPABASE_URL?.replace(/\/$/, "") !== ADMIN_VALIDATION_URL) {
    throw new Error(
      "Homologação recusada: use exclusivamente o projeto Supabase isolado configurado para validação.",
    );
  }
  const publicKey = values.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  const secret = values.SUPABASE_SECRET_KEY?.trim();
  if (!publicKey || !secret) {
    throw new Error(
      "Homologação indisponível: complete VITE_SUPABASE_PUBLISHABLE_KEY e SUPABASE_SECRET_KEY em .env.admin-validation.local. Não envie a chave no chat.",
    );
  }
  if (secret.startsWith("eyJ")) {
    let claims: { role?: string; ref?: string };
    try {
      claims = JSON.parse(Buffer.from(secret.split(".")[1] ?? "", "base64url").toString());
    } catch {
      throw new Error("Chave privada de homologação inválida.");
    }
    if (claims.role !== "service_role" || claims.ref !== ADMIN_VALIDATION_PROJECT) {
      throw new Error(
        "Chave recusada: a chave privada deve pertencer ao projeto isolado de homologação.",
      );
    }
  } else if (!secret.startsWith("sb_secret_")) {
    throw new Error("Chave privada de homologação inválida.");
  }
  return { url: ADMIN_VALIDATION_URL, publicKey, secret };
}

export function loadAdminValidationEnvironment() {
  let values: Record<string, string | undefined>;
  try {
    values = parseEnv(readFileSync(".env.admin-validation.local", "utf8"));
  } catch {
    throw new Error(
      "Crie .env.admin-validation.local a partir de .env.admin-validation.example para testar o Supabase isolado. Nenhuma chamada remota foi feita.",
    );
  }
  return resolveAdminValidationEnvironment(values);
}
