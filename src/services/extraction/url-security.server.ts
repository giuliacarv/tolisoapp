import { fetchPinnedHtml } from "./pinned-https.server";
/**
 * CAMADA DE SEGURANÇA OUTBOUND ANTI-SSRF E FETCH PROTEGIDO DE HTML
 * ---------------------------------------------------------------------------
 * Valida URLs externas com HTTPS obrigatório, bloqueio de IPs privados/reservados
 * (IPv4 e IPv6, incluindo IPv4-mapped e revalidação de DNS em cada redirecionamento),
 * limite estrito de tamanho, timeout e detecção honesta de CAPTCHA/bloqueios
 * (nunca tenta contornar anti-bot ou paredes de autenticação).
 */

import { lookup } from "node:dns/promises";

export type DnsLookupFn = (hostname: string) => Promise<readonly string[]>;

export type OutboundUrlSecurityErrorCode = "invalid_url" | "ssrf_blocked";

export class OutboundUrlSecurityError extends Error {
  readonly code: OutboundUrlSecurityErrorCode;

  constructor(code: OutboundUrlSecurityErrorCode, message: string) {
    super(message);
    this.name = "OutboundUrlSecurityError";
    this.code = code;
  }
}

export interface ValidatedOutboundUrl {
  readonly url: URL;
  readonly normalizedUrl: string;
  readonly hostname: string;
  readonly resolvedIps: readonly string[];
}

export interface SafeFetchDocumentOptions {
  readonly format?: "html" | "json";
  readonly headers?: Record<string, string>;
  readonly timeoutMs?: number;
  readonly maxBytes?: number;
  readonly maxRedirects?: number;
  readonly fetcher?: typeof fetch;
  readonly dnsLookup?: DnsLookupFn;
  readonly userAgent?: string;
}

export type SafeFetchErrorCode =
  | "invalid_url"
  | "ssrf_blocked"
  | "redirect_blocked"
  | "too_large"
  | "timeout"
  | "rate_limited"
  | "captcha_or_blocked"
  | "auth_or_login_wall"
  | "unsupported_content_type"
  | "http_error"
  | "network_error";

export type SafeFetchDocumentResult =
  | {
      readonly ok: true;
      readonly finalUrl: string;
      readonly text: string;
      readonly status: number;
      readonly contentType: string;
      readonly bytesRead: number;
    }
  | {
      readonly ok: false;
      readonly code: SafeFetchErrorCode;
      readonly message: string;
      readonly status?: number;
    };

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_BYTES = 4_194_304; // 4 MiB (cobre páginas completas como Amazon BR ~2.2 MiB)
const DEFAULT_MAX_REDIRECTS = 4;
const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const AUTH_WALL_PATH_PATTERNS = [
  /\/gz\/account-verification/i,
  /\/account-verification/i,
  /\/ap\/signin/i,
  /\/errors\/validatecaptcha/i,
  /\/login(?:\/|$|\?)/i,
  /\/signin(?:\/|$|\?)/i,
  /\/checkpoint(?:\/|$|\?)/i,
  /\/challenge(?:\/|$|\?)/i,
  /\/auth\/login/i,
];

export function isAuthOrLoginWallUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    if (host.startsWith("auth.") || host.startsWith("login.") || host.startsWith("accounts.")) {
      return true;
    }
    return AUTH_WALL_PATH_PATTERNS.some((pattern) => pattern.test(parsed.pathname));
  } catch {
    return false;
  }
}

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

const BLOCKED_HOST_SUFFIXES = [".local", ".internal", ".localhost", ".localdomain", ".home.arpa"];

function hasControlCharsOrWhitespace(value: string): boolean {
  if (/\s/u.test(value)) return true;
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 31 || (code >= 127 && code <= 159)) return true;
  }
  return false;
}

function parseIpv4Octets(ip: string): readonly [number, number, number, number] | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  const octets: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    if (part.length > 1 && part.startsWith("0")) return null;
    const num = Number(part);
    if (!Number.isInteger(num) || num < 0 || num > 255) return null;
    octets.push(num);
  }
  return [octets[0], octets[1], octets[2], octets[3]];
}

