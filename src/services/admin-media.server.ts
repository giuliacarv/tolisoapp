import { imageSize } from "image-size";
/**
 * VALIDAÇÃO SEGURA DE UPLOAD DE MÍDIA EDITORIAL (SERVER-ONLY)
 * ---------------------------------------------------------------------------
 * Valida magic bytes reais (JPEG, PNG, WebP), limite de tamanho (5 MiB),
 * rejeita SVG/HTML/executáveis e gera nomes de arquivo seguros.
 */

import { randomUUID } from "node:crypto";

export const MAX_MEDIA_BYTES = 5 * 1024 * 1024; // 5 MiB

export type AllowedImageMime = "image/jpeg" | "image/png" | "image/webp";

export type MediaValidationResult =
  | {
      readonly ok: true;
      readonly mimeType: AllowedImageMime;
      readonly byteSize: number;
      readonly generatedFileName: string;
      readonly dataUrl: string;
      readonly width: number;
      readonly height: number;
    }
  | {
      readonly ok: false;
      readonly message: string;
    };

export function detectImageMimeFromMagicBytes(bytes: Uint8Array): AllowedImageMime | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

const MIME_TO_EXT: Record<AllowedImageMime, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/**
 * Valida uma imagem enviada em base64 pelo editor administrativo.
 * Rejeita SVG, HTML, payloads > 5 MiB e assinaturas incompatíveis.
 */
export function validateUploadedImageBase64(input: {
  readonly base64Data: string;
  readonly declaredMimeType?: string;
}): MediaValidationResult {
  const cleaned = input.base64Data.replace(/^data:[^;]+;base64,/i, "").trim();
  if (!cleaned) {
    return { ok: false, message: "Arquivo de imagem vazio." };
  }

  if (input.declaredMimeType && /svg|html|xml|javascript/i.test(input.declaredMimeType)) {
    return {
      ok: false,
      message: "SVG e HTML não são permitidos. Envie apenas JPEG, PNG ou WebP.",
    };
  }

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned) || cleaned.length % 4 !== 0)
    return { ok: false, message: "Conteúdo base64 inválido." };
  let buffer: Buffer;
  try {
    buffer = Buffer.from(cleaned, "base64");
  } catch {
    return { ok: false, message: "Conteúdo base64 inválido." };
  }

  if (buffer.byteLength === 0) {
    return { ok: false, message: "Arquivo de imagem vazio." };
  }

  if (buffer.byteLength > MAX_MEDIA_BYTES) {
    return {
      ok: false,
      message: "A imagem excede o limite máximo de 5 MB. Reduza o tamanho antes de enviar.",
    };
  }

  const detectedMime = detectImageMimeFromMagicBytes(new Uint8Array(buffer));
  if (!detectedMime) {
    return {
      ok: false,
      message: "Formato não suportado ou arquivo corrompido. Use apenas JPEG, PNG ou WebP reais.",
    };
  }

  // Checagem extra contra prefixo textual suspeito
  const headText = buffer.subarray(0, 64).toString("utf8").toLowerCase();
  if (headText.includes("<svg") || headText.includes("<html") || headText.includes("<script")) {
    return { ok: false, message: "Conteúdo executável detectado e bloqueado." };
  }

  if (input.declaredMimeType && input.declaredMimeType !== detectedMime)
    return { ok: false, message: "O formato declarado não corresponde ao arquivo enviado." };
  let width: number, height: number;
  try {
    const dimensions = imageSize(buffer);
    width = dimensions.width;
    height = dimensions.height;
    if (!width || !height || width > 6000 || height > 6000 || width * height > 24_000_000)
      return { ok: false, message: "Imagem excede 6000px ou 24 megapixels. Reduza as dimensões." };
  } catch {
    return { ok: false, message: "Imagem truncada ou sem dimensões válidas." };
  }
  const ext = MIME_TO_EXT[detectedMime];
  const generatedFileName = `media-${randomUUID()}.${ext}`;
  const dataUrl = `data:${detectedMime};base64,${buffer.toString("base64")}`;

  return {
    ok: true,
    mimeType: detectedMime,
    byteSize: buffer.byteLength,
    generatedFileName,
    dataUrl,
    width,
    height,
  };
}
