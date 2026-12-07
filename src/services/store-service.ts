/** Consulta de lojas visíveis no catálogo conectado. */
import type { Store } from "@/types";

import { liveStoreRowSchema, mapLiveStore } from "./live-catalog-mappers";
import { fetchPublicRows } from "./live-catalog-source";
import { getPublicFallbackStores } from "./public-catalog-fallback";
import { NotFoundError, ValidationError } from "./service-utils";

export interface StoreQuery {
  activeOnly?: boolean;
}
export interface StoreService {
  list(query?: StoreQuery): Promise<Store[]>;
  getById(id: string): Promise<Store>;
  findBySlug(slug: string): Promise<Store | null>;
}

async function loadStores(): Promise<Store[]> {
  const rows = await fetchPublicRows("stores", liveStoreRowSchema);
  return rows === null || rows.length === 0 ? getPublicFallbackStores() : rows.map(mapLiveStore);
}

export const storeService: StoreService = {
  async list({ activeOnly = false }: StoreQuery = {}) {
    const stores = await loadStores();
    return activeOnly ? stores.filter((store) => store.active) : stores;
  },
  async getById(id) {
    if (!id.trim()) throw new ValidationError("Id de loja obrigatório.");
    const store = (await loadStores()).find((item) => item.id === id);
    if (!store) throw new NotFoundError("Loja", id);
    return store;
  },
  async findBySlug(slug) {
    if (!slug.trim()) throw new ValidationError("Slug de loja obrigatório.");
    return (await loadStores()).find((item) => item.slug === slug) ?? null;
  },
};