function isPrivateOrReservedIpv4Octets(octets: readonly [number, number, number, number]): boolean {
  const [a, b, c] = octets;

  if (a === 0) return true; // 0.0.0.0/8 ("this" network)
  if (a === 10) return true; // 10.0.0.0/8 (RFC1918)
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local & cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 (RFC1918)
  if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24 (IETF protocol assignments)
  if (a === 192 && b === 0 && c === 2) return true; // 192.0.2.0/24 (TEST-NET-1)
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 (RFC1918)
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 (benchmarking)
  if (a === 198 && b === 51 && c === 100) return true; // 198.51.100.0/24 (TEST-NET-2)
  if (a === 203 && b === 0 && c === 113) return true; // 203.0.113.0/24 (TEST-NET-3)
  if (a >= 224) return true; // 224.0.0.0/4 (multicast) & 240.0.0.0/4 (reserved/broadcast)

  return false;
}

function parseIpv6Groups(raw: string): readonly number[] | null {
  let normalized = raw.trim().toLowerCase();
  if (normalized.startsWith("[") && normalized.endsWith("]")) {
    normalized = normalized.slice(1, -1);
  }
  const zoneIdx = normalized.indexOf("%");
  if (zoneIdx !== -1) {
    normalized = normalized.slice(0, zoneIdx);
  }
  if (!normalized.includes(":")) return null;

  // Handle embedded IPv4 dotted quad at the end (e.g. ::ffff:127.0.0.1)
  const lastColon = normalized.lastIndexOf(":");
  const tail = normalized.slice(lastColon + 1);
  let ipv4Groups: number[] = [];
  if (tail.includes(".")) {
    const octets = parseIpv4Octets(tail);
    if (!octets) return null;
    ipv4Groups = [(octets[0] << 8) | octets[1], (octets[2] << 8) | octets[3]];
    normalized = normalized.slice(0, lastColon);
    if (normalized.endsWith(":")) {
      // Preserve "::" compression right before the embedded IPv4 address
      normalized = `${normalized}`;
    }
  }

  const doubleColonParts = normalized.split("::");
  if (doubleColonParts.length > 2) return null;

  const parseSide = (side: string): number[] | null => {
    if (!side) return [];
    const tokens = side.split(":");
    const nums: number[] = [];
    for (const token of tokens) {
      if (!/^[0-9a-f]{1,4}$/.test(token)) return null;
      nums.push(parseInt(token, 16));
    }
    return nums;
  };

  if (doubleColonParts.length === 1) {
    const left = parseSide(doubleColonParts[0]);
    if (!left) return null;
    const all = [...left, ...ipv4Groups];
    return all.length === 8 ? all : null;
  }

  const left = parseSide(doubleColonParts[0]);
  const right = parseSide(doubleColonParts[1]);
  if (!left || !right) return null;

  const missing = 8 - (left.length + right.length + ipv4Groups.length);
  if (missing < 1) return null;

  return [...left, ...Array<number>(missing).fill(0), ...right, ...ipv4Groups];
}

function groupsToIpv4Octets(hi: number, lo: number): readonly [number, number, number, number] {
  return [(hi >> 8) & 0xff, hi & 0xff, (lo >> 8) & 0xff, lo & 0xff];
}

/**
 * Retorna true se o IP (IPv4 ou IPv6) pertencer a faixas privadas, loopback,
 * link-local/metadados, CGNAT, multicast, reservadas ou for inválido (fail-closed).
 */
