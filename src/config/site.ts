/** Empty in local development: links remain relative until the public origin is configured. */
export const SITE_URL =
  (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, "") ?? "";

/** Canonical production origin used for absolute SEO metadata, canonicals, OG and JSON-LD. */
export const CANONICAL_SITE_URL = SITE_URL.startsWith("https://")
  ? SITE_URL
  : "https://pescaoferta.com";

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
