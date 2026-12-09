/**
 * COFRE DE SEGREDOS DE IA NO SERVIDOR (SERVER-ONLY)
 * ---------------------------------------------------------------------------
 * Criptografa em repouso (AES-256-GCM) chaves de API e endpoints customizados
 * informados pelo perfil Gestor (owner) no painel `/admin/ia`.
 *
 * - Chaves nunca retornam ao navegador.
 * - Em modo Supabase/produção, deriva a chave de criptografia via HKDF-SHA256
 *   a partir de `ADMIN_SECRETS_ENCRYPTION_KEY` (ou `SUPABASE_SECRET_KEY`).
 * - Em modo sandbox local sem chave de ambiente, usa chave local isolada ao
 *   lado do arquivo de estado (`.ai-secrets.key`, modo 0600).
 */

import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { isIP } from "node:net";
import { dirname } from "node:path";

import type { AiProviderId } from "./ai-enrichment.server";
import { isPrivateOrReservedIp } from "./url-security.server";

export type AiProviderPricingMode = "free" | "paid";

export interface PersistedAiProviderConfig {
  readonly encryptedApiKey?: string | null;
  readonly encryptedBaseUrl?: string | null;
  readonly model?: string | null;
  readonly pricingMode?: AiProviderPricingMode | null;
  readonly inputPricePerMillionUsd?: number | null;
  readonly outputPricePerMillionUsd?: number | null;
  readonly updatedAt: string;
}

export interface PersistedAiConfig {
  readonly activeProvider?: AiProviderId | "auto" | null;
  readonly enabled?: boolean | null;
  readonly providers?: Partial<Record<AiProviderId, PersistedAiProviderConfig>>;
  readonly updatedAt?: string;
}

export interface AiProviderRuntimeOverride {
  readonly apiKey?: string | null;
  readonly baseUrl?: string | null;
  readonly model?: string | null;
  readonly pricingMode?: AiProviderPricingMode | null;
  readonly inputPricePerMillionUsd?: number | null;
  readonly outputPricePerMillionUsd?: number | null;
  readonly updatedAt?: string | null;
}

export interface AiRuntimeConfigOverrides {
  readonly activeProvider?: AiProviderId | "auto" | null;
  readonly enabled?: boolean | null;
  readonly providers?: Partial<Record<AiProviderId, AiProviderRuntimeOverride>>;
}

const ENCRYPTED_PREFIX = "enc:v1:";
const HKDF_SALT = Buffer.from("pescaoferta-admin-ai-secrets-v1", "utf8");
const HKDF_INFO = Buffer.from("aes-256-gcm", "utf8");
const MAX_AI_PRICE_PER_MILLION_USD = 1_000_000;

function parseAiPrice(value: unknown): number | null {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= MAX_AI_PRICE_PER_MILLION_USD
    ? value
    : null;
}

export function validateAiProviderPricingInput(input: {
  readonly providerId: AiProviderId;
  readonly model: string;
  readonly pricingMode: string;
  readonly inputPricePerMillionUsd: string;
  readonly outputPricePerMillionUsd: string;
}):
  | {
      readonly ok: true;
      readonly pricingMode: AiProviderPricingMode | null;
      readonly inputPricePerMillionUsd: number | null;
      readonly outputPricePerMillionUsd: number | null;
    }
  | { readonly ok: false; readonly message: string } {
  if (input.providerId === "ollama") {
    return {
      ok: true,
      pricingMode: null,
      inputPricePerMillionUsd: null,
      outputPricePerMillionUsd: null,
    };
  }

  if (input.pricingMode !== "free" && input.pricingMode !== "paid") {
    return { ok: false, message: "Informe se o modelo usa faixa gratuita ou cobrança por uso." };
  }

  if (input.pricingMode === "free") {
    const model = input.model.trim().toLowerCase();
    if (
      input.providerId === "openrouter" &&
      model !== "openrouter/free" &&
      !model.endsWith(":free")
    ) {
      return {
        ok: false,
        message:
          "Para classificar OpenRouter como gratuito, use openrouter/free ou um modelo :free.",
      };
    }
    return {
      ok: true,
      pricingMode: "free",
      inputPricePerMillionUsd: 0,
      outputPricePerMillionUsd: 0,
    };
  }

  const parseInput = (raw: string) => {
    const trimmed = raw.trim();
    if (!/^(?:\d+\.?\d*|\.\d+)$/.test(trimmed)) return null;
    const value = Number(trimmed);
    return Number.isFinite(value) && value >= 0 && value <= MAX_AI_PRICE_PER_MILLION_USD
      ? value
      : null;
  };
  const inputPrice = parseInput(input.inputPricePerMillionUsd);
  const outputPrice = parseInput(input.outputPricePerMillionUsd);
  if (inputPrice === null || outputPrice === null || (inputPrice === 0 && outputPrice === 0)) {
    return {
      ok: false,
      message:
        "Informe tarifas válidas de entrada e saída por milhão de tokens, consultadas na fonte oficial do provedor.",
    };
  }

  return {
    ok: true,
    pricingMode: "paid",
    inputPricePerMillionUsd: inputPrice,
    outputPricePerMillionUsd: outputPrice,
  };
}