export function isPrivateOrReservedIp(ip: string): boolean {
  const trimmed = ip.trim();
  if (!trimmed) return true;

  const ipv4 = parseIpv4Octets(trimmed);
  if (ipv4) {
    return isPrivateOrReservedIpv4Octets(ipv4);
  }

  const groups = parseIpv6Groups(trimmed);
  if (!groups) {
    // Fail-closed para formatos de IP desconhecidos/ofuscados
    return true;
  }

  const [g0, g1, g2, g3, g4, g5, g6, g7] = groups;

  // :: (unspecified)
  if (groups.every((g) => g === 0)) return true;

  // ::1 (loopback)
  if (
    g0 === 0 &&
    g1 === 0 &&
    g2 === 0 &&
    g3 === 0 &&
    g4 === 0 &&
    g5 === 0 &&
    g6 === 0 &&
    g7 === 1
  ) {
    return true;
  }

  // ::ffff:0:0/96 (IPv4-mapped IPv6)
  if (g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0xffff) {
    return isPrivateOrReservedIpv4Octets(groupsToIpv4Octets(g6, g7));
  }

  // ::/96 (IPv4-compatible IPv6 legado)
  if (g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0) {
    return isPrivateOrReservedIpv4Octets(groupsToIpv4Octets(g6, g7));
  }

  // 64:ff9b::/96 (NAT64 well-known prefix)
  if (g0 === 0x0064 && g1 === 0xff9b && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0) {
    return isPrivateOrReservedIpv4Octets(groupsToIpv4Octets(g6, g7));
  }

  // fc00::/7 (Unique Local Address)
  if ((g0 & 0xfe00) === 0xfc00) return true;

  // fe80::/10 (Link-Local)
  if ((g0 & 0xffc0) === 0xfe80) return true;

  // fec0::/10 (Site-Local legado)
  if ((g0 & 0xffc0) === 0xfec0) return true;

  // ff00::/8 (Multicast)
  if ((g0 & 0xff00) === 0xff00) return true;

  // 100::/64 (Discard-Only)
  if (g0 === 0x0100 && g1 === 0 && g2 === 0 && g3 === 0) return true;

  // 2001:db8::/32 (Documentation)
  if (g0 === 0x2001 && g1 === 0x0db8) return true;

  // 2002::/16 (6to4 com IPv4 embutido)
  if (g0 === 0x2002) {
    return isPrivateOrReservedIpv4Octets(groupsToIpv4Octets(g1, g2));
  }

  return false;
}

export async function defaultDnsLookup(hostname: string): Promise<readonly string[]> {
  const results = await lookup(hostname, { all: true, verbatim: true });
  return results.map((entry) => entry.address);
}

function isRawIpLiteralHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (lower.startsWith("[") || lower.includes(":")) return true;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(lower)) return true;
  // Formatos numéricos/octais/hex de IPv4 (ex: 2130706433, 0x7f000001)
  if (/^(?:0x[0-9a-f]+|\d+)$/i.test(lower)) return true;
  return false;
}

/**
 * Valida a URL de destino contra SSRF e DNS rebinding.
 * Lança OutboundUrlSecurityError (rejeitando a Promise) se inválida ou bloqueada.
 */
export async function assertSafeOutboundUrl(
  rawUrl: string,
  dnsLookup: DnsLookupFn = defaultDnsLookup,
): Promise<ValidatedOutboundUrl> {
  const trimmed = rawUrl.trim();
  if (!trimmed || hasControlCharsOrWhitespace(trimmed)) {
    throw new OutboundUrlSecurityError(
      "invalid_url",
      "URL inválida ou com caracteres de controle não permitidos.",
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new OutboundUrlSecurityError(
      "invalid_url",
      "Formato de URL inválido. Informe um endereço completo com https://.",
    );
  }

  if (parsed.protocol !== "https:") {
    throw new OutboundUrlSecurityError(
      "invalid_url",
      "Somente endereços HTTPS são permitidos na extração externa.",
    );
  }

  if (parsed.username || parsed.password) {
    throw new OutboundUrlSecurityError(
      "invalid_url",
      "URLs com usuário ou senha embutidos são bloqueadas.",
    );
  }

  if (parsed.port) {
    throw new OutboundUrlSecurityError(
      "invalid_url",
      "URLs com portas personalizadas são bloqueadas por segurança.",
    );
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.+$/, "");
  if (!hostname || !hostname.includes(".")) {
    throw new OutboundUrlSecurityError(
      "ssrf_blocked",
      "Hosts locais ou sem domínio público completo são bloqueados.",
    );
  }

  if (
    hostname === "localhost" ||
    BLOCKED_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix)) ||
    isRawIpLiteralHostname(hostname)
  ) {
    throw new OutboundUrlSecurityError(
      "ssrf_blocked",
      "Endereços locais, internos ou IPs literais são bloqueados por proteção contra SSRF.",
    );
  }

  let resolvedIps: readonly string[];
  try {
    resolvedIps = await dnsLookup(hostname);
  } catch {
    throw new OutboundUrlSecurityError(
      "ssrf_blocked",
      `Não foi possível resolver o DNS público para ${hostname}.`,
    );
  }

  if (!resolvedIps || resolvedIps.length === 0) {
    throw new OutboundUrlSecurityError(
      "ssrf_blocked",
      `Nenhum endereço IP público retornado pelo DNS para ${hostname}.`,
    );
  }

  for (const ip of resolvedIps) {
    if (isPrivateOrReservedIp(ip)) {
      throw new OutboundUrlSecurityError(
        "ssrf_blocked",
        `O domínio ${hostname} resolveu para um IP privado ou reservado e foi bloqueado por proteção contra SSRF.`,
      );
    }
  }

  return {
    url: parsed,
    normalizedUrl: parsed.toString(),
    hostname,
    resolvedIps,
  };
}

