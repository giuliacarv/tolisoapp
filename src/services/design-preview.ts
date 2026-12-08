/**
 * Prévia visual do redesign. Só é carregada em desenvolvimento, com
 * VITE_DESIGN_PREVIEW=true, para comparar as telas com as referências e
 * exercitar o resgate. Nunca entra na build publicada: não é catálogo real.
 */

import { brand } from "@/components/brand/assets";
import type { Coupon, Product } from "@/types";

const HOUR = 60 * 60 * 1000;
const inHours = (hours: number) => new Date(Date.now() + hours * HOUR).toISOString();

type Seed = [
  id: string,
  name: string,
  store: string,
  categoryId: string,
  category: string,
  image: string,
  original: number,
  current: number,
  expiresInHours: number,
];

const SEEDS: Seed[] = [
  [
    "pre_1",
    "Fritadeira air fryer 4 L antiaderente",
    "Amazon",
    "cat_casa",
    "Casa e decoração",
    brand.prodAirfryer,
    549.99,
    289.9,
    6,
  ],
  [
    "pre_2",
    "Fone bluetooth over-ear com cancelamento de ruído",
    "Mercado Livre",
    "cat_eletronicos",
    "Eletrônicos",
    brand.prodFone,
    349,
    199,
    240,
  ],
  [
    "pre_3",
    "Teclado mecânico compacto 60%",
    "Magalu",
    "cat_informatica",
    "Informática",
    brand.prodTeclado,
    299.9,
    179.9,
    300,
  ],
  [
    "pre_4",
    "Tênis de corrida leve",
    "Shopee",
    "cat_moda",
    "Moda",
    brand.prodTenis,
    259.9,
    129.9,
    48,
  ],
  [
    "pre_5",
    "Sérum facial com vitamina C 30 ml",
    "Amazon",
    "cat_beleza",
    "Beleza e cuidados",
    brand.prodSerum,
    89.9,
    59.9,
    200,
  ],
];

export const previewProducts: Product[] = SEEDS.map(
  ([id, name, store, categoryId, category, image, original, current, expires]) => ({
    id,
    slug: id,
    name,
    description: name,
    image,
    category,
    categoryId,
    store,
    storeId: `str_${id}`,
    originalPrice: original,
    currentPrice: current,
    discountPercentage: Math.round((1 - current / original) * 100),
    destinationUrl: "https://example.com/",
    creditsRequired: 1,
    featured: true,
    verified: true,
    expiresAt: inHours(expires),
    publishedAt: inHours(-2),
  }),
);

function coupon(
  id: string,
  store: string,
  code: string,
  discountType: Coupon["discountType"],
  discountValue: number,
  minimumPurchase: number | null,
  description: string,
  expires: number,
  validated = true,
): Coupon {
  return {
    id,
    slug: id,
    store,
    storeId: `str_${id}`,
    title: description,
    description,
    code,
    discountType,
    discountValue,
    minimumPurchase,
    expiresAt: inHours(expires),
    validated,
    checkedAt: validated ? inHours(-2) : null,
    terms: description,
    destinationUrl: "https://example.com/",
    creditsRequired: 3,
  };
}

export const previewCoupons: Coupon[] = [
  coupon("cup_1", "Shopee", "LISO15", "percentage", 15, 80, "Primeira compra no app.", 168),
  coupon("cup_2", "Amazon", "GARIMPO30", "fixed", 30, 250, "Em eletrônicos selecionados.", 8),
  coupon("cup_3", "Magalu", "FRETELISO", "shipping", 0, 99, "Frete grátis.", 240),
  coupon("cup_4", "Mercado Livre", "BARATO10", "percentage", 10, null, "Em casa e cozinha.", 120),
];