function readEnvTrimmed(key: string): string | undefined {
  if (typeof process === "undefined" || !process.env) return undefined;
  const val = process.env[key];
  if (typeof val !== "string") return undefined;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function deriveAesKey(rawSecret: string): Buffer {
  return Buffer.from(hkdfSync("sha256", Buffer.from(rawSecret, "utf8"), HKDF_SALT, HKDF_INFO, 32));
}

async function resolveMasterKey(
  localKeyFilePath: string | null,
  createIfMissing: boolean,
): Promise<Buffer | null> {
  const envSecret =
    readEnvTrimmed("ADMIN_SECRETS_ENCRYPTION_KEY") ??
    readEnvTrimmed("SUPABASE_SECRET_KEY") ??
    readEnvTrimmed("SUPABASE_SERVICE_ROLE_KEY");

  if (envSecret) {
    return deriveAesKey(envSecret);
  }

  if (!localKeyFilePath) {
    return null;
  }

  try {
    const existing = (await readFile(localKeyFilePath, "utf8")).trim();
    if (existing.length >= 32) {
      return deriveAesKey(existing);
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      return null;
    }
  }

  if (!createIfMissing) {
    return null;
  }

  const generated = randomBytes(32).toString("hex");
  await mkdir(dirname(localKeyFilePath), { recursive: true });
  await writeFile(localKeyFilePath, generated, { encoding: "utf8", mode: 0o600 });
  return deriveAesKey(generated);
}

export async function encryptAiSecret(
  plaintext: string,
  localKeyFilePath: string | null,
): Promise<string> {
  const key = await resolveMasterKey(localKeyFilePath, true);
  if (!key) {
    throw new Error(
      "Chave de criptografia do servidor ausente. Configure ADMIN_SECRETS_ENCRYPTION_KEY no servidor.",
    );
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${ENCRYPTED_PREFIX}${iv.toString("base64url")}:${tag.toString("base64url")}:${encrypted.toString("base64url")}`;
}

export async function decryptAiSecret(
  encoded: string | null | undefined,
  localKeyFilePath: string | null,
): Promise<string | null> {
  if (!encoded || !encoded.startsWith(ENCRYPTED_PREFIX)) return null;
  const key = await resolveMasterKey(localKeyFilePath, false);
  if (!key) return null;

  const rest = encoded.slice(ENCRYPTED_PREFIX.length);
  const parts = rest.split(":");
  if (parts.length !== 3) return null;

  try {
    const iv = Buffer.from(parts[0], "base64url");
    const tag = Buffer.from(parts[1], "base64url");
    const ciphertext = Buffer.from(parts[2], "base64url");
    if (iv.length !== 12 || tag.length !== 16) return null;

    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString(
      "utf8",
    );
    const trimmed = decrypted.trim();
    return trimmed.length > 0 ? trimmed : null;
  } catch {
    return null;
  }
}

export async function resolveAiRuntimeOverrides(
  persisted: PersistedAiConfig | undefined,
  localKeyFilePath: string | null,
): Promise<AiRuntimeConfigOverrides | undefined> {
  if (!persisted) return undefined;

  const resolvedProviders: Partial<Record<AiProviderId, AiProviderRuntimeOverride>> = {};
  const entries = Object.entries(persisted.providers ?? {}) as Array<
    [AiProviderId, PersistedAiProviderConfig | undefined]
  >;

  for (const [providerId, entry] of entries) {
    if (!entry) continue;
    const apiKey = await decryptAiSecret(entry.encryptedApiKey, localKeyFilePath);
    const baseUrl = await decryptAiSecret(entry.encryptedBaseUrl, localKeyFilePath);
    const model = entry.model?.trim() ? entry.model.trim() : null;
    const pricingMode =
      entry.pricingMode === "free" || entry.pricingMode === "paid" ? entry.pricingMode : null;
    const inputPricePerMillionUsd = parseAiPrice(entry.inputPricePerMillionUsd);
    const outputPricePerMillionUsd = parseAiPrice(entry.outputPricePerMillionUsd);

    if (
      apiKey ||
      baseUrl ||
      model ||
      pricingMode ||
      inputPricePerMillionUsd !== null ||
      outputPricePerMillionUsd !== null
    ) {
      resolvedProviders[providerId] = {
        apiKey,
        baseUrl,
        model,
        pricingMode,
        inputPricePerMillionUsd,
        outputPricePerMillionUsd,
        updatedAt: entry.updatedAt ?? null,
      };
    }
  }

  return {
    activeProvider: persisted.activeProvider ?? null,
    enabled: typeof persisted.enabled === "boolean" ? persisted.enabled : null,
    providers: resolvedProviders,
  };
}

export function validateProviderApiKeyInput(
  raw: string,
):
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly message: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, message: "Informe a chave de API do provedor." };
  }
  if (trimmed.length < 4 || trimmed.length > 512) {
    return { ok: false, message: "A chave de API deve ter entre 4 e 512 caracteres." };
  }
  if (/[\r\n\0\t]/.test(trimmed)) {
    return { ok: false, message: "A chave de API contém caracteres inválidos." };
  }
  return { ok: true, value: trimmed };
}

export function validateProviderModelInput(
  raw: string,
):
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly message: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, value: "" };
  }
  if (trimmed.length > 120 || !/^[a-zA-Z0-9._:/@-]+$/.test(trimmed)) {
    return {
      ok: false,
      message: "Informe um identificador de modelo válido (letras, números e . _ : / @ -).",
    };
  }
  return { ok: true, value: trimmed };
}

export function validateProviderBaseUrlInput(
  providerId: "ollama" | "custom",
  raw: string,
):
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly message: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      message:
        providerId === "ollama"
          ? "Informe a URL local do Ollama / LM Studio (ex.: http://127.0.0.1:11434/v1)."
          : "Informe a URL base HTTPS do endpoint compatível com OpenAI.",
    };
  }
  if (trimmed.length > 500 || /[\r\n\0\s]/.test(trimmed)) {
    return { ok: false, message: "URL do endpoint inválida." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, message: "Informe uma URL válida para o endpoint." };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, message: "Não inclua credenciais dentro da URL do endpoint." };
  }

  const host = parsed.hostname.toLowerCase();
  if (host === "169.254.169.254" || host === "metadata.google.internal") {
    return { ok: false, message: "Endereço de endpoint não permitido por política de segurança." };
  }

  if (providerId === "ollama") {
    const isLocalHost =
      host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host === "::1";
    if (parsed.protocol === "http:" && !isLocalHost) {
      return {
        ok: false,
        message:
          "Para Ollama/LM Studio, HTTP sem TLS é permitido apenas em localhost ou 127.0.0.1.",
      };
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { ok: false, message: "Use protocolo http:// local ou https:// para o endpoint." };
    }
    return { ok: true, value: parsed.toString().replace(/\/+$/, "") };
  }

  // Custom endpoint: estritamente HTTPS público (anti-SSRF)
  if (parsed.protocol !== "https:") {
    return { ok: false, message: "Endpoints customizados exigem protocolo HTTPS." };
  }
  const bareHost = host.replace(/^\[|\]$/g, "");
  if (
    bareHost === "localhost" ||
    bareHost.endsWith(".local") ||
    bareHost.endsWith(".internal") ||
    (isIP(bareHost) !== 0 && isPrivateOrReservedIp(bareHost))
  ) {
    return {
      ok: false,
      message: "Endpoints customizados não podem apontar para endereços locais ou privados.",
    };
  }

  return { ok: true, value: parsed.toString().replace(/\/+$/, "") };
}
