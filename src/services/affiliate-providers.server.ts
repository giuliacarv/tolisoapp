import { createHash } from "node:crypto";
import { z } from "zod";
import {
  detectAffiliateProvider,
  isAffiliateProductUrl,
  isAffiliateShortUrl,
  parameterizeMercadoLivre,
  parseAffiliateUrl,
  type AffiliateErrorCode,
  type AffiliateProviderId,
} from "@/domain/admin/affiliates";
import { requestShopeeApi } from "@/services/shopee-api-transport.server";
import { assertSafeOutboundUrl } from "./extraction/url-security.server";
import { fetchPinnedHtml } from "./extraction/pinned-https.server";

export class AffiliateFailure extends Error {
  constructor(readonly code: AffiliateErrorCode) {
    super(code);
  }
}

const SHOPEE_ENDPOINT = "https://open-api.affiliate.shopee.com.br/graphql";
const mutation =
  "mutation GenerateShortLink($input: ShortLinkInput!) { generateShortLink(input: $input) { shortLink } }";

export function buildShopeeRequest(
  originUrl: string,
  subIds: readonly string[],
  appId: string,
  secret: string,
  timestamp: number,
) {
  const body = JSON.stringify({ query: mutation, variables: { input: { originUrl, subIds } } });
  const signature = createHash("sha256")
    .update(appId + timestamp + body + secret)
    .digest("hex");
  return {
    body,
    headers: {
      "Content-Type": "application/json",
      Authorization: `SHA256 Credential=${appId}, Timestamp=${timestamp}, Signature=${signature}`,
    },
  };
}

const shopeeResponse = z.object({
  errors: z
    .array(
      z
        .object({
          extensions: z.object({ code: z.union([z.number(), z.string()]).optional() }).optional(),
        })
        .passthrough(),
    )
    .optional(),
  data: z.object({ generateShortLink: z.object({ shortLink: z.string() }).nullish() }).nullish(),
});

export async function generateShopeeLink(
  url: URL,
  config: { subIds: string[]; appId: string; secret: string },
  fetcher = requestShopeeApi,
) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const request = buildShopeeRequest(
      url.href,
      config.subIds,
      config.appId,
      config.secret,
      Math.floor(Date.now() / 1000),
    );
    // Retry explicit gateway failures once. An ambiguous timeout may already have produced a link.
    let response: Response;
    try {
      response = await fetcher(SHOPEE_ENDPOINT, {
        ...request,
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      throw new AffiliateFailure("upstream");
    }
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      if (response.status === 429) throw new AffiliateFailure("rate_limited");
      if (
        attempt === 0 &&
        [502, 503, 504].includes(response.status) &&
        !response.headers.has("Retry-After")
      ) {
        await new Promise((resolve) => setTimeout(resolve, 350));
        continue;
      }
      throw new AffiliateFailure(response.status >= 500 ? "upstream" : "provider_rejected");
    }
    const parsed = shopeeResponse.safeParse(await response.json().catch(() => null));
    if (!parsed.success) throw new AffiliateFailure("upstream");
    if (parsed.data.errors?.length) {
      const codes = parsed.data.errors.map((error) => String(error.extensions?.code ?? ""));
      const code = codes.includes("10030")
        ? "rate_limited"
        : codes.includes("10000")
          ? "upstream"
          : "provider_rejected";
      throw new AffiliateFailure(code);
    }
    const link = parseAffiliateUrl(parsed.data.data?.generateShortLink?.shortLink ?? "");
    if (!link || !isAffiliateShortUrl("shopee", link)) throw new AffiliateFailure("upstream");
    return link.href;
  }
  throw new AffiliateFailure("upstream");
}

async function requestShortLink(url: URL, signal: AbortSignal) {
  const validated = await Promise.race([
    assertSafeOutboundUrl(url.href),
    new Promise<never>((_, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    }),
  ]);
  return fetchPinnedHtml(validated.normalizedUrl, validated.resolvedIps, signal, {});
}

export async function resolveAffiliateProductUrl(
  provider: AffiliateProviderId,
  input: URL,
  request = requestShortLink,
) {
  let current = input;
  const signal = AbortSignal.timeout(5000);
  const visited = new Set<string>();
  while (isAffiliateShortUrl(provider, current)) {
    if (visited.size === 4 || visited.has(current.href))
      throw new AffiliateFailure("redirect_blocked");
    visited.add(current.href);
    let response: Response;
    try {
      response = await request(current, signal);
    } catch {
      throw new AffiliateFailure("redirect_blocked");
    }
    await response.body?.cancel().catch(() => undefined);
    if (response.status === 404 || response.status === 410)
      throw new AffiliateFailure("unavailable");
    const location = response.headers.get("location");
    if (![301, 302, 303, 307, 308].includes(response.status) || !location) {
      throw new AffiliateFailure("redirect_blocked");
    }
    let next: URL | null;
    try {
      next = parseAffiliateUrl(new URL(location, current).href);
    } catch {
      next = null;
    }
    if (!next || detectAffiliateProvider(next) !== provider)
      throw new AffiliateFailure("redirect_blocked");
    current = next;
  }
  if (!isAffiliateProductUrl(provider, current)) throw new AffiliateFailure("not_product");
  return current;
}

export const affiliateProviderRegistry = {
  shopee: { generate: generateShopeeLink },
  mercadolivre: { generate: parameterizeMercadoLivre },
};
