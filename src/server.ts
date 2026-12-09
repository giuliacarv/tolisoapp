import "./lib/error-capture";

import { CANONICAL_SITE_URL } from "./config/site";
import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

const PRIVATE_NO_STORE_PATH =
  /^\/(?:admin|minha-conta|entrar|criar-conta|confirmar-email|recuperar-senha|redefinir-senha|auth\/callback)(?:\/|$)/;

const NOINDEX_HTTP_PATH =
  /^\/(?:admin|api|minha-conta|favoritos|entrar|criar-conta|confirmar-email|recuperar-senha|redefinir-senha|auth\/callback|design-system|_serverFn)(?:\/|$)/;

const LOCAL_OR_CANONICAL_HOSTS = new Set([
  "pescaoferta.com",
  "www.pescaoferta.com",
  "localhost",
  "127.0.0.1",
  "::1",
  "[::1]",
]);

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

function extractRequestHostname(request: Request): string {
  const requestUrl = new URL(request.url);
  const rawHost =
    request.headers.get("x-forwarded-host") || request.headers.get("host") || requestUrl.hostname;
  return rawHost.split(",")[0]?.trim().split(":")[0]?.toLowerCase() ?? "";
}

function extractRequestProtocol(request: Request): string {
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  if (forwardedProto === "http" || forwardedProto === "https") {
    return `${forwardedProto}:`;
  }
  return new URL(request.url).protocol.toLowerCase();
}

function normalizeSafeRedirectPath(rawPathname: string): string {
  // Collapse multiple leading slashes so `//evil.com` can never become a protocol-relative open redirect.
  const singleLeadingSlash = `/${rawPathname.replace(/^\/+/, "")}`;
  if (singleLeadingSlash.length > 1 && singleLeadingSlash.endsWith("/")) {
    return singleLeadingSlash.replace(/\/+$/, "") || "/";
  }
  return singleLeadingSlash;
}

/**
 * Consolidates all four production host/protocol variants (`http`/`https` × `www`/apex)
 * onto the approved canonical HTTPS apex origin in a single 301 hop without loops.
 */
export function resolveCanonicalHostRedirect(request: Request): string | null {
  const hostname = extractRequestHostname(request);
  const protocol = extractRequestProtocol(request);
  const canonicalHost = new URL(CANONICAL_SITE_URL).hostname.toLowerCase();
  const isWwwVariant = hostname === `www.${canonicalHost}`;
  const isInsecureApex = hostname === canonicalHost && protocol === "http:";

  if (!isWwwVariant && !isInsecureApex) return null;

  const requestUrl = new URL(request.url);
  const canonicalOrigin = CANONICAL_SITE_URL.replace(/\/+$/, "");
  const normalizedPath = normalizeSafeRedirectPath(requestUrl.pathname);
  return `${canonicalOrigin}${normalizedPath}${requestUrl.search}`;
}

/**
 * Normalizes trailing slashes on public GET/HEAD paths (e.g. `/blog/` -> `/blog`)
 * via 301 redirect to prevent duplicate URL variants across crawlers.
 */
export function resolveTrailingSlashRedirect(request: Request): string | null {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const requestUrl = new URL(request.url);
  const { pathname, search } = requestUrl;
  if (pathname.length <= 1 || !pathname.endsWith("/")) return null;
  if (pathname.startsWith("/api/") || pathname.startsWith("/_serverFn")) return null;
  const normalized = normalizeSafeRedirectPath(pathname);
  return `${normalized}${search}`;
}

/**
 * Identifies non-canonical public deployments (such as `*.netlify.app` previews or
 * staging mirrors) so they automatically receive `X-Robots-Tag: noindex, nofollow`.
 */
export function isNonCanonicalPublicHost(request: Request): boolean {
  const hostname = extractRequestHostname(request);
  if (!hostname) return false;
  if (LOCAL_OR_CANONICAL_HOSTS.has(hostname)) return false;
  try {
    const canonicalHost = new URL(CANONICAL_SITE_URL).hostname.toLowerCase();
    if (hostname === canonicalHost) return false;
  } catch {
    // Fallback to static host allowlist above.
  }
  return true;
}

/** Applies baseline SEO and security response headers without overwriting explicit overrides. */
export function applySeoAndSecurityHeaders(
  response: Response,
  pathname: string,
  options?: { readonly nonCanonicalHost?: boolean },
): Response {
  const headers = new Headers(response.headers);
  const isPrivate = PRIVATE_NO_STORE_PATH.test(pathname) || pathname.startsWith("/_serverFn");
  const isNoIndexPath = NOINDEX_HTTP_PATH.test(pathname);
  const contentType = headers.get("content-type") ?? "";
  const isHtml = contentType.includes("text/html");

  if (!headers.has("X-Content-Type-Options")) {
    headers.set("X-Content-Type-Options", "nosniff");
  }
  if (!headers.has("X-Frame-Options")) {
    headers.set("X-Frame-Options", "SAMEORIGIN");
  }
  if (!headers.has("Permissions-Policy")) {
    headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  }

  if (isPrivate) {
    headers.set("Cache-Control", "private, no-store");
    headers.set("Referrer-Policy", "no-referrer");
  } else if (response.status >= 500) {
    headers.set("Cache-Control", "no-store");
    if (!headers.has("Referrer-Policy")) {
      headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    }
  } else if (!headers.has("Referrer-Policy")) {
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  }

  if (
    options?.nonCanonicalHost ||
    isNoIndexPath ||
    response.status >= 500 ||
    ((response.status === 404 || response.status === 410) && isHtml)
  ) {
    headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const canonicalRedirect = resolveCanonicalHostRedirect(request);
      if (canonicalRedirect) {
        return new Response(null, {
          status: 301,
          headers: {
            Location: canonicalRedirect,
            "Cache-Control": "public, max-age=86400",
          },
        });
      }

      const trailingSlashRedirect = resolveTrailingSlashRedirect(request);
      if (trailingSlashRedirect) {
        return new Response(null, {
          status: 301,
          headers: {
            Location: trailingSlashRedirect,
            "Cache-Control": "public, max-age=86400",
          },
        });
      }

      const requestUrl = new URL(request.url);
      const accountFormPage =
        /^\/(?:entrar|criar-conta|confirmar-email|recuperar-senha|redefinir-senha|admin\/login)\/?$/.test(
          requestUrl.pathname,
        );
      // Old native GET submissions must not keep credentials in the rendered URL.
      if (
        accountFormPage &&
        ["email", "token", "password", "confirmPassword", "fullName", "acceptTerms"].some((key) =>
          requestUrl.searchParams.has(key),
        )
      ) {
        return new Response(null, {
          status: 303,
          headers: {
            Location: requestUrl.pathname,
            "Cache-Control": "private, no-store",
            "Referrer-Policy": "no-referrer",
            "X-Robots-Tag": "noindex, nofollow",
          },
        });
      }
      if (accountFormPage && request.method !== "GET" && request.method !== "HEAD") {
        return new Response(
          "O formulário ainda não está pronto. Recarregue a página e tente novamente.",
          {
            status: 405,
            headers: {
              Allow: "GET, HEAD",
              "Content-Type": "text/plain; charset=utf-8",
              "Cache-Control": "private, no-store",
              "Referrer-Policy": "no-referrer",
              "X-Robots-Tag": "noindex, nofollow",
            },
          },
        );
      }
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);
      return applySeoAndSecurityHeaders(normalized, requestUrl.pathname, {
        nonCanonicalHost: isNonCanonicalPublicHost(request),
      });
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "x-robots-tag": "noindex, nofollow",
        },
      });
    }
  },
};
