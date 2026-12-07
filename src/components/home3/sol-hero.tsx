import { ArrowRight, RotateCw, TicketPercent } from "lucide-react";

import { useResource } from "@/hooks/use-async-resource";
import { couponQueries, productQueries } from "@/services";
import { handleAnchorClick } from "@/lib/smooth-scroll";

import { Shell } from "./shell";

export function SolHero() {
  const products = useResource(
    productQueries.list({ term: undefined, categoryLabel: undefined, sort: "discount" }),
  );
  const coupons = useResource(couponQueries.list());
  const hasOffers = (products.data?.length ?? 0) > 0;
  const hasCoupons = (coupons.data?.length ?? 0) > 0;
  const empty = !products.isLoading && !products.error && !hasOffers;

  return (
    <section
      className="relative isolate overflow-hidden pb-[clamp(3rem,7vw,6rem)] pt-[clamp(2rem,5vw,4rem)]"
      data-sol-reveal
    >
      <Shell className="grid gap-9 md:grid-cols-[minmax(0,1.15fr)_minmax(19rem,0.85fr)] md:items-center lg:gap-16">
        <div className="relative z-10 max-w-3xl">
          <span
            data-sol-overline
            className="inline-flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.2em] text-[var(--sol-strong)]"
          >
            <span aria-hidden className="h-px w-8 bg-primary" />O CLUBE DE QUEM NÃO GOSTA DE PAGAR
            CARO
          </span>

          <h1 className="mt-6 max-w-[14ch] text-left text-[clamp(2.2rem,13vw,3.25rem)] leading-[0.94] text-foreground sm:max-w-[12ch] sm:text-[clamp(3.25rem,7.4vw,7.25rem)]">
            Tá barato ou ainda dá pra ficar
            <br />
            <span className="text-primary">mais barato?</span>
          </h1>

          <div className="mt-6 max-w-[46ch] text-left text-[clamp(1rem,1.6vw,1.15rem)] leading-relaxed text-muted-foreground">
            {products.error ? (
              <p role="alert">Não conseguimos carregar as ofertas agora.</p>
            ) : products.isLoading ? (
              <p role="status" aria-live="polite">
                Buscando os achados...
              </p>
            ) : empty ? (
              <p>Todo mundo fica liso. Só não precisa pagar caro.</p>
            ) : (
              <p>
                Garimpamos ofertas e oportunidades de economia em diferentes lojas para você comprar
                o que precisa sem gastar mais do que deveria.
              </p>
            )}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href={hasOffers ? "#sol-ofertas" : "#sol-busca"}
              onClick={(event) =>
                handleAnchorClick(event, hasOffers ? "#sol-ofertas" : "#sol-busca")
              }
              className="sol-pill text-sm"
            >
              Quero pagar menos
              <ArrowRight className="h-4 w-4" strokeWidth={2.4} aria-hidden />
            </a>
            {hasCoupons ? (
              <a
                href="#sol-cupons"
                onClick={(event) => handleAnchorClick(event, "#sol-cupons")}
                className="sol-pill-ghost text-sm"
              >
                <TicketPercent className="h-4 w-4" strokeWidth={2.2} aria-hidden />
                Encontrar cupons
              </a>
            ) : null}
            {products.error ? (
              <button
                type="button"
                onClick={() => void products.refetch()}
                disabled={products.isFetching}
                aria-busy={products.isFetching}
                className="sol-pill-ghost text-sm"
              >
                <RotateCw className="h-4 w-4" aria-hidden />
                {products.isFetching ? "Tentando novamente..." : "Tentar novamente"}
              </button>
            ) : null}
          </div>
        </div>

        <div
          aria-hidden
          className="relative isolate min-h-[17rem] overflow-hidden rounded-[1.75rem] bg-ink md:min-h-[25rem]"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_100%,oklch(0.3_0.045_260),transparent_65%)]" />
          <div className="absolute -right-[16%] -top-[12%] aspect-square w-[88%] rounded-full border border-white/10" />
          <div className="absolute right-[8%] top-[10%] aspect-square w-[62%] rounded-full border border-white/10" />
          <div className="absolute right-[18%] top-[20%] aspect-square w-[42%] rounded-full bg-primary shadow-[0_0_75px_-22px_oklch(0.69_0.17_45_/_0.58)]" />
          <div className="absolute right-[28%] top-[30%] aspect-square w-[22%] rounded-full border border-white/50" />
          <div className="absolute bottom-[15%] left-[10%] h-px w-[48%] bg-white/25" />
          <div className="absolute bottom-[15%] left-[10%] size-2 -translate-y-1/2 rounded-full bg-orange-200" />
          <div className="absolute bottom-[10%] left-[10%] h-px w-[23%] bg-primary" />
        </div>
      </Shell>
    </section>
  );
}
