/** Empty in local development: links remain relative until the public origin is configured. */
export const SITE_URL =
  (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, "") ?? "";

/** Explicit allowlist of approved canonical production origins (HTTPS alone does not validate a host). */
export const ALLOWED_CANONICAL_ORIGINS = new Set<string>(["https://pescaoferta.com"]);

export const DEFAULT_CANONICAL_SITE_URL = "https://pescaoferta.com";

/** Resolves an approved canonical origin from explicit allowlist configuration, never from arbitrary hosts. */
export function resolveCanonicalSiteUrl(rawSiteUrl?: string | null): string {
  const candidate = rawSiteUrl?.trim().replace(/\/+$/, "");
  if (!candidate) return DEFAULT_CANONICAL_SITE_URL;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "https:" && ALLOWED_CANONICAL_ORIGINS.has(parsed.origin)) {
      return parsed.origin;
    }
  } catch {
    // Fall back to canonical default on malformed configuration.
  }
  return DEFAULT_CANONICAL_SITE_URL;
}

/** Canonical production origin used for absolute SEO metadata, canonicals, OG and JSON-LD. */
export const CANONICAL_SITE_URL = resolveCanonicalSiteUrl(SITE_URL);

/** Public brand name used in page titles and shared metadata (Manual de Identidade Verbal). */
export const SITE_NAME = "PescaOferta";
export const SITE_DOMAIN = "pescaoferta.com";
export const SITE_SLOGAN = "Desconto de verdade. Sem história de pescador.";
export const SITE_THEME_COLOR = "#0B6B3E";
export const SOCIAL_IMAGE_URL = `${CANONICAL_SITE_URL}/og-pescaoferta.jpg`;
export const SOCIAL_IMAGE_ALT =
  "PescaOferta — Desconto de verdade. Sem história de pescador. Ofertas, promoções e cupons online.";

const publicUrl = (value: string | undefined) =>
  value?.startsWith("https://") ? value : undefined;

/** Canais sociais: sem URL configurada, a conquista aparece como "em breve". */
export const WHATSAPP_GROUP_URL = publicUrl(
  import.meta.env.VITE_WHATSAPP_GROUP_URL as string | undefined,
);
export const INSTAGRAM_URL = publicUrl(import.meta.env.VITE_INSTAGRAM_URL as string | undefined);