function isSupportedHtmlContentType(contentTypeHeader: string): boolean {
  const mime = contentTypeHeader.split(";")[0]?.trim().toLowerCase() ?? "";
  return mime === "text/html" || mime === "application/xhtml+xml";
}

function extractCharset(contentTypeHeader: string): string {
  const match = contentTypeHeader.match(/charset\s*=\s*["']?([^"';\s]+)/i);
  const raw = match?.[1]?.trim().toLowerCase();
  if (!raw) return "utf-8";
  if (raw === "iso-8859-1" || raw === "latin1" || raw === "windows-1252") {
    return "windows-1252";
  }
  return raw;
}

function decodeHtmlBuffer(bytes: Uint8Array, contentTypeHeader: string): string {
  const charset = extractCharset(contentTypeHeader);
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    return new TextDecoder("utf-8").decode(bytes);
  }
}

const HIGH_CONFIDENCE_CHALLENGE_PATTERNS: readonly RegExp[] = [
  /cf-turnstile/i,
  /challenges\.cloudflare\.com/i,
  /\/cdn-cgi\/challenge-platform/i,
  /g-recaptcha/i,
  /h-captcha/i,
  /errors\/validatecaptcha/i,
  /\bvalidatecaptcha\b/i,
  /\brobot\s+check\b/i,
  /\bverify\s+you\s+are\s+(?:a\s+)?human\b/i,
  /\bare\s+you\s+a\s+robot\b/i,
  /\bpardon\s+our\s+interruption\b/i,
  /<title[^>]*>[^<]*(?:just\s+a\s+moment|attention\s+required|access\s+denied|robot\s+check|captcha)[^<]*<\/title>/i,
];

function detectAntiBotOrAccessWall(html: string): boolean {
  for (const pattern of HIGH_CONFIDENCE_CHALLENGE_PATTERNS) {
    if (pattern.test(html)) return true;
  }

  const hasProductStructuredMarkers =
    /application\/ld\+json/i.test(html) && /"@type"\s*:\s*"?Product/i.test(html);

  if (!hasProductStructuredMarkers) {
    if (/\baccess\s+denied\b/i.test(html)) return true;
    if (/\bcaptcha\b/i.test(html)) return true;
  }

  return false;
}

async function readResponseWithLimit(
  response: Response,
  maxBytes: number,
  signal: AbortSignal,
): Promise<{ readonly ok: true; readonly bytes: Uint8Array } | { readonly ok: false }> {
  const contentLengthHeader = response.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredBytes = Number(contentLengthHeader);
    if (Number.isFinite(declaredBytes) && declaredBytes > maxBytes) {
      await response.body?.cancel().catch(() => undefined);
      return { ok: false };
    }
  }

  if (!response.body) {
    const arrayBuffer = await response.arrayBuffer();
    if (arrayBuffer.byteLength > maxBytes) {
      return { ok: false };
    }
    return { ok: true, bytes: new Uint8Array(arrayBuffer) };
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      signal.throwIfAborted();
      const { done, value } = await new Promise<ReadableStreamReadResult<Uint8Array>>(
        (resolve, reject) => {
          const abort = () => {
            void reader.cancel().catch(() => undefined);
            reject(new DOMException("Leitura excedeu o prazo", "TimeoutError"));
          };
          signal.addEventListener("abort", abort, { once: true });
          reader
            .read()
            .then(resolve, reject)
            .finally(() => signal.removeEventListener("abort", abort));
        },
      );
      if (done) break;
      if (!value) continue;

      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, bytes: combined };
}

