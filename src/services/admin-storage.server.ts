import { adminDatabaseClient } from "./admin-repository.server";
import type {
  AdminOperatorContext,
  CatalogMediaRecord,
  OfferDraftPayload,
} from "@/domain/admin/types";
import type { MediaValidationResult } from "./admin-media.server";

export async function storePrivateEditorialImage(
  id: string,
  image: Extract<MediaValidationResult, { ok: true }>,
  operator: AdminOperatorContext,
) {
  if (operator.mode === "local-sandbox") return { dataUrlOrPublicUrl: image.dataUrl };
  const objectPath = `${operator.userId}/${image.generatedFileName}`;
  const bytes = Buffer.from(image.dataUrl.split(",")[1], "base64");
  const { error } = await adminDatabaseClient()
    .storage.from("catalog-editorial")
    .upload(objectPath, bytes, { contentType: image.mimeType, upsert: false });
  if (error)
    throw new Error(
      "Não foi possível guardar a imagem privada. Verifique os buckets de db/admin-storage.sql.",
      { cause: error },
    );
  return { objectPath, dataUrlOrPublicUrl: `/api/admin-media/${id}` };
}

export async function publishDraftMedia(
  payload: OfferDraftPayload,
  media: readonly CatalogMediaRecord[],
  operator: AdminOperatorContext,
): Promise<OfferDraftPayload> {
  if (operator.mode === "local-sandbox") return structuredClone(payload);
  const client = adminDatabaseClient();
  const materialize = async (url: string): Promise<string> => {
    if (!url.startsWith("/api/admin-media/")) {
      if (!url.startsWith("https://"))
        throw new Error("Imagens públicas exigem URL HTTPS ou upload editorial autorizado.");
      return url;
    }
    const record = media.find((item) => item.dataUrlOrPublicUrl === url);
    if (!record?.objectPath || !payload.imageRightsConfirmed)
      throw new Error("Confirme o direito de uso das imagens desta oferta antes de publicar.");
    const downloaded = await client.storage.from("catalog-editorial").download(record.objectPath);
    if (downloaded.error || !downloaded.data)
      throw new Error("Não foi possível recuperar a imagem privada. A oferta não foi publicada.");
    const result = await client.storage
      .from("catalog-published")
      .upload(record.objectPath, downloaded.data, { contentType: record.mimeType, upsert: true });
    if (result.error)
      throw new Error("Não foi possível preparar a imagem pública. A oferta não foi publicada.");
    return client.storage.from("catalog-published").getPublicUrl(record.objectPath).data.publicUrl;
  };
  return {
    ...payload,
    imageUrl: await materialize(payload.imageUrl),
    gallery: await Promise.all(payload.gallery.map(materialize)),
  };
}
