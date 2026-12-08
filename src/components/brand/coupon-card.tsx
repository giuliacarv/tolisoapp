import { Link } from "@tanstack/react-router";
import { Check, Clock, Heart, Lock, Ticket } from "lucide-react";

import { getCouponStatus } from "@/domain/coupons/coupon-rules";
import { useAccount } from "@/hooks/use-account";
import { useAccountTools } from "@/hooks/use-account-tools";
import { useWallet } from "@/hooks/use-wallet";
import { checkedLabel, endingLabel } from "@/lib/relative-date";
import type { Coupon } from "@/types";

import { couponValue } from "./coupon-value";
import { Cost, StoreLogo } from "./parts";
import { useRedeem } from "./redeem-context";

/** Cupom (.cp2). O código só aparece depois do resgate. */
export function CouponCard({ coupon }: { coupon: Coupon }) {
  const status = getCouponStatus(coupon);
  const account = useAccount();
  const tools = useAccountTools(account.data?.user?.id);
  const wallet = useWallet();
  const { redeemCoupon, openSignUp } = useRedeem();
  const redeemed =
    wallet.preview(`coupon:${coupon.id}`, coupon.creditsRequired).status === "already";
  const saved = tools.state.savedCouponIds.includes(coupon.id);
  const expired = status === "expired";
  const checked =
    status === "validated" && coupon.checkedAt ? checkedLabel(coupon.checkedAt) : null;
  const ending = expired ? null : endingLabel(coupon.expiresAt);
  const until = new Date(coupon.expiresAt);
  const saveLabel = saved
    ? `Remover ${coupon.title} do carrinho`
    : `Adicionar ${coupon.title} ao carrinho`;

  return (
    <article className="cp2 h-full" aria-disabled={expired || undefined}>
      <div className="cp2__top">
        <StoreLogo store={coupon.store} className="cp2__logo" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h3 className="m-0">
            <Link
              to="/cupons/$slug"
              params={{ slug: coupon.slug }}
              className="cp2__val text-inherit no-underline"
            >
              {couponValue(coupon)}
              <span className="sr-only"> — {coupon.title}</span>
            </Link>
          </h3>
          <span className="cp2__rules">{coupon.description}</span>
          <div className="cp2__meta">
            {status === "validated" ? (
              <span className="cp2__tag cp2__tag--ok">
                <Check className="size-3" aria-hidden /> Validado{checked ? ` ${checked}` : ""}
              </span>
            ) : (
              <span className="cp2__tag">{expired ? "Expirado" : "Validação pendente"}</span>
            )}
            {ending === "Termina hoje" ? (
              <span className="cp2__tag cp2__tag--warn">
                <Clock className="size-3" aria-hidden /> {ending}
              </span>
            ) : Number.isNaN(until.getTime()) ? null : (
              <span className="cp2__tag">
                {expired ? "Venceu em" : "Vale até"}{" "}
                {until.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="cp2__cut" />
      <div className="cp2__bottom">
        {redeemed ? (
          <span className="cp2__code select-all">
            <Ticket className="size-4 shrink-0" aria-hidden />
            {coupon.code || "Desconto na loja"}
          </span>
        ) : (
          <span className="cp2__code" aria-label="Código revelado após o resgate" role="img">
            <Lock className="size-4 shrink-0" aria-hidden />
            <span aria-hidden="true">••••••••</span>
          </span>
        )}
        <button
          type="button"
          className="icon-btn aria-pressed:!bg-[var(--ink)] aria-pressed:!text-[var(--pop)]"
          aria-pressed={saved}
          aria-label={saveLabel}
          onClick={() => (account.data?.user ? tools.toggleSavedCoupon(coupon.id) : openSignUp())}
        >
          <Heart className="size-5" fill={saved ? "currentColor" : "none"} aria-hidden />
        </button>
      </div>
      <div className="px-3 pb-3">
        {expired ? (
          <button
            type="button"
            disabled
            className="btn-res w-full !cursor-not-allowed !bg-[var(--tint)] !text-[var(--ink-soft)]"
          >
            Cupom expirado
          </button>
        ) : (
          <button type="button" className="btn-res w-full" onClick={() => redeemCoupon(coupon)}>
            {redeemed ? "Ver cupom" : "Resgatar cupom"}
            {redeemed ? null : <Cost value={coupon.creditsRequired} />}
          </button>
        )}
      </div>
    </article>
  );
}
