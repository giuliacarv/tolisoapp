/** Empty in local development: links remain relative until the public origin is configured. */
export const SITE_URL =
  (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, "") ?? "";

/** Public brand name used in page titles and shared metadata. */
export const SITE_NAME = "Tô Liso";
