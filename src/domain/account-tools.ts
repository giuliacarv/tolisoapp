import { z } from "zod";

import { getCouponStatus } from "@/domain/coupons/coupon-rules";
import { normalizeText } from "@/domain/products/filters";
import { getProductUnavailableReason } from "@/domain/products/product-rules";
import type { Coupon, Product } from "@/types";

export const MAX_PRICE_TARGETS = 50;
export const MAX_SAVED_COUPONS = 100;
export const MAX_CUSTOM_LISTS = 20;
export const MAX_PRODUCTS_PER_LIST = 100;
export const MAX_INTEREST_CATEGORIES = 24;

export const listNameSchema = z
  .string()
  .trim()
  .min(1, "Informe um nome para a lista.")
  .max(50, "Use no máximo 50 caracteres para o nome da lista.");

export const priceTargetValueSchema = z
  .number()
  .finite("Informe um valor válido.")
  .positive("O preço-alvo precisa ser maior que zero.")
  .max(1_000_000, "Informe um valor até R$ 1.000.000,00.");

export const priceTargetSchema = z.object({
  productId: z.string().trim().min(1).max(200),
  targetPrice: priceTargetValueSchema,
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const userCustomListSchema = z.object({
  id: z.string().trim().min(1).max(80),
  name: listNameSchema,
  productIds: z.array(z.string().trim().min(1).max(200)).max(MAX_PRODUCTS_PER_LIST),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

/**
 * Estado local por conta (armazenado no navegador do titular).
 * Contém apenas referências públicas (IDs de produto/cupom/categoria),
 * nomes de listas criados pelo titular e valores numéricos de meta de preço.
 * Nunca armazena saldo, créditos, senhas, códigos de cupom ou tokens.
 */
export const accountToolsStateSchema = z.object({
  version: z.literal(1),
  priceTargets: z.array(priceTargetSchema).max(MAX_PRICE_TARGETS),
  savedCouponIds: z.array(z.string().trim().min(1).max(200)).max(MAX_SAVED_COUPONS),
  customLists: z.array(userCustomListSchema).max(MAX_CUSTOM_LISTS),
  interestCategoryIds: z.array(z.string().trim().min(1).max(120)).max(MAX_INTEREST_CATEGORIES),
});

export type PriceTarget = z.infer<typeof priceTargetSchema>;
export type UserCustomList = z.infer<typeof userCustomListSchema>;
export type AccountToolsState = z.infer<typeof accountToolsStateSchema>;

export const EMPTY_ACCOUNT_TOOLS_STATE: AccountToolsState = {
  version: 1,
  priceTargets: [],
  savedCouponIds: [],
  customLists: [],
  interestCategoryIds: [],
};

/**
 * Interpreta entradas em reais digitadas em pt-BR ou formato decimal padrão:
 * "199,90" -> 199.9, "1.299,50" -> 1299.5, "R$ 89,90" -> 89.9, "150" -> 150.
 */
export function parseBRLInput(raw: string): number | null {
  const cleaned = raw.replace(/R\$/gi, "").replace(/\s+/g, "").trim();
  if (!cleaned) return null;

  let normalized = cleaned;
  if (cleaned.includes(",") && cleaned.includes(".")) {
    // Ex.: "1.299,90" -> "1299.90"
    normalized = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (cleaned.includes(",")) {
    // Ex.: "199,90" -> "199.90"
    normalized = cleaned.replace(",", ".");
  }

  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.round(parsed * 100) / 100;
}

export type PriceTargetEvaluation =
  | {
      readonly status: "reached";
      readonly currentPrice: number;
      readonly differenceBRL: number;
    }
  | {
      readonly status: "above";
      readonly currentPrice: number;
      readonly differenceBRL: number;
      readonly percentAbove: number;
    }
  | {
      readonly status: "unavailable";
      readonly reason: string;
    };

/**
 * Compara a meta de preço definida pelo titular com o preço atual publicado no catálogo.
 */
export function evaluatePriceTarget(
  target: PriceTarget,
  product: Product | undefined,
): PriceTargetEvaluation {
  if (!product) {
    return { status: "unavailable", reason: "Produto indisponível no catálogo atual." };
  }
  const unavailable = getProductUnavailableReason(product);
  if (unavailable) {
    return { status: "unavailable", reason: "Oferta indisponível ou expirada." };
  }
  if (product.priceMode === "free") {
    return { status: "reached", currentPrice: 0, differenceBRL: target.targetPrice };
  }
  if (product.currentPrice <= target.targetPrice) {
    return {
      status: "reached",
      currentPrice: product.currentPrice,
      differenceBRL: Math.round((target.targetPrice - product.currentPrice) * 100) / 100,
    };
  }
  const differenceBRL = Math.round((product.currentPrice - target.targetPrice) * 100) / 100;
  const percentAbove = Math.max(1, Math.round((differenceBRL / target.targetPrice) * 100));
  return {
    status: "above",
    currentPrice: product.currentPrice,
    differenceBRL,
    percentAbove,
  };
}

export function upsertPriceTargetInState(
  state: AccountToolsState,
  productId: string,
  targetPrice: number,
  nowIso: string = new Date().toISOString(),
): AccountToolsState {
  const rounded = Math.round(targetPrice * 100) / 100;
  const existing = state.priceTargets.find((item) => item.productId === productId);
  const rest = state.priceTargets.filter((item) => item.productId !== productId);
  const nextItem: PriceTarget = {
    productId,
    targetPrice: rounded,
    createdAt: existing?.createdAt ?? nowIso,
    updatedAt: nowIso,
  };
  return {
    ...state,
    priceTargets: [nextItem, ...rest].slice(0, MAX_PRICE_TARGETS),
  };
}

export function removePriceTargetFromState(
  state: AccountToolsState,
  productId: string,
): AccountToolsState {
  return {
    ...state,
    priceTargets: state.priceTargets.filter((item) => item.productId !== productId),
  };
}

export function toggleSavedCouponInState(
  state: AccountToolsState,
  couponId: string,
): { readonly next: AccountToolsState; readonly saved: boolean } {
  const exists = state.savedCouponIds.includes(couponId);
  const savedCouponIds = exists
    ? state.savedCouponIds.filter((id) => id !== couponId)
    : [couponId, ...state.savedCouponIds].slice(0, MAX_SAVED_COUPONS);
  return {
    next: { ...state, savedCouponIds },
    saved: !exists,
  };
}

export function createCustomListInState(
  state: AccountToolsState,
  rawName: string,
  id: string,
  nowIso: string = new Date().toISOString(),
):
  | { readonly ok: true; readonly next: AccountToolsState; readonly list: UserCustomList }
  | {
      readonly ok: false;
      readonly error: string;
    } {
  const parsed = listNameSchema.safeParse(rawName);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Nome inválido." };
  }
  if (state.customLists.length >= MAX_CUSTOM_LISTS) {
    return { ok: false, error: `Você atingiu o limite de ${MAX_CUSTOM_LISTS} listas.` };
  }
  const normalizedName = normalizeText(parsed.data);
  if (state.customLists.some((item) => normalizeText(item.name) === normalizedName)) {
    return { ok: false, error: "Já existe uma lista com esse nome." };
  }
  const list: UserCustomList = {
    id,
    name: parsed.data,
    productIds: [],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  return {
    ok: true,
    next: { ...state, customLists: [list, ...state.customLists] },
    list,
  };
}

export function renameCustomListInState(
  state: AccountToolsState,
  listId: string,
  rawName: string,
  nowIso: string = new Date().toISOString(),
):
  | { readonly ok: true; readonly next: AccountToolsState }
  | {
      readonly ok: false;
      readonly error: string;
    } {
  const parsed = listNameSchema.safeParse(rawName);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Nome inválido." };
  }
  const normalizedName = normalizeText(parsed.data);
  if (
    state.customLists.some(
      (item) => item.id !== listId && normalizeText(item.name) === normalizedName,
    )
  ) {
    return { ok: false, error: "Já existe outra lista com esse nome." };
  }
  return {
    ok: true,
    next: {
      ...state,
      customLists: state.customLists.map((item) =>
        item.id === listId ? { ...item, name: parsed.data, updatedAt: nowIso } : item,
      ),
    },
  };
}

export function deleteCustomListFromState(
  state: AccountToolsState,
  listId: string,
): AccountToolsState {
  return {
    ...state,
    customLists: state.customLists.filter((item) => item.id !== listId),
  };
}

export function toggleProductInCustomList(
  state: AccountToolsState,
  listId: string,
  productId: string,
  nowIso: string = new Date().toISOString(),
): { readonly next: AccountToolsState; readonly included: boolean } {
  let included = false;
  const customLists = state.customLists.map((list) => {
    if (list.id !== listId) return list;
    const exists = list.productIds.includes(productId);
    included = !exists;
    const productIds = exists
      ? list.productIds.filter((id) => id !== productId)
      : [productId, ...list.productIds].slice(0, MAX_PRODUCTS_PER_LIST);
    return { ...list, productIds, updatedAt: nowIso };
  });
  return { next: { ...state, customLists }, included };
}

export function toggleInterestCategoryInState(
  state: AccountToolsState,
  categoryId: string,
): AccountToolsState {
  const exists = state.interestCategoryIds.includes(categoryId);
  const interestCategoryIds = exists
    ? state.interestCategoryIds.filter((id) => id !== categoryId)
    : [...state.interestCategoryIds, categoryId].slice(0, MAX_INTEREST_CATEGORIES);
  return { ...state, interestCategoryIds };
}

export function filterSavedCoupons(
  coupons: readonly Coupon[],
  options: { readonly store?: string; readonly onlyValid?: boolean; readonly term?: string } = {},
  now: Date = new Date(),
): Coupon[] {
  const normalizedTerm = normalizeText(options.term ?? "");
  const storeFilter = options.store?.trim() ?? "";
  return coupons.filter((coupon) => {
    if (storeFilter && coupon.store !== storeFilter) return false;
    if (options.onlyValid && getCouponStatus(coupon, now) === "expired") return false;
    if (normalizedTerm) {
      const text = normalizeText(`${coupon.title} ${coupon.store} ${coupon.description}`);
      if (!text.includes(normalizedTerm)) return false;
    }
    return true;
  });
}
