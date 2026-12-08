import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Heart, LoaderCircle, Ticket, Trash2 } from "lucide-react";

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { getCouponStatus, formatDiscountLabel } from "@/domain/coupons/coupon-rules";
import {
  formatUnavailableLabel,
  getProductUnavailableReason,
} from "@/domain/products/product-rules";
import { productPriceLabel } from "@/domain/products/price-label";
import { useAccountTools } from "@/hooks/use-account-tools";
import { useSavedItems } from "@/hooks/use-account";
import { useFavorites } from "@/hooks/use-favorites";
import { useResource } from "@/hooks/use-async-resource";
import { formatDateBR } from "@/lib/format";
import { couponQueries, productQueries } from "@/services";
import type { Coupon, Product } from "@/types";
import { cn } from "@/lib/utils";

export function SavedItemsDrawer() {
  const [open, setOpen] = useState(false);
  const favorites = useFavorites();
  const count =
    !favorites.isPending && !favorites.error && favorites.count > 0 ? favorites.count : null;
  const accessibleLabel = count
    ? `Favoritos, ${count} ${count === 1 ? "item" : "itens"}`
    : "Favoritos";

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
      }}
    >
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label={accessibleLabel}
          title={accessibleLabel}
          className="relative grid size-11 shrink-0 place-items-center rounded-lg border border-border text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Heart className="size-4" strokeWidth={2} aria-hidden />
          {count !== null ? (
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[0.65rem] font-bold tabular-nums text-primary-foreground"
            >
              {count}
            </span>
          ) : null}
        </button>
      </SheetTrigger>

      {open ? <SavedItemsDrawerContent onNavigate={() => setOpen(false)} /> : null}
    </Sheet>
  );
}