function isTimeoutError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return (
    error.name === "TimeoutError" ||
    error.name === "AbortError" ||
    /timed?\s*out|aborted/i.test(error.message)
  );
}

/**
 * Executa requisição HTTP(S) segura para leitura de HTML público:
 * - Revalida DNS/SSRF em cada redirecionamento (redirect: "manual", até 3 saltos)
 * - Limita tamanho do corpo em streaming (padrão 1.5 MiB) e timeout (padrão 8s)
 * - Detecta rate limit, bloqueios e páginas de CAPTCHA sem nunca tentar contorná-los
 */
export async function safeFetchDocument(
  rawUrl: string,
  options: SafeFetchDocumentOptions = {},
): Promise<SafeFetchDocumentResult> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const maxRedirects = options.maxRedirects ?? DEFAULT_MAX_REDIRECTS;
  const fetcher = options.fetcher;
  const dnsLookup = options.dnsLookup ?? defaultDnsLookup;
  const userAgent = options.userAgent ?? DEFAULT_USER_AGENT;

  let currentUrl: string;
  let approvedAddresses: readonly string[];
  try {
    const validated = await assertSafeOutboundUrl(rawUrl, dnsLookup);
    currentUrl = validated.normalizedUrl;
    approvedAddresses = validated.resolvedIps;
  } catch (error) {
    if (error instanceof OutboundUrlSecurityError) {
      return { ok: false, code: error.code, message: error.message };
    }
    return {
      ok: false,
      code: "invalid_url",
      message: "Não foi possível validar o endereço informado.",
    };
  }

  const startedAt = Date.now();

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const remainingMs = timeoutMs - (Date.now() - startedAt);
    if (remainingMs <= 0) {
      return {
        ok: false,
        code: "timeout",
        message: `Tempo limite de ${timeoutMs} ms excedido ao consultar a página.`,
      };
    }

    let response: Response;
    const signal = AbortSignal.timeout(remainingMs);
    try {
      const headers = {
        Accept: "text/html,application/xhtml+xml;q=0.9",
        "Accept-Language": "pt-BR,pt;q=0.9",
        "User-Agent": userAgent,
        ...(new URL(currentUrl).origin === new URL(rawUrl).origin ? options.headers : {}),
      };
      response = fetcher
        ? await fetcher(currentUrl, { method: "GET", redirect: "manual", signal, headers })
        : await fetchPinnedHtml(currentUrl, approvedAddresses, signal, headers);
    } catch (error) {
      if (isTimeoutError(error)) {
        return {
          ok: false,
          code: "timeout",
          message: `A loja demorou mais de ${Math.round(timeoutMs / 1000)}s para responder. Preencha manualmente ou tente novamente.`,
        };
      }
      return {
        ok: false,
        code: "network_error",
        message: "Falha de rede ao acessar a página da oferta. Você pode continuar no modo manual.",
      };
    }

    const status = response.status;

    if (REDIRECT_STATUSES.has(status)) {
      await response.body?.cancel().catch(() => undefined);

      if (hop >= maxRedirects) {
        return {
          ok: false,
          code: "redirect_blocked",
          status,
          message: `A URL excedeu o limite seguro de ${maxRedirects} redirecionamentos.`,
        };
      }

      const location = response.headers.get("location");
      if (!location) {
        return {
          ok: false,
          code: "redirect_blocked",
          status,
          message: "Redirecionamento sem cabeçalho Location válido.",
        };
      }

      let nextUrl: string;
      try {
        nextUrl = new URL(location, currentUrl).toString();
      } catch {
        return {
          ok: false,
          code: "redirect_blocked",
          status,
          message: "Destino de redirecionamento inválido.",
        };
      }

      try {
        const validatedNext = await assertSafeOutboundUrl(nextUrl, dnsLookup);
        if (isAuthOrLoginWallUrl(validatedNext.normalizedUrl)) {
          return {
            ok: false,
            code: "auth_or_login_wall",
            status,
            message:
              "Esta loja exigiu verificação de conta/login para leitura pelo servidor (ex.: Mercado Livre). Use o botão 'Capturar no pescaoferta.com' (1 clique na aba do produto) ou copie e cole a página (Ctrl+A, Ctrl+C, Ctrl+V) para capturar título, preço e todas as fotos instantaneamente.",
          };
        }
        currentUrl = validatedNext.normalizedUrl;
        approvedAddresses = validatedNext.resolvedIps;
      } catch (error) {
        return {
          ok: false,
          code: "redirect_blocked",
          status,
          message:
            error instanceof OutboundUrlSecurityError
              ? `Redirecionamento bloqueado: ${error.message}`
              : "Redirecionamento bloqueado por política de segurança.",
        };
      }
      continue;
    }

    if (status === 429) {
      await response.body?.cancel().catch(() => undefined);
      return {
        ok: false,
        code: "rate_limited",
        status,
        message:
          "A loja limitou temporariamente as requisições (HTTP 429). Continue o cadastro manualmente.",
      };
    }

    if (status === 401 || status === 403) {
      await response.body?.cancel().catch(() => undefined);
      return {
        ok: false,
        code: "captcha_or_blocked",
        status,
        message:
          "A página exigiu verificação de acesso ou bloqueou a leitura automática (HTTP " +
          `${status}). Use o Bookmarklet 'Capturar no pescaoferta.com' (1 clique na aba do produto), cole a página (Ctrl+A, Ctrl+C, Ctrl+V) ou preencha manualmente.`,
      };
    }

    if (status < 200 || status >= 300) {
      await response.body?.cancel().catch(() => undefined);
      return {
        ok: false,
        code: "http_error",
        status,
        message: `A loja respondeu com status HTTP ${status}.`,
      };
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (
      !(options.format === "json"
        ? contentType.toLowerCase().includes("application/json")
        : isSupportedHtmlContentType(contentType))
    ) {
      await response.body?.cancel().catch(() => undefined);
      return {
        ok: false,
        code: "unsupported_content_type",
        status,
        message: `Tipo de conteúdo não suportado para extração HTML (${contentType || "ausente"}).`,
      };
    }

    let bodyResult: { readonly ok: true; readonly bytes: Uint8Array } | { readonly ok: false };
    try {
      bodyResult = await readResponseWithLimit(response, maxBytes, signal);
    } catch (error) {
      if (isTimeoutError(error)) {
        return {
          ok: false,
          code: "timeout",
          status,
          message: "Tempo limite excedido durante a leitura do HTML.",
        };
      }
      return {
        ok: false,
        code: "network_error",
        status,
        message: "Erro ao ler a resposta da loja.",
      };
    }

    if (!bodyResult.ok) {
      return {
        ok: false,
        code: "too_large",
        status,
        message: `A página ultrapassou o limite seguro de ${Math.round(maxBytes / 1024)} KB.`,
      };
    }

    const html = decodeHtmlBuffer(bodyResult.bytes, contentType);
    if (options.format !== "json" && detectAntiBotOrAccessWall(html)) {
      return {
        ok: false,
        code: "captcha_or_blocked",
        status,
        message:
          "A página retornou um desafio CAPTCHA ou proteção anti-bot. Use o botão 'Capturar no pescaoferta.com' na aba do produto ou cole o conteúdo da página (Ctrl+A, Ctrl+C, Ctrl+V).",
      };
    }

    if (isAuthOrLoginWallUrl(currentUrl)) {
      return {
        ok: false,
        code: "auth_or_login_wall",
        status,
        message:
          "A página redirecionou para uma tela de verificação ou login. Use o botão 'Capturar no pescaoferta.com' (1 clique na aba do produto) ou copie e cole a página (Ctrl+A, Ctrl+C, Ctrl+V).",
      };
    }

    return {
      ok: true,
      finalUrl: currentUrl,
      text: html,
      status,
      contentType,
      bytesRead: bodyResult.bytes.byteLength,
    };
  }

  return {
    ok: false,
    code: "redirect_blocked",
    message: `Limite máximo de ${maxRedirects} redirecionamentos atingido.`,
  };
}
