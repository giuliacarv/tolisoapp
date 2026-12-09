/**
 * TIPOS DE DOMÍNIO — CATÁLOGO
 * ---------------------------------------------------------------------------
 * Contratos estáveis entre a interface e a camada de serviços.
 *
 * Estes tipos são os contratos internos entre UI e serviços. Os serviços
 * convertem os registros atuais do Supabase (`stores`, `categories`,
 * `products`, `coupons`) para este formato; os campos derivados e os mocks de
 * demonstração seguem o mesmo contrato.
 *
 * Regra: todo campo aqui deve ser serializável (JSON), portanto nada de
 * componentes React, funções ou instâncias de classe.
 */

/** Loja ou marketplace cadastrado na tabela `stores`. */
export interface Store {
  id: string;
  slug: string;
  name: string;
  /** Caminho da marca-texto genérica criada para esta demonstração. */
  logoSrc: string;
  logoAlt: string;
  /** Destino do logotipo. Placeholder seguro nesta etapa. */
  link?: string;
  active: boolean;
}

/**
 * Nome do ícone da categoria.
 * Guardamos a *chave* (string serializável) em vez do componente React, para
 * que o mesmo dado possa vir do banco sem adaptação.
 */
export type CategoryIconName = "smartphone" | "home" | "sparkles" | "shirt" | "laptop" | "watch";

/** Categoria de navegação da tabela `categories`. */
export interface Category {
  id: string;
  slug: string;
  label: string;
  description: string;
  iconName: CategoryIconName;
  /** Contagem de produtos; valores de mocks são ilustrativos e devem ser rotulados. */
  offerCount: number;
}

/** Produto publicado na tabela `products` ou item demonstrativo. */
export interface Product {
  id: string;
  /** Set only by the existing public fallback; these IDs cannot be saved to the account table. */
  symbolicFallback?: boolean;
  slug: string;
  name: string;
  description: string;
  /** URL da imagem; os mocks usam assets locais e o catálogo usa image_url. */
  image: string;
  /** Rótulo da categoria (denormalizado para busca/exibição). */
  category: string;
  /** FK para `categories.id`. */
  categoryId: string;
  /** Rótulo da loja (denormalizado para busca/exibição). */
  store: string;
  /** FK para `stores.id`. */
  storeId: string;
  /** Valores em BRL (number), formatados na UI via `formatBRL`. */
  originalPrice: number;
  currentPrice: number;
  reviewUntil?: string;
  priceMode?: "paid" | "free";
  productType?: "physical" | "digital" | "subscription" | "free";
  freeOfferKind?: string;
  discountPercentage: number;
  /** URL direta da página do produto na loja, presente no catálogo real. */
  destinationUrl?: string;
  /** Link comissionado opcional; só existe quando a oferta usa afiliação. */
  affiliateUrl?: string;
  creditsRequired: number;
  featured: boolean;
  verified: boolean;
  /** ISO 8601 — data real da última conferência humana (`products.verified_at`), quando existir. */
  verifiedAt?: string;
  /** ISO 8601. */
  expiresAt: string;
  /** ISO 8601 — data de publicação da oferta. */
  publishedAt: string;
  /** Disponibilidade informada no catálogo. Ausente = disponível. */
  available?: boolean;
  /**
   * Imagens adicionais da oferta. Ausente ou com um único item = sem
   * miniaturas na página de detalhe.
   */
  gallery?: string[];
  /** Características objetivas do produto (bullets curtos). */
  highlights?: string[];
  /** Condições publicadas junto à oferta. */
  terms?: string;
  /** ISO 8601 — última atualização de preço/condições. */
  updatedAt?: string;
}

export type CouponDiscountType = "percentage" | "fixed" | "shipping" | "special";

/** Estados possíveis exibidos no card de cupom. */
export type CouponStatus = "validated" | "pending" | "expired";

/** Cupom publicado na tabela `coupons` ou item demonstrativo. */
export interface Coupon {
  id: string;
  /** Identificador legível usado na rota /cupons/:slug. */
  slug: string;
  store: string;
  storeId: string;
  title: string;
  description: string;
  /** Código FICTÍCIO — nunca exibido por inteiro antes do resgate autenticado. */
  code: string;
  discountType: CouponDiscountType;
  /** Percentual (0-100), valor em BRL, ou 0 para frete grátis/benefício especial. */
  discountValue: number;
  /** Compra mínima em BRL; null quando não há exigência. */
  minimumPurchase: number | null;
  /** ISO 8601 — validade informada pela loja. */
  expiresAt: string;
  validated: boolean;
  /** ISO 8601 da última verificação; null quando nunca verificado. */
  checkedAt: string | null;
  terms: string;
  /** URL direta para consultar as condições do cupom na loja. */
  destinationUrl?: string;
  creditsRequired: number;
  /** Produtos ou categorias elegíveis informados pela loja. */
  eligibleItems?: string[];
}
