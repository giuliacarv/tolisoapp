import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Bookmark,
  Check,
  Clock,
  ExternalLink,
  Search,
  Ticket,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { AccountConfirmDialog } from "@/components/account/account-confirm-dialog";
import { filterSavedCoupons } from "@/domain/account-tools";
import { formatDiscountLabel, getCouponStatus } from "@/domain/coupons/coupon-rules";
import { formatDateBR } from "@/lib/format";
import { couponQueries } from "@/services/queries";
import { cn } from "@/lib/utils";

export interface AccountSavedCouponsSectionProps {
  readonly savedCouponIds: readonly string[];
  readonly onToggleSavedCoupon: (couponId: string) => boolean;
  readonly onClearSavedCoupons: () => void;
}

/**
 * Seção funcional "Cupons salvos": permite guardar cupons reais publicados no
 * catálogo, filtrar por loja/validade/busca e abrir detalhes ou regras na loja.
 * Nunca inventa códigos ou descontos fictícios.
 */
export function AccountSavedCouponsSection({
  savedCouponIds,
  onToggleSavedCoupon,
  onClearSavedCoupons,
}: AccountSavedCouponsSectionProps) {
  const couponsQuery = useQuery(couponQueries.list());
  const allCoupons = useMemo(() => couponsQuery.data ?? [], [couponsQuery.data]);
  const savedSet = useMemo(() => new Set(savedCouponIds), [savedCouponIds]);

  const [term, setTerm] = useState("");
  const [storeFilter, setStoreFilter] = useState("");
  const [onlyValid, setOnlyValid] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const savedCoupons = useMemo(
    () => allCoupons.filter((coupon) => savedSet.has(coupon.id)),
    [allCoupons, savedSet],
  );

  const availableToSave = useMemo(
    () => allCoupons.filter((coupon) => !savedSet.has(coupon.id)),
    [allCoupons, savedSet],
  );

  const storeOptions = useMemo(
    () => [...new Set(savedCoupons.map((coupon) => coupon.store))].sort(),
    [savedCoupons],
  );

  const filteredSaved = useMemo(
    () => filterSavedCoupons(savedCoupons, { store: storeFilter, onlyValid, term }),
    [savedCoupons, storeFilter, onlyValid, term],
  );

  const hasFilters = term.trim().length > 0 || storeFilter !== "" || onlyValid;

  return (
    <section aria-labelledby="saved-coupons-heading" className="space-y-6">
      <div className="sol-card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
                <Ticket className="size-3.5" strokeWidth={2.2} aria-hidden />
                Cupons salvos
              </span>
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-foreground">
                Salvo neste navegador
              </span>
            </div>

            <h2 id="saved-coupons-heading" className="mt-3 text-2xl font-extrabold text-foreground">
              Seus cupons guardados para o checkout.
            </h2>
            <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
              Reúna os cupons do catálogo que você pretende consultar antes de fechar o carrinho.
              Sempre confira validade e regras na loja responsável.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link to="/cupons" className="sol-pill-ghost text-xs sm:text-sm">
              Ver todos os cupons
              <ArrowRight className="size-4 shrink-0" aria-hidden />
            </Link>
            {savedCouponIds.length > 0 ? (
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                className="sol-pill-ghost text-xs sm:text-sm"
              >
                <Trash2 className="size-4 shrink-0" aria-hidden />
                Limpar salvos
              </button>
            ) : null}
          </div>
        </div>

        {/* Filtros dos cupons salvos */}
        {savedCoupons.length >= 2 ? (
          <div className="mt-6 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative min-w-0 flex-1">
              <label htmlFor="coupon-search-filter" className="sr-only">
                Buscar nos cupons salvos
              </label>
              <Search
                className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <input
                id="coupon-search-filter"
                type="search"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder="Filtrar por loja ou condição…"
                className="min-h-11 w-full rounded-full border border-border bg-background pl-11 pr-4 text-sm text-foreground"
              />
            </div>

            {storeOptions.length > 1 ? (
              <select
                aria-label="Filtrar por loja"
                value={storeFilter}
                onChange={(event) => setStoreFilter(event.target.value)}
                className="min-h-11 rounded-full border border-border bg-card px-4 text-xs font-semibold text-foreground sm:text-sm"
              >
                <option value="">Todas as lojas</option>
                {storeOptions.map((store) => (
                  <option key={store} value={store}>
                    {store}
                  </option>
                ))}
              </select>
            ) : null}

            <button
              type="button"
              aria-pressed={onlyValid}
              onClick={() => setOnlyValid((prev) => !prev)}
              className={cn("sol-chip text-xs", onlyValid && "sol-chip-active")}
            >
              Apenas vigentes
            </button>

            {hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setTerm("");
                  setStoreFilter("");
                  setOnlyValid(false);
                }}
                className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-xs font-bold text-[var(--sol-strong)] hover:underline"
              >
                <X className="size-3.5" aria-hidden />
                Limpar filtros
              </button>
            ) : null}
          </div>
        ) : null}

        {/* Estado de carregamento / erro / lista salva */}
        {couponsQuery.isPending ? (
          <div role="status" aria-busy="true" className="mt-6 grid gap-4 sm:grid-cols-2">
            <span className="sr-only">Carregando cupons…</span>
            <div className="h-36 animate-pulse rounded-[1.5rem] bg-secondary" />
            <div className="h-36 animate-pulse rounded-[1.5rem] bg-secondary" />
          </div>
        ) : couponsQuery.error ? (
          <div
            role="alert"
            className="mt-6 rounded-[1.5rem] border border-destructive/25 bg-destructive/5 p-5"
          >
            <p className="text-sm font-semibold text-destructive">
              Não conseguimos carregar os cupons agora.
            </p>
            <button
              type="button"
              onClick={() => void couponsQuery.refetch()}
              className="sol-pill-ghost mt-3 text-xs"
            >
              Tentar novamente
            </button>
          </div>
        ) : savedCoupons.length === 0 ? (
          <div className="mt-6 rounded-[1.5rem] bg-secondary/60 p-8 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-[var(--sol-strong)]">
              <Ticket className="size-6" strokeWidth={2} aria-hidden />
            </span>
            <h3 className="mt-4 text-lg font-extrabold text-foreground">
              Você ainda não guardou nenhum cupom.
            </h3>
            <p className="mx-auto mt-2 max-w-[46ch] text-sm text-muted-foreground">
              {allCoupons.length > 0
                ? "Escolha abaixo algum cupom do catálogo para deixar salvo neste espaço."
                : "Ainda não há cupons publicados nesta seleção. Quando novos cupons entrarem no catálogo, você poderá guardá-los aqui."}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <Link to="/cupons" className="sol-pill text-sm">
                Encontrar cupons
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link to="/ofertas" className="sol-pill-ghost text-sm">
                Explorar ofertas
              </Link>
            </div>
          </div>
        ) : filteredSaved.length === 0 ? (
          <div className="mt-6 rounded-[1.5rem] bg-secondary/60 p-6 text-center text-sm text-muted-foreground">
            Nenhum cupom salvo corresponde aos filtros selecionados.
          </div>
        ) : (
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {filteredSaved.map((coupon) => {
              const status = getCouponStatus(coupon);
              const expired = status === "expired";
              return (
                <li
                  key={coupon.id}
                  className={cn(
                    "sol-ticket flex flex-col justify-between border p-5 shadow-none",
                    expired
                      ? "border-border bg-secondary/50 opacity-85"
                      : "border-border bg-secondary/35",
                  )}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-primary/12 px-2.5 py-0.5 text-xs font-extrabold text-[var(--sol-strong)]">
                        {formatDiscountLabel(coupon)}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[0.68rem] font-bold",
                          expired
                            ? "bg-destructive/12 text-destructive"
                            : status === "validated"
                              ? "bg-[oklch(0.55_0.13_158/0.14)] text-[oklch(0.36_0.12_158)]"
                              : "bg-card text-muted-foreground",
                        )}
                      >
                        {expired
                          ? "Expirado"
                          : status === "validated"
                            ? "Conferido"
                            : "Aguardando verificação"}
                      </span>
                    </div>

                    <p className="mt-3 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                      {coupon.store}
                    </p>
                    <h3 className="mt-1 text-base font-extrabold text-foreground">
                      {coupon.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {coupon.description}
                    </p>

                    <p className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock className="size-3.5 shrink-0" aria-hidden />
                      <span>Validade informada: {formatDateBR(coupon.expiresAt)}</span>
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-dashed border-border pt-4">
                    <Link
                      to="/cupons/$slug"
                      params={{ slug: coupon.slug }}
                      className="sol-pill px-4 text-xs"
                    >
                      Ver cupom e condições
                    </Link>
                    {!expired && coupon.destinationUrl ? (
                      <a
                        href={coupon.destinationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="sol-pill-ghost px-3.5 text-xs"
                      >
                        Consultar na loja
                        <ExternalLink className="size-3.5" aria-hidden />
                      </a>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        onToggleSavedCoupon(coupon.id);
                        toast.success("Cupom removido dos salvos.");
                      }}
                      className="sol-pill-ghost ml-auto px-3 text-xs hover:border-destructive hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                      Remover
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Catálogo de cupons disponíveis para salvar (exibido apenas se houver cupons reais) */}
      {availableToSave.length > 0 ? (
        <section aria-labelledby="catalog-coupons-picker" className="sol-card p-5 sm:p-7">
          <h3 id="catalog-coupons-picker" className="text-lg font-extrabold text-foreground">
            Guardar cupons do catálogo atual
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Salve para ter acesso rápido antes de concluir suas compras.
          </p>

          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {availableToSave.slice(0, 6).map((coupon) => {
              const saved = savedSet.has(coupon.id);
              return (
                <li
                  key={coupon.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-secondary/40 p-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-[var(--sol-strong)]">
                      {coupon.store} · {formatDiscountLabel(coupon)}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-bold text-foreground">
                      {coupon.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const nextSaved = onToggleSavedCoupon(coupon.id);
                      toast.success(
                        nextSaved ? "Cupom guardado no seu painel!" : "Cupom removido dos salvos.",
                      );
                    }}
                    className="sol-pill-ghost shrink-0 px-3.5 text-xs"
                  >
                    {saved ? (
                      <Check className="size-3.5 text-[var(--sol-strong)]" aria-hidden />
                    ) : (
                      <Bookmark className="size-3.5 text-[var(--sol-strong)]" aria-hidden />
                    )}
                    {saved ? "Guardado" : "Guardar"}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <AccountConfirmDialog
        open={confirmClearOpen}
        onOpenChange={setConfirmClearOpen}
        title="Limpar cupons salvos?"
        description="Todos os cupons guardados neste navegador serão removidos."
        confirmLabel="Limpar cupons"
        onConfirm={() => {
          onClearSavedCoupons();
          setConfirmClearOpen(false);
          toast.success("Cupons salvos removidos deste navegador.");
        }}
      />
    </section>
  );
}
