import { Link } from "@tanstack/react-router";
import { BadgeCheck, CalendarClock, CalendarX2, Clock3, ShieldAlert, Ticket } from "lucide-react";

import { formatDiscountLabel, getCouponStatus } from "@/domain/coupons/coupon-rules";
import { formatBRL, formatDateBR } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Coupon, CouponStatus } from "@/types";

export interface SolCouponCardProps {
  coupon: Coupon;
  homePremium?: boolean;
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
 * Cartão de cupom no tema Solaris, com condições legíveis e acesso direto às
 * regras disponíveis na loja.
 */
export function SolCouponCard({ coupon, homePremium = false }: SolCouponCardProps) {
  const status = getCouponStatus(coupon);
  const isExpired = status === "expired";
  const meta = STATUS_META[status];
  const StatusIcon = meta.icon;
  const benefit = formatDiscountLabel(coupon);

  return (
    <article
      aria-disabled={isExpired || undefined}
      className={cn(
        homePremium
          ? "flex h-full min-w-0 flex-col gap-4 rounded-[var(--radius-card)] border border-border bg-card p-5 transition-colors duration-300 sm:p-6"
          : "sol-card flex h-full flex-col gap-4 border-l-[3px] border-l-primary p-5 transition-[transform,box-shadow] duration-300 sm:p-6",
        !isExpired && (homePremium ? "hover:border-primary/35" : "sol-card-hover"),
        isExpired && !homePremium && "opacity-65 saturate-50",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
          {coupon.store}
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 text-xs font-semibold",
            homePremium
              ? status === "validated"
                ? "text-saving"
                : "text-muted-foreground"
              : cn("shrink-0 rounded-full px-2.5 py-1 font-bold", meta.className),
          )}
        >
          <StatusIcon className="size-3.5 shrink-0" strokeWidth={2.2} aria-hidden />
          {meta.label}
        </span>
      </div>

      <div>
        <p
          className={cn(
            homePremium
              ? "font-display text-[2.25rem] font-semibold leading-tight tracking-[-0.05em] tabular-nums"
              : "text-3xl font-extrabold tracking-[-0.04em]",
            homePremium && isExpired ? "text-muted-foreground" : "text-primary",
          )}
        >
          {benefit}
        </p>
        <h3
          className={cn(
            "mt-2 text-base leading-snug text-foreground",
            homePremium ? "font-semibold" : "font-extrabold",
          )}
        >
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
        className={cn(
          "flex items-center gap-2 rounded-[var(--radius-control)] border border-border/80 bg-secondary/65 px-4 py-3",
          homePremium && "flex-wrap border-dashed bg-transparent px-3",
        )}
        aria-label="Código não disponível por aqui"
      >
        <Ticket className="size-4 shrink-0 text-primary" strokeWidth={2.2} aria-hidden />
        <span
          className={
            homePremium
              ? "min-w-0 flex-1 text-xs font-medium text-muted-foreground"
              : "truncate font-mono text-sm font-bold tracking-[0.14em] text-foreground"
          }
        >
          Código não disponível por aqui
        </span>
        <span className="ml-auto shrink-0 text-[0.7rem] font-semibold text-muted-foreground">
          Confira na loja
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
            Validade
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

      {isExpired ? (
        <button
          type="button"
          disabled
          aria-label={`Cupom expirado: ${coupon.title} da loja ${coupon.store}`}
          className="sol-pill-ghost w-full cursor-not-allowed bg-secondary text-sm text-muted-foreground hover:border-border hover:text-muted-foreground"
        >
          Cupom expirado
        </button>
      ) : coupon.destinationUrl ? (
        <a
          href={coupon.destinationUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Consultar condições de ${coupon.title} na loja ${coupon.store}`}
          className={cn(
            "sol-pill w-full text-sm",
            homePremium && "motion-reduce:transform-none motion-reduce:transition-none",
          )}
        >
          <Ticket className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
          Consultar na loja
        </a>
      ) : (
        <button
          type="button"
          disabled
          className="sol-pill-ghost w-full cursor-not-allowed text-sm text-muted-foreground"
        >
          Link da loja indisponível
        </button>
      )}
    </article>
  );
}

/** Esqueleto com a mesma silhueta do ticket Solaris. */
export function SolCouponCardSkeleton() {
  return (
    <div className="sol-card flex h-full flex-col gap-4 border-l-[3px] border-l-primary p-5 sm:p-6">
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
  return (
    <p className="inline-flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
      <ShieldAlert className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={2} aria-hidden />
      <span>Confira as regras, a validade e o valor mínimo antes de finalizar a compra.</span>
    </p>
  );
}
