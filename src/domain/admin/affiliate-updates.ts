import { z } from "zod";
import { providerForStore } from "./affiliates";
import type { AdminStoreRecord, OfferDraftRecord, PublishedOfferRecord } from "./types";

export const mercadoAffiliateUpdateSchema = z.discriminatedUnion("scope", [
  z.object({ scope: z.literal("all"), expectedConfigurationId: z.string().min(1).max(80) }),
  z.object({
    scope: z.literal("selected"),
    expectedConfigurationId: z.string().min(1).max(80),
    ids: z.array(z.string().min(1).max(140)).min(1).max(5000),
  }),
]);
export type MercadoAffiliateUpdate = z.infer<typeof mercadoAffiliateUpdateSchema>;

export function listMercadoAffiliateTargets({
  stores,
  drafts,
  publishedOffers,
}: {
  stores: readonly AdminStoreRecord[];
  drafts: readonly OfferDraftRecord[];
  publishedOffers: readonly PublishedOfferRecord[];
}) {
  const storesById = new Set(
    stores
      .filter((store) => store.active && providerForStore(store) === "mercadolivre")
      .map((store) => store.id),
  );
  const draftsByPublicId = new Map<string, OfferDraftRecord>();
  const targets: {
    key: string;
    name: string;
    draft?: OfferDraftRecord;
    offer?: PublishedOfferRecord;
  }[] = [];
  for (const draft of drafts) {
    if (draft.status === "archived") continue;
    if (draft.publicId) {
      if (!draftsByPublicId.has(draft.publicId)) draftsByPublicId.set(draft.publicId, draft);
    } else if (storesById.has(draft.payload.storeId)) {
      targets.push({ key: draft.id, name: draft.payload.name, draft });
    }
  }
  for (const offer of publishedOffers) {
    if (offer.archivedAt || offer.status === "archived") continue;
    const draft = draftsByPublicId.get(offer.id);
    const payload = draft?.payload ?? offer.payload;
    if (storesById.has(payload.storeId))
      targets.push({ key: offer.id, name: payload.name, draft, offer });
  }
  return targets;
}
