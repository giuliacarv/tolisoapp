import { ArrowUpRight, Clock3, TicketPercent } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useResource } from "@/hooks/use-async-resource";
import { couponQueries } from "@/services";
import { hasLiveCatalog } from "@/services/live-catalog-source";
import {
  formatDiscountLabel,
  getCouponStatus,
  maskCouponCode,
} from "@/domain/coupons/coupon-rules";
import { formatDateBR } from "@/lib/format";
import { Shell, SolHeading, SolSection } from "./shell";

/**
 * No modo demonstrativo, mostra cupons fictícios. Com catálogo conectado,
 * exibe dados publicados, sem revelar códigos nem oferecer resgate automático.
 */
export function SolCoupons() {
  const coupons = useResource(couponQueries.list());
  const live = hasLiveCatalog();
  const items = (coupons.data ?? []).slice(0, 6);

  return (
    <SolSection id="sol-cupons" className="bg-secondary/60">
      <Shell>
        <SolHeading
          eyebrow="ANTES DE FINALIZAR O CARRINHO"
          title={live ? (items.length > 0 ? "O desconto que faltava pode estar em um cupom." : "Cupons") : "Uma prévia dos cupons"}
          description={
            live
              ? "Confira as condições dos cupons publicados. Os códigos ainda não estão disponíveis por aqui."
              : "Os cupons exibidos são exemplos fictícios e não podem ser usados."
          }
          action={
            <Link to="/cupons" className="sol-pill-ghost text-sm">
              {live ? "Ver cupons e condições" : "Explorar cupons de exemplo"}
              <ArrowUpRight className="h-4 w-4" aria-hidden />
            </Link>
          }
        />

        {live && !coupons.isLoading && !coupons.error && items.length === 0 ? (
          <p className="mt-8 rounded-2xl border border-border p-6 text-sm text-muted-foreground">
            Ainda não temos cupons publicados nesta seleção.
          </p>
        ) : null}

        {coupons.error ? (
          <div role="alert" className="sol-card mt-8 p-6 text-center">
            <p className="text-sm text-destructive">{coupons.error}</p>
            <button
              type="button"
              onClick={coupons.refetch}
              disabled={coupons.isFetching}
              aria-busy={coupons.isFetching}
              className="sol-pill mt-4 text-sm"
            >
              {coupons.isFetching ? "Tentando novamente…" : "Tentar novamente"}
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {coupons.isLoading
              ? Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="sol-ticket h-52 animate-pulse" />
                ))
              : items.map((coupon) => {
                  const status = getCouponStatus(coupon);
                  const isExpired = status === "expired";
                  return (
                    <article key={coupon.id} className="sol-ticket flex flex-col gap-4 p-6">
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
                          {coupon.store}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-bold text-muted-foreground">
                          <Clock3 className="h-3.5 w-3.5" aria-hidden />
                          {isExpired
                            ? live
                              ? "Expirado"
                              : "Exemplo expirado"
                            : live
                              ? status === "validated"
                                ? "Verificado"
                                : "Verificação pendente"
                              : "Exemplo fictício"}
                        </span>
                      </div>
                      <p className="text-3xl font-extrabold tracking-[-0.04em] text-primary">
                        {formatDiscountLabel(coupon)}
                      </p>
                      <p className="line-clamp-2 text-sm font-semibold text-foreground">
                        {coupon.title}
                      </p>
                      <p className="rounded-2xl border border-dashed border-border bg-secondary px-4 py-3 text-center text-sm font-semibold text-foreground">
                        {live ? (
                          "Código não disponível no catálogo público"
                        ) : (
                          <span className="font-mono tracking-[0.2em]">
                            {maskCouponCode(coupon.code)}
                          </span>
                        )}
                      </p>
                      <div className="mt-auto flex items-center justify-between gap-3 text-xs text-muted-foreground">
                        <span>
                          {live ? "Validade:" : "Data ilustrativa:"}{" "}
                          {formatDateBR(coupon.expiresAt)}
                        </span>
                        {live && !isExpired && coupon.destinationUrl ? (
                          <a
                            href={coupon.destinationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary hover:underline"
                          >
                            <TicketPercent className="h-4 w-4" aria-hidden />
                            Consultar na loja
                          </a>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <TicketPercent className="h-4 w-4" aria-hidden />
                            {isExpired
                              ? live
                                ? "Cupom expirado"
                                : "Exemplo expirado"
                              : live
                                ? "Link indisponível"
                                : "Sem resgate real"}
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
          </div>
        )}
      </Shell>
    </SolSection>
  );
}
