/**
 * DETECTOR DETERMINÍSTICO DE DUPLICIDADES E REAPROVEITAMENTO DE PRODUTOS
 * ---------------------------------------------------------------------------
 * Prioriza chaves confiáveis (URL canônica e identificador externo da loja)
 * e sinaliza similaridade de título apenas como alerta humano — NUNCA mescla
 * registros automaticamente apenas por título.
 */

import type {
  CanonicalProductRecord,
  CaptureItemRecord,
  DuplicateMatch,
  OfferDraftRecord,
  PublishedOfferRecord,
} from "@/domain/admin/types";

const STOPWORDS = new Set([
  "de",
  "da",
  "do",
  "das",
  "dos",
  "para",
  "com",
  "sem",
  "por",
  "em",
  "no",
  "na",
  "nos",
  "nas",
  "e",
  "ou",
  "um",
  "uma",
  "the",
  "and",
  "for",
  "with",
  "oferta",
  "promocao",
]);

export function tokenizeNormalizedTitle(value: string): Set<string> {
  const tokens = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token));
  return new Set(tokens);
}

export function calculateTitleSimilarity(a: string, b: string): number {
  const setA = tokenizeNormalizedTitle(a);
  const setB = tokenizeNormalizedTitle(b);
  if (setA.size < 2 || setB.size < 2) return 0;

  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export interface DuplicateCandidateInput {
  readonly excludeId?: string;
  readonly title?: string;
  readonly canonicalUrl?: string | null;
  readonly storeId?: string | null;
  readonly externalId?: string | null;
}

export interface DuplicateSearchCorpus {
  readonly products: readonly CanonicalProductRecord[];
  readonly offers: readonly PublishedOfferRecord[];
  readonly drafts: readonly OfferDraftRecord[];
  readonly captures: readonly CaptureItemRecord[];
  readonly storeNames?: ReadonlyMap<string, string>;
}

export function detectDuplicates(
  candidate: DuplicateCandidateInput,
  corpus: DuplicateSearchCorpus,
): readonly DuplicateMatch[] {
  const matches: DuplicateMatch[] = [];
  const seen = new Set<string>();
  const normUrl = candidate.canonicalUrl?.trim().toLowerCase() || null;
  const extId = candidate.externalId?.trim().toUpperCase() || null;
  const title = candidate.title?.trim() || "";

  const pushMatch = (match: DuplicateMatch) => {
    const key = `${match.entityKind}:${match.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    matches.push(match);
  };

  // 1. Ofertas publicadas/pausadas
  for (const offer of corpus.offers) {
    if (offer.id === candidate.excludeId) continue;
    const offerUrl = (
      offer.payload.canonicalUrl ||
      offer.payload.destinationUrl ||
      ""
    ).toLowerCase();
    const offerExt = offer.payload.externalId?.trim().toUpperCase() || null;
    const storeName = corpus.storeNames?.get(offer.payload.storeId);

    if (normUrl && offerUrl && offerUrl === normUrl) {
      pushMatch({
        entityKind: "offer",
        id: offer.id,
        title: offer.payload.name,
        storeId: offer.payload.storeId,
        storeName,
        canonicalUrl: offer.payload.canonicalUrl || offer.payload.destinationUrl,
        externalId: offer.payload.externalId || undefined,
        currentPrice: offer.payload.currentPrice,
        status: offer.status,
        reason: "exact_url",
        reasonLabel: "Mesma URL canônica já cadastrada em oferta",
      });
      continue;
    }

    if (
      extId &&
      offerExt &&
      extId === offerExt &&
      (!candidate.storeId || candidate.storeId === offer.payload.storeId)
    ) {
      pushMatch({
        entityKind: "offer",
        id: offer.id,
        title: offer.payload.name,
        storeId: offer.payload.storeId,
        storeName,
        canonicalUrl: offer.payload.canonicalUrl || offer.payload.destinationUrl,
        externalId: offer.payload.externalId,
        currentPrice: offer.payload.currentPrice,
        status: offer.status,
        reason: "exact_external_id",
        reasonLabel: `Mesmo identificador externo (${extId})`,
      });
      continue;
    }

    if (title && calculateTitleSimilarity(title, offer.payload.name) >= 0.65) {
      pushMatch({
        entityKind: "offer",
        id: offer.id,
        title: offer.payload.name,
        storeId: offer.payload.storeId,
        storeName,
        currentPrice: offer.payload.currentPrice,
        status: offer.status,
        reason: "similar_title",
        reasonLabel: "Título semelhante — verifique se é o mesmo produto ou outra variante/loja",
      });
    }
  }

  // 2. Rascunhos ativos
  for (const draft of corpus.drafts) {
    if (draft.id === candidate.excludeId || draft.status === "archived") continue;
    const draftUrl = (
      draft.payload.canonicalUrl ||
      draft.payload.destinationUrl ||
      ""
    ).toLowerCase();
    const draftExt = draft.payload.externalId?.trim().toUpperCase() || null;
    const storeName = corpus.storeNames?.get(draft.payload.storeId);

    if (normUrl && draftUrl && draftUrl === normUrl) {
      pushMatch({
        entityKind: "draft",
        id: draft.id,
        title: draft.payload.name || "Rascunho sem título",
        storeId: draft.payload.storeId,
        storeName,
        canonicalUrl: draft.payload.canonicalUrl || draft.payload.destinationUrl,
        currentPrice: draft.payload.currentPrice,
        status: draft.status,
        reason: "exact_url",
        reasonLabel: "Já existe rascunho ativo para esta URL",
      });
      continue;
    }

    if (extId && draftExt && extId === draftExt) {
      pushMatch({
        entityKind: "draft",
        id: draft.id,
        title: draft.payload.name || "Rascunho sem título",
        storeId: draft.payload.storeId,
        storeName,
        externalId: draft.payload.externalId,
        currentPrice: draft.payload.currentPrice,
        status: draft.status,
        reason: "exact_external_id",
        reasonLabel: `Rascunho existente com identificador ${extId}`,
      });
      continue;
    }

    if (
      title &&
      draft.payload.name &&
      calculateTitleSimilarity(title, draft.payload.name) >= 0.68
    ) {
      pushMatch({
        entityKind: "draft",
        id: draft.id,
        title: draft.payload.name,
        storeId: draft.payload.storeId,
        storeName,
        currentPrice: draft.payload.currentPrice,
        status: draft.status,
        reason: "similar_title",
        reasonLabel: "Rascunho com título parecido — confirme antes de duplicar",
      });
    }
  }

  // 3. Produtos canônicos reutilizáveis
  for (const prod of corpus.products) {
    if (prod.id === candidate.excludeId) continue;
    if (title && calculateTitleSimilarity(title, prod.canonicalName) >= 0.6) {
      pushMatch({
        entityKind: "product",
        id: prod.id,
        title: prod.canonicalName,
        reason: "similar_title",
        reasonLabel: "Produto base existente — você pode vincular e reaproveitar os dados fixos",
      });
    }
  }

  // 4. Outros itens ativos na fila de captura
  for (const item of corpus.captures) {
    if (
      item.id === candidate.excludeId ||
      item.status === "discarded" ||
      item.status === "promoted"
    )
      continue;
    if (normUrl && item.canonicalUrl && item.canonicalUrl.toLowerCase() === normUrl) {
      pushMatch({
        entityKind: "capture",
        id: item.id,
        title: item.titleHint,
        storeId: item.detectedStoreId ?? undefined,
        storeName: item.detectedStoreName ?? undefined,
        canonicalUrl: item.canonicalUrl,
        status: item.status,
        reason: "exact_url",
        reasonLabel: "Esta URL já está na fila de captura",
      });
    }
  }

  // Ordena por confiança determinística: exact_url -> exact_external_id -> similar_title
  const priority = { exact_url: 0, exact_external_id: 1, similar_title: 2 } as const;
  return matches.sort((a, b) => priority[a.reason] - priority[b.reason]).slice(0, 6);
}
