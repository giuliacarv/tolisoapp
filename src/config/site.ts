/** Empty in local development: links remain relative until the public origin is configured. */
export const SITE_URL =
  (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, "") ?? "";

/** Public brand name used in page titles and shared metadata. */
export const SITE_NAME = "pescapromo.com";

const publicUrl = (value: string | undefined) =>
  value?.startsWith("https://") ? value : undefined;

/** Canais sociais: sem URL configurada, a conquista aparece como "em breve". */
export const WHATSAPP_GROUP_URL = publicUrl(
  import.meta.env.VITE_WHATSAPP_GROUP_URL as string | undefined,
);
export const INSTAGRAM_URL = publicUrl(import.meta.env.VITE_INSTAGRAM_URL as string | undefined);
