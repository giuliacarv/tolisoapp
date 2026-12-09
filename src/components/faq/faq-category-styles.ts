import {
  Coins,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Ticket,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import type { FaqCategory, FaqCategoryAccent } from "@/data/faq";

export const FAQ_CATEGORY_ICON: Record<FaqCategory, LucideIcon> = {
  Ofertas: Tag,
  Cupons: Ticket,
  Créditos: Coins,
  Conta: UserRound,
  "Compras nas lojas": ShoppingBag,
  "Privacidade e segurança": ShieldCheck,
};

/** Classes de cor Feira Festa com contraste WCAG AA garantido (>= 4.5:1). */
export const FAQ_ACCENT_BADGE: Record<FaqCategoryAccent, string> = {
  pop: "bg-[var(--pop)] text-[var(--on-pop)]",
  candy: "bg-[var(--candy)] text-[var(--on-candy)]",
  sky: "bg-[var(--sky)] text-[var(--on-sky)]",
  tint: "bg-[var(--tint)] text-[var(--ink)]",
  brand: "bg-[var(--brand)] text-[var(--on-brand)]",
  grape: "bg-[var(--grape)] text-[var(--on-grape)]",
};