function SavedItemsDrawerContent({ onNavigate }: { onNavigate: () => void }) {
  const [activeTab, setActiveTab] = useState<"finds" | "coupons">("finds");
  const favorites = useFavorites();
  const { account } = useSavedItems();
  const userId = account.data?.user?.id;
  const tools = useAccountTools(userId);
  const canShowCoupons = Boolean(userId) && !account.isPending && !account.isError;

  useEffect(() => {
    if (!canShowCoupons && activeTab === "coupons") setActiveTab("finds");
  }, [activeTab, canShowCoupons]);

  return (
    <SheetContent
      id="saved-items-drawer"
      side="right"
      aria-describedby={undefined}
      className="theme-solaris flex h-dvh max-h-dvh w-screen max-w-none flex-col gap-0 overflow-hidden border-l border-border bg-card p-0 pt-[calc(env(safe-area-inset-top)+1.5rem)] text-foreground shadow-none sm:max-w-none md:w-[min(30rem,92vw)] md:max-w-[30rem] md:pt-6"
    >
      <SheetHeader className="border-b border-border px-5 pb-4 pr-14 text-left md:px-6 md:pr-16">
        <SheetTitle className="font-display text-xl font-bold tracking-[-0.03em] text-foreground">
          Achados guardados
        </SheetTitle>
      </SheetHeader>

      <div
        role="group"
        aria-label="Itens guardados"
        className="flex border-b border-border px-5 md:px-6"
      >
        <DrawerTab
          active={activeTab === "finds"}
          onClick={() => setActiveTab("finds")}
          label={`Achados${favorites.count > 0 ? ` (${favorites.count})` : ""}`}
        />
        {canShowCoupons ? (
          <DrawerTab
            active={activeTab === "coupons"}
            onClick={() => setActiveTab("coupons")}
            label={`Cupons${tools.state.savedCouponIds.length > 0 ? ` (${tools.state.savedCouponIds.length})` : ""}`}
          />
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:px-6">
        {activeTab === "finds" ? (
          <SavedProductsList onNavigate={onNavigate} />
        ) : canShowCoupons ? (
          <SavedCouponsList
            ids={tools.state.savedCouponIds}
            onRemove={(couponId) => tools.toggleSavedCoupon(couponId)}
            onNavigate={onNavigate}
          />
        ) : null}
      </div>
    </SheetContent>
  );
}

function DrawerTab({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "min-h-12 border-b-2 px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        active
          ? "border-primary text-[var(--sol-strong)]"
          : "border-transparent text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
    </button>
  );
}

function SavedProductsList({ onNavigate }: { onNavigate: () => void }) {
  const favorites = useFavorites();
  const products = useResource(productQueries.byIds(favorites.favoriteIds));
  const isLoading = favorites.isPending || (favorites.favoriteIds.length > 0 && products.isLoading);
  const hasError = Boolean(favorites.error || products.status === "error");

  if (hasError) {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-xl border border-border p-5"
      >
        <p className="text-sm font-semibold text-foreground">
          Não conseguimos carregar seus favoritos agora.
        </p>
        <button
          type="button"
          onClick={() => {
            favorites.refetch();
            products.refetch();
          }}
          disabled={isLoading}
          aria-busy={isLoading}
          className="sol-pill-ghost min-h-11 text-sm"
        >
          {isLoading ? "Tentando novamente…" : "Tentar novamente"}
        </button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <p
        role="status"
        aria-live="polite"
        className="flex items-center gap-2 text-sm text-muted-foreground"
      >
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        Carregando seus achados guardados...
      </p>
    );
  }

  if (favorites.favoriteIds.length === 0) {
    return (
      <div className="flex min-h-[18rem] flex-col items-center justify-center py-8 text-center">
        <Heart className="size-8 text-[var(--sol-strong)]" strokeWidth={1.8} aria-hidden />
        <h3 className="mt-4 max-w-sm font-display text-lg font-bold text-foreground">
          Encontrou algo que gostou? Guarde aqui para rever depois.
        </h3>
        <Link to="/ofertas" onClick={onNavigate} className="sol-pill mt-6 text-sm">
          Encontrar meu próximo achado
        </Link>
      </div>
    );
  }

  const productsById = new Map((products.data ?? []).map((product) => [product.id, product]));

  return (
    <ul aria-label="Achados guardados" className="divide-y divide-border">
      {favorites.favoriteIds.map((productId) => {
        const product = productsById.get(productId);
        if (!product) {
          return (
            <li key={productId} className="py-4 first:pt-0">
              <p className="text-sm text-muted-foreground">
                Este achado não está disponível no catálogo atual.
              </p>
              <button
                type="button"
                onClick={() => favorites.removeFavorite(productId)}
                className="mt-3 min-h-11 text-sm font-semibold text-[var(--sol-strong)] underline underline-offset-4"
              >
                Remover dos favoritos
              </button>
            </li>
          );
        }
        return (
          <SavedProductItem
            key={product.id}
            product={product}
            onRemove={() => favorites.removeFavorite(product.id)}
            onNavigate={onNavigate}
          />
        );
      })}
    </ul>
  );
}

function SavedProductItem({
  product,
  onRemove,
  onNavigate,
}: {
  product: Product;
  onRemove: () => void;
  onNavigate: () => void;
}) {
  const unavailableReason = getProductUnavailableReason(product);
  const isAvailable = unavailableReason === null;

  return (
    <li className="flex items-start justify-between gap-3 py-4 first:pt-0">
      <div className="min-w-0">
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-foreground">
          {product.name}
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">{product.store}</p>
        {isAvailable ? (
          <p className="mt-1 text-sm font-semibold text-foreground">{productPriceLabel(product)}</p>
        ) : (
          <p role="status" className="mt-2 text-xs font-semibold text-muted-foreground">
            {formatUnavailableLabel(unavailableReason)}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          {isAvailable ? (
            <Link
              to="/ofertas/$slug"
              params={{ slug: product.slug }}
              onClick={onNavigate}
              className="inline-flex min-h-11 items-center text-sm font-bold text-[var(--sol-strong)] underline underline-offset-4"
            >
              Ver detalhes
            </Link>
          ) : null}
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remover ${product.name} dos favoritos`}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            <Trash2 className="size-3.5" aria-hidden />
            Remover
          </button>
        </div>
      </div>
    </li>
  );
}

function SavedCouponsList({
  ids,
  onRemove,
  onNavigate,
}: {
  ids: readonly string[];
  onRemove: (couponId: string) => void;
  onNavigate: () => void;
}) {
  const coupons = useResource(couponQueries.list());
  const savedCoupons = useMemo(
    () => (coupons.data ?? []).filter((coupon) => ids.includes(coupon.id)),
    [coupons.data, ids],
  );

  if (coupons.status === "loading") {
    return (
      <p
        role="status"
        aria-live="polite"
        className="flex items-center gap-2 text-sm text-muted-foreground"
      >
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        Procurando cupons...
      </p>
    );
  }

  if (coupons.status === "error") {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-xl border border-border p-5"
      >
        <p className="text-sm font-semibold text-foreground">
          Não conseguimos carregar os cupons agora.
        </p>
        <button
          type="button"
          onClick={coupons.refetch}
          disabled={coupons.isFetching}
          aria-busy={coupons.isFetching}
          className="sol-pill-ghost min-h-11 text-sm"
        >
          {coupons.isFetching ? "Carregando cupons…" : "Tentar novamente"}
        </button>
      </div>
    );
  }

  if (ids.length === 0) {
    return (
      <div className="flex min-h-[18rem] flex-col items-center justify-center py-8 text-center">
        <Ticket className="size-8 text-[var(--sol-strong)]" strokeWidth={1.8} aria-hidden />
        <h3 className="mt-4 font-display text-lg font-bold text-foreground">
          Você ainda não guardou nenhum cupom.
        </h3>
        <Link to="/cupons" onClick={onNavigate} className="sol-pill mt-6 text-sm">
          Encontrar cupons
        </Link>
      </div>
    );
  }

  const couponsById = new Map(savedCoupons.map((coupon) => [coupon.id, coupon]));

  return (
    <ul aria-label="Cupons guardados" className="divide-y divide-border">
      {ids.map((couponId) => {
        const coupon = couponsById.get(couponId);
        if (!coupon) return null;
        return (
          <SavedCouponItem
            key={coupon.id}
            coupon={coupon}
            onRemove={() => onRemove(coupon.id)}
            onNavigate={onNavigate}
          />
        );
      })}
    </ul>
  );
}

function SavedCouponItem({
  coupon,
  onRemove,
  onNavigate,
}: {
  coupon: Coupon;
  onRemove: () => void;
  onNavigate: () => void;
}) {
  const expired = getCouponStatus(coupon) === "expired";
  const expiresAt = Date.parse(coupon.expiresAt);

  return (
    <li className="flex items-start justify-between gap-3 py-4 first:pt-0">
      <div className="min-w-0">
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-foreground">
          {coupon.title}
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {coupon.store} · {formatDiscountLabel(coupon)}
        </p>
        <p role={expired ? "status" : undefined} className="mt-1 text-xs text-muted-foreground">
          {expired
            ? "Esse cupom perdeu a validade. Confira outras oportunidades."
            : Number.isFinite(expiresAt)
              ? `Válido até ${formatDateBR(coupon.expiresAt)}`
              : "Validade não informada pela loja."}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          {!expired ? (
            <Link
              to="/cupons/$slug"
              params={{ slug: coupon.slug }}
              onClick={onNavigate}
              className="inline-flex min-h-11 items-center text-sm font-bold text-[var(--sol-strong)] underline underline-offset-4"
            >
              Ver cupom e condições
            </Link>
          ) : null}
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remover cupom ${coupon.title} dos salvos`}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            <Trash2 className="size-3.5" aria-hidden />
            Remover
          </button>
        </div>
      </div>
    </li>
  );
}
