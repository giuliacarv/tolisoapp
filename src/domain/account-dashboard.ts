import { normalizeText } from "@/domain/products/filters";
import type { Product } from "@/types";

export type ActiveAccountSectionId =
  | "visao-geral"
  | "favoritos"
  | "historico"
  | "alertas"
  | "cupons"
  | "listas"
  | "perfil"
  | "privacidade";

export type PlannedAccountSectionId = "clube" | "indicacoes";

export type AccountSectionId = ActiveAccountSectionId | PlannedAccountSectionId;

export type SavedSortOrder = "recent" | "lowest_price" | "highest_discount";

export interface AccountSectionDefinition {
  readonly id: AccountSectionId;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly status: "active" | "planned";
}

export const ACCOUNT_SECTIONS: readonly AccountSectionDefinition[] = [
  {
    id: "visao-geral",
    label: "Visão geral",
    shortLabel: "Início",
    description: "Resumo do seu espaço, atalhos rápidos e próximos recursos do Clube.",
    status: "active",
  },
  {
    id: "favoritos",
    label: "Achados guardados",
    shortLabel: "Favoritos",
    description: "Os produtos salvos na sua conta para rever quando fizer sentido.",
    status: "active",
  },
  {
    id: "historico",
    label: "Vistos recentemente",
    shortLabel: "Histórico",
    description: "Aquele achado que você viu e quase deixou escapar (até 12 itens).",
    status: "active",
  },
  {
    id: "alertas",
    label: "Metas de preço",
    shortLabel: "Metas",
    description: "Defina seu preço-alvo e compare automaticamente com o catálogo atual.",
    status: "active",
  },
  {
    id: "cupons",
    label: "Cupons salvos",
    shortLabel: "Cupons",
    description: "Guarde cupons do catálogo para consultar antes de fechar o carrinho.",
    status: "active",
  },
  {
    id: "listas",
    label: "Listas e interesses",
    shortLabel: "Listas",
    description: "Organize achados em coleções próprias e escolha suas categorias preferidas.",
    status: "active",
  },
  {
    id: "perfil",
    label: "Perfil e segurança",
    shortLabel: "Perfil",
    description: "Seus dados, troca de e-mail, sessões ativas e exportação dos seus dados.",
    status: "active",
  },
  {
    id: "privacidade",
    label: "Privacidade e cookies",
    shortLabel: "Privacidade",
    description: "Suas preferências de cookies neste dispositivo e documentos legais.",
    status: "active",
  },
  {
    id: "clube",
    label: "Carteira e check-in",
    shortLabel: "Carteira",
    description: "Acompanhe créditos, check-in e benefícios quando o Clube estiver ativo.",
    status: "planned",
  },
  {
    id: "indicacoes",
    label: "Indicações",
    shortLabel: "Indicações",
    description: "Compartilhe o Tô Liso agora e acompanhe o futuro programa de convites.",
    status: "planned",
  },
] as const;

export const ACTIVE_ACCOUNT_SECTIONS = ACCOUNT_SECTIONS.filter(
  (section) => section.status === "active",
);

export const PLANNED_ACCOUNT_SECTIONS = ACCOUNT_SECTIONS.filter(
  (section) => section.status === "planned",
);

const VALID_SECTION_IDS = new Set<string>(ACCOUNT_SECTIONS.map((section) => section.id));

/**
 * Converte hash ou parâmetro de seção em um identificador seguro da área da conta.
 * Qualquer valor desconhecido cai em "visao-geral".
 */
export function parseAccountSection(raw: string | null | undefined): AccountSectionId {
  if (!raw) return "visao-geral";
  const cleaned = raw.trim().replace(/^#/, "").toLowerCase();
  if (VALID_SECTION_IDS.has(cleaned)) return cleaned as AccountSectionId;
  return "visao-geral";
}

/**
 * Extrai até duas iniciais para o avatar do titular (sem depender de imagem externa).
 */
export function getAccountInitials(name: string | null | undefined, email?: string | null): string {
  const parts = (name ?? "")
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);

  if (parts.length >= 2) {
    return `${firstGrapheme(parts[0])}${firstGrapheme(parts[parts.length - 1])}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  const emailHandle = (email ?? "").trim().split("@")[0] ?? "";
  if (emailHandle.length > 0) {
    return firstGrapheme(emailHandle).toUpperCase();
  }
  return "TL";
}

/** Extrai o primeiro nome do titular para saudação cordial e direta. */
export function getFirstName(name: string | null | undefined): string {
  const trimmed = (name ?? "").trim();
  if (!trimmed) return "";
  return trimmed.split(/\s+/)[0] ?? "";
}

function firstGrapheme(value: string): string {
  return Array.from(value)[0] ?? "";
}

/**
 * Conta quantos identificadores locais do navegador ainda não estão presentes na conta.
 * Ignora duplicidades e strings vazias.
 */
export function countPendingLocalImports(
  localIds: readonly string[],
  accountIds: readonly string[],
): number {
  if (localIds.length === 0) return 0;
  const existing = new Set(accountIds);
  const uniquePending = new Set<string>();
  for (const id of localIds) {
    const trimmed = id.trim();
    if (trimmed && !existing.has(trimmed)) {
      uniquePending.add(trimmed);
    }
  }
  return uniquePending.size;
}

export interface SavedProductEntry {
  readonly id: string;
  readonly product: Product | undefined;
}

/**
 * Filtra (sem diferenciar acentos/caixa) e ordena os itens salvos da conta.
 * Quando não há termo de busca, preserva referências indisponíveis para que o
 * titular ainda possa removê-las da própria lista.
 */
export function filterAndSortSavedProducts(
  ids: readonly string[],
  productsById: ReadonlyMap<string, Product>,
  options: { readonly term?: string; readonly sort?: SavedSortOrder } = {},
): SavedProductEntry[] {
  const normalizedTerm = normalizeText(options.term ?? "");
  const sort = options.sort ?? "recent";

  const entries: SavedProductEntry[] = ids.map((id) => ({
    id,
    product: productsById.get(id),
  }));

  const filtered = normalizedTerm
    ? entries.filter(({ product }) => {
        if (!product) return false;
        const searchable = normalizeText(
          `${product.name} ${product.store} ${product.category} ${product.description}`,
        );
        return searchable.includes(normalizedTerm);
      })
    : entries;

  if (sort === "recent") return filtered;

  return [...filtered].sort((a, b) => {
    // Itens indisponíveis ficam no final da ordenação numérica.
    if (!a.product && !b.product) return 0;
    if (!a.product) return 1;
    if (!b.product) return -1;

    if (sort === "lowest_price") {
      return a.product.currentPrice - b.product.currentPrice;
    }
    return b.product.discountPercentage - a.product.discountPercentage;
  });
}
