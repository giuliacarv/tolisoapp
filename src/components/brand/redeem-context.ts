import { createContext, useContext } from "react";

import type { Coupon, Product } from "@/types";

export interface RedeemActions {
  /** Convite de cadastro: só abre por ação da pessoa. */
  openSignUp: () => void;
  redeemProduct: (product: Product) => void;
  redeemCoupon: (coupon: Coupon) => void;
}

export const RedeemContext = createContext<RedeemActions | null>(null);

export function useRedeem(): RedeemActions {
  const value = useContext(RedeemContext);
  if (!value) throw new Error("useRedeem precisa do RedeemProvider.");
  return value;
}
