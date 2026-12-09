/**
 * CONTRATOS DE DOMÍNIO DO BLOG — MANUAL DO LISO
 * ---------------------------------------------------------------------------
 * Tipos puros e serializáveis compartilhados entre domínio, servidor, admin
 * e vitrine pública. Sem dependência React ou dados fictícios.
 */

export const BLOG_CATEGORIES = [
  {
    id: "comprar-melhor",
    label: "Comprar melhor",
    description: "Critérios práticos para avaliar preço, qualidade e condição antes de comprar.",
    badgeTone: "sky",
  },
  {
    id: "cupons-e-descontos",
    label: "Cupons e descontos",
    description: "Regras de uso, validade e como conferir se o desconto vale na prática.",
    badgeTone: "candy",
  },
  {
    id: "economia-no-dia-a-dia",
    label: "Economia no dia a dia",
    description: "Escolhas simples de orçamento, parcelamento e frete que protegem seu bolso.",
    badgeTone: "pop",
  },
  {
    id: "seguranca-nas-compras",
    label: "Segurança nas compras",
    description: "Como conferir loja, vendedor, links e condições para escapar de ciladas.",
    badgeTone: "tint",
  },
] as const;

export type BlogCategoryId = (typeof BLOG_CATEGORIES)[number]["id"];
export type BlogCategoryBadgeTone = (typeof BLOG_CATEGORIES)[number]["badgeTone"];

export const BLOG_CATEGORY_IDS: readonly BlogCategoryId[] = BLOG_CATEGORIES.map((c) => c.id);

export const BLOG_CATEGORY_BY_ID: Readonly<
  Record<BlogCategoryId, (typeof BLOG_CATEGORIES)[number]>
> = Object.fromEntries(BLOG_CATEGORIES.map((item) => [item.id, item])) as Record<
  BlogCategoryId,
  (typeof BLOG_CATEGORIES)[number]
>;

export type BlogPostStatus = "draft" | "published" | "archived";

export interface AdminBlogPostRecord {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly excerpt: string;
  readonly contentMarkdown: string;
  readonly category: BlogCategoryId;
  readonly tags: readonly string[];
  readonly coverImageUrl: string;
  readonly coverImageAlt: string;
  readonly authorName: string;
  readonly seoTitle: string;
  readonly seoDescription: string;
  readonly featured: boolean;
  readonly status: BlogPostStatus;
  readonly version: number;
  readonly readingTimeMinutes: number;
  readonly publishedAt: string | null;
  readonly archivedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly createdBy: string;
  readonly updatedBy: string;
}

export interface PublicBlogPost {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly excerpt: string;
  readonly contentMarkdown: string;
  readonly category: BlogCategoryId;
  readonly categoryLabel: string;
  readonly tags: readonly string[];
  readonly coverImageUrl: string | null;
  readonly coverImageAlt: string;
  readonly authorName: string;
  readonly seoTitle: string | null;
  readonly seoDescription: string | null;
  readonly featured: boolean;
  readonly readingTimeMinutes: number;
  readonly publishedAt: string;
  readonly updatedAt: string;
}

export type BlogSortId = "recent" | "oldest" | "reading_time";

export interface BlogFilterState {
  readonly term: string;
  readonly category: BlogCategoryId | "all";
  readonly tag: string | null;
  readonly sort: BlogSortId;
}

export interface BlogHeadingItem {
  readonly id: string;
  readonly text: string;
  readonly level: 2 | 3;
}
