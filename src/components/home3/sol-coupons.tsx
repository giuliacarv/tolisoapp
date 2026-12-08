import { ArrowUpRight } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { useResource } from "@/hooks/use-async-resource";
import { couponQueries } from "@/services";

import { Shell, SolHeading, SolSection } from "./shell";
import { SolCouponCard, SolCouponCardSkeleton, SolCouponDisclaimer } from "./sol-coupon-card";

export function SolCoupons() {
  const coupons = useResource(couponQueries.list());
  const items = (coupons.data ?? []).slice(0, 6);

  if (!coupons.isLoading && !coupons.error && items.length === 0) return null;

  return (
    <SolSection id="sol-cupons" className="border-y border-border/75 bg-secondary">
      <Shell>
        <SolHeading
          eyebrow="Antes de finalizar o carrinho"
          title="Antes de pagar, procura um cupom."
          description="Já sabe o que vai comprar? Encontre cupons por loja e confira as condições para pagar menos."
          action={
            <Link to="/cupons" className="sol-pill-ghost text-sm">
              Ver todos os cupons
              <ArrowUpRight className="h-4 w-4" aria-hidden />
            </Link>
          }
        />

        {coupons.error ? (
          <div role="alert" className="sol-card mt-8 p-6 text-center">
            <p className="text-sm text-destructive">Não conseguimos carregar os cupons agora.</p>
            <button
              type="button"
              onClick={() => void coupons.refetch()}
              disabled={coupons.isFetching}
              aria-busy={coupons.isFetching}
              className="sol-pill mt-4 text-sm"
            >
              {coupons.isFetching ? "Tentando novamente..." : "Tentar novamente"}
            </button>
          </div>
        ) : coupons.isLoading ? (
          <div
            role="status"
            aria-busy="true"
            className="mt-8 grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3"
          >
            <span className="sr-only">Procurando cupons...</span>
            {Array.from({ length: 6 }).map((_, index) => (
              <SolCouponCardSkeleton key={index} />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {items.map((coupon) => (
              <SolCouponCard key={coupon.id} coupon={coupon} homePremium />
            ))}
          </div>
        )}
        <div className="mt-6">
          <SolCouponDisclaimer />
        </div>
      </Shell>
    </SolSection>
  );
}
