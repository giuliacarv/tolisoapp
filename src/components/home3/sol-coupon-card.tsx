import { Link } from "@tanstack/react-router";
import {
  BadgeCheck,
  CalendarClock,
  CalendarX2,
  Clock3,
  Coins,
  ShieldAlert,
  Ticket,
} from "lucide-react";

import {
  COUPON_REDEMPTION_COST,
  formatDiscountLabel,
  getCouponStatus,
  maskCouponCode,
} from "@/domain/coupons/coupon-rules";
import { formatBRL, formatDateBR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { hasLiveCatalog } from "@/services/live-catalog-source";
import type { Coupon, CouponStatus } from "@/types";

export interface SolCouponCardProps {
  coupon: Coupon;
  onRedeem: (coupon: Coupon) => void;
}

const STATUS_META: Record<
  CouponStatus,
  { label: string; className: string; icon: typeof BadgeCheck }
> = {
  validated: {
    label: "Validado",
    className: "bg-saving/10 text-saving",
    icon: BadgeCheck,
  },
  pending: {
    label: "Validação pendente",
    className: "bg-amber/15 text-foreground",
    icon: Clock3,
  },
  expired: {
    label: "Expirado",
    className: "bg-secondary text-muted-foreground",
    icon: CalendarX2,
  },
};

/**
 * Cartão de cupom no tema Solaris (`sol-ticket`), alinhado aos cupons da home
 * principal com suporte completo a detalhes, condições e simulação.
 */
export function SolCouponCard({ coupon, onRedeem }: SolCouponCardProps) {
  const live = hasLiveCatalog();
  const status = getCouponStatus(coupon);
  const isExpired = status === "expired";
  const meta = STATUS_META[status];
  const StatusIcon = meta.icon;

  return (
    <article
      aria-disabled={isExpired || undefined}
      className={cn(
        "sol-ticket flex h-full flex-col gap-4 p-6 transition-[transform,box-shadow] duration-300",
        !isExpired && "sol-card-hover",
        isExpired && "opacity-65 saturate-50",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
          {coupon.store}
        </span>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold",
            meta.className,
          )}
        >
          <StatusIcon className="size-3.5 shrink-0" strokeWidth={2.2} aria-hidden />
          {live ? meta.label : isExpired ? "Exemplo expirado" : "Exemplo fictício"}
        </span>
      </div>

      <div>
        <p className="text-3xl font-extrabold tracking-[-0.04em] text-primary">
          {formatDiscountLabel(coupon)}
        </p>
        <h3 className="mt-2 text-base font-extrabold leading-snug text-foreground">
          <Link
            to="/cupons/$slug"
            params={{ slug: coupon.slug }}
            className="-my-1 inline-flex min-h-11 items-center rounded-lg py-1 transition-colors hover:text-primary"
          >
            {coupon.title}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {coupon.description}
        </p>
      </div>

      <div
        className="flex items-center gap-2 rounded-2xl border border-dashed border-border bg-secondary px-4 py-3"
        aria-label={
          live ? "Código não disponível no catálogo público" : "Código do cupom parcialmente oculto"
        }
      >
        <Ticket className="size-4 shrink-0 text-primary" strokeWidth={2.2} aria-hidden />
        <span className="truncate font-mono text-sm font-bold tracking-[0.14em] text-foreground">
          {live ? "Consulte as condições na loja" : maskCouponCode(coupon.code)}
        </span>
        <span className="ml-auto shrink-0 text-[0.7rem] font-semibold text-muted-foreground">
          {live ? "Sem código" : "Oculto"}
        </span>
      </div>

      <dl className="mt-auto space-y-1.5 border-t border-dashed border-border pt-4 text-xs text-muted-foreground">
        <div className="flex items-center justify-between gap-3">
          <dt>Compra mínima</dt>
          <dd className="font-semibold text-foreground">
            {coupon.minimumPurchase === null
              ? "Sem valor mínimo"
              : formatBRL(coupon.minimumPurchase)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="inline-flex items-center gap-1.5">
            <CalendarClock className="size-3.5 shrink-0 text-primary" strokeWidth={2} aria-hidden />
            {live ? "Validade" : "Data ilustrativa"}
          </dt>
          <dd className="font-semibold text-foreground">{formatDateBR(coupon.expiresAt)}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt>Última verificação</dt>
          <dd className="font-semibold text-foreground">
            {coupon.checkedAt ? formatDateBR(coupon.checkedAt) : "Ainda não verificado"}
          </dd>
        </div>
      </dl>

      {!live ? (
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-bold text-foreground">
          <Coins className="size-3.5 shrink-0 text-primary" strokeWidth={2.2} aria-hidden />
          {COUPON_REDEMPTION_COST} créditos demonstrativos
        </span>
      ) : null}

      {isExpired ? (
        <button
          type="button"
          disabled
          aria-label={`${live ? "Cupom expirado" : "Exemplo expirado"}: ${coupon.title} da loja ${coupon.store}`}
          className="sol-pill-ghost w-full cursor-not-allowed bg-secondary text-sm text-muted-foreground hover:border-border hover:text-muted-foreground"
        >
          {live ? "Cupom expirado" : "Exemplo expirado"}
        </button>
      ) : live && coupon.destinationUrl ? (
        <a
          href={coupon.destinationUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Consultar condições de ${coupon.title} na loja ${coupon.store}`}
          className="sol-pill w-full text-sm"
        >
          <Ticket className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
          Consultar na loja
        </a>
      ) : live ? (
        <button
          type="button"
          disabled
          className="sol-pill-ghost w-full cursor-not-allowed text-sm text-muted-foreground"
        >
          Link da loja indisponível
        </button>
      ) : (
        <button
          type="button"
          onClick={() => onRedeem(coupon)}
          aria-label={`Simular resgate do cupom ${coupon.title} da loja ${coupon.store} por ${COUPON_REDEMPTION_COST} créditos demonstrativos`}
          className="sol-pill w-full text-sm"
        >
          <Ticket className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
          Simular resgate
        </button>
      )}
    </article>
  );
}

/** Esqueleto com a mesma silhueta do ticket Solaris. */
export function SolCouponCardSkeleton() {
  return (
    <div className="sol-ticket flex h-full flex-col gap-4 p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="h-4 w-20 animate-pulse rounded-full bg-secondary" />
        <div className="h-6 w-28 animate-pulse rounded-full bg-secondary" />
      </div>
      <div className="h-9 w-28 animate-pulse rounded-full bg-secondary" />
      <div className="h-5 w-full animate-pulse rounded-full bg-secondary" />
      <div className="h-12 w-full animate-pulse rounded-2xl bg-secondary" />
      <div className="mt-auto space-y-2 pt-2">
        <div className="h-4 w-3/4 animate-pulse rounded-full bg-secondary" />
        <div className="h-4 w-2/3 animate-pulse rounded-full bg-secondary" />
      </div>
      <div className="h-11 w-full animate-pulse rounded-full bg-secondary" />
    </div>
  );
}

export function SolCouponDisclaimer() {
  const live = hasLiveCatalog();
  return (
    <p className="inline-flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
      <ShieldAlert className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={2} aria-hidden />
      <span>
        {live
          ? "Cupons publicados após verificação recente. O código e o resgate automático ainda não estão disponíveis; confirme as condições diretamente na loja."
          : "Cupons demonstrativos. Códigos, status e datas são fictícios e não podem ser usados em lojas; nenhum crédito é debitado."}
      </span>
    </p>
  );
}
