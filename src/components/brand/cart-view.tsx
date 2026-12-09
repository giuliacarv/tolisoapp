import { Link } from "@tanstack/react-router";
import { Clock, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { getCouponStatus } from "@/domain/coupons/coupon-rules";
import { productPriceLabel } from "@/domain/products/price-label";
import {
  getProductUnavailableReason,
  formatUnavailableLabel,
} from "@/domain/products/product-rules";
import { useWallet } from "@/hooks/use-wallet";
import { getProductRetailerLink } from "@/lib/catalog-links";
import { formatBRL, formatCreditsLabel } from "@/lib/format";
import { endingLabel } from "@/lib/relative-date";
import type { Coupon, Product } from "@/types";

import { brand } from "./assets";
import { BrandDialog } from "./brand-dialog";
import { couponValue } from "./coupon-value";
import { Coin } from "./parts";
import { QuestList } from "./quest-list";
import { useRedeem } from "./redeem-context";

type CartFilter = "all" | "products" | "coupons";

const trashClass =
  "icon-btn !size-11 shrink-0 !bg-[var(--ground)] !text-[var(--ink)] disabled:opacity-60";

function CostButton({
  cost,
  redeemed,
  name,
  disabled,
  onClick,
}: {
  cost: number;
  redeemed: boolean;
  name: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={
        redeemed ? `Ver resgate de ${name}` : `Resgatar ${name} por ${formatCreditsLabel(cost)}`
      }
      className="flex min-h-11 min-w-11 cursor-pointer items-center justify-end gap-1.5 border-0 bg-transparent p-0 text-sm font-bold text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {redeemed ? (
        <span className="underline underline-offset-4">Ver</span>
      ) : (
        <>
          <Coin /> {cost}
        </>
      )}
    </button>
  );
}

/** Carrinho: o que a pessoa guardou, quanto daria nas lojas e quantos créditos usa. */
export function CartView({
  products,
  coupons,
  isPending,
  onRemoveProduct,
  onRemoveCoupon,
  onDetails,
}: {
  products: Product[];
  coupons: Coupon[];
  isPending: boolean;
  onRemoveProduct: (product: Product) => void;
  onRemoveCoupon: (coupon: Coupon) => void;
  onDetails: (product: Product, trigger?: HTMLElement) => void;
}) {
  const wallet = useWallet();
  const { redeemProduct, redeemCoupon, openSignUp } = useRedeem();
  const [filter, setFilter] = useState<CartFilter>("all");
  const [shortfallOpen, setShortfallOpen] = useState(false);

  const available = products.filter(
    (product) => !getProductUnavailableReason(product) && getProductRetailerLink(product),
  );
  const usableCoupons = coupons.filter((coupon) => getCouponStatus(coupon) !== "expired");
  const items = [
    ...available.map((product) => ({
      itemKey: `product:${product.id}`,
      cost: product.creditsRequired,
    })),
    ...usableCoupons.map((coupon) => ({
      itemKey: `coupon:${coupon.id}`,
      cost: coupon.creditsRequired,
    })),
  ];
  const total = available.reduce((sum, product) => sum + product.currentPrice, 0);
  const savings = available.reduce(
    (sum, product) => sum + Math.max(0, product.originalPrice - product.currentPrice),
    0,
  );
  const plan = wallet.previewAll(items);

  function redeemEverything() {
    if (!wallet.signedIn) return openSignUp();
    if (wallet.redeemAll(items).status === "insufficient") return setShortfallOpen(true);
    toast.success("Tudo resgatado. Toque em “Ver” para abrir cada item.");
  }

  const chips: [CartFilter, string][] = [
    ["all", `Tudo · ${products.length + coupons.length}`],
    ["products", `Ofertas · ${products.length}`],
    ["coupons", `Cupons · ${coupons.length}`],
  ];

  return (
    <div className="tl grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-8">
      <div className="flex min-w-0 flex-col gap-3">
        <div role="group" aria-label="Filtrar carrinho" className="flex gap-2 overflow-x-auto">
          {chips.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="tl-chip !min-h-11 shrink-0"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {filter !== "coupons" &&
            products.map((product) => {
              const unavailable = getProductUnavailableReason(product);
              const redeemable = available.includes(product);
              const redeemed =
                wallet.preview(`product:${product.id}`, product.creditsRequired).status ===
                "already";
              return (
                <li key={product.id} className="ci">
                  <img
                    src={product.image}
                    alt=""
                    className="size-[72px] shrink-0 rounded-2xl bg-[var(--tint)] object-contain p-2"
                  />
                  <button
                    type="button"
                    onClick={(event) => onDetails(product, event.currentTarget)}
                    className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5 border-0 bg-transparent p-0 text-left text-[var(--ink)]"
                  >
                    <span className="text-xs font-semibold text-[var(--ink-soft)]">
                      {product.store}
                    </span>
                    <span className="w-full truncate text-sm font-semibold">{product.name}</span>
                    <span className="flex items-baseline gap-2">
                      <span className="disp text-xl">{productPriceLabel(product)}</span>
                      {unavailable ? (
                        <span className="text-xs font-bold text-[var(--danger)]">
                          {formatUnavailableLabel(unavailable)}
                        </span>
                      ) : product.discountPercentage > 0 ? (
                        <span className="text-xs font-bold text-[var(--brand)]">
                          -{product.discountPercentage}%
                        </span>
                      ) : null}
                    </span>
                  </button>
                  <div className="flex shrink-0 flex-col items-end">
                    <CostButton
                      cost={product.creditsRequired}
                      redeemed={redeemed}
                      name={product.name}
                      disabled={!redeemable}
                      onClick={() => redeemProduct(product)}
                    />
                    <button
                      type="button"
                      className={trashClass}
                      disabled={isPending}
                      aria-label={`Remover ${product.name} dos favoritos`}
                      onClick={() => onRemoveProduct(product)}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                </li>
              );
            })}
          {filter !== "products" &&
            coupons.map((coupon) => {
              const expired = getCouponStatus(coupon) === "expired";
              const redeemed =
                wallet.preview(`coupon:${coupon.id}`, coupon.creditsRequired).status === "already";
              const ending = expired ? "Expirado" : endingLabel(coupon.expiresAt);
              return (
                <li key={coupon.id} className="ci">
                  <span className="disp grid size-[72px] shrink-0 place-items-center rounded-2xl bg-[var(--pop)] px-1 text-center text-lg leading-none">
                    {couponValue(coupon).replace(" off", "")}
                  </span>
                  <Link
                    to="/cupons/$slug"
                    params={{ slug: coupon.slug }}
                    className="flex min-w-0 flex-1 flex-col gap-0.5 text-[var(--ink)] no-underline"
                  >
                    <span className="text-xs font-semibold text-[var(--ink-soft)]">
                      {coupon.store} · cupom
                    </span>
                    <span className="w-full truncate text-sm font-semibold">{coupon.title}</span>
                    {ending ? (
                      <span className="flex items-center gap-1 text-xs font-bold text-[var(--danger)]">
                        <Clock className="size-3" aria-hidden /> {ending}
                      </span>
                    ) : null}
                  </Link>
                  <div className="flex shrink-0 flex-col items-end">
                    <CostButton
                      cost={coupon.creditsRequired}
                      redeemed={redeemed}
                      name={coupon.title}
                      disabled={expired}
                      onClick={() => redeemCoupon(coupon)}
                    />
                    <button
                      type="button"
                      className={trashClass}
                      aria-label={`Remover ${coupon.title} do carrinho`}
                      onClick={() => onRemoveCoupon(coupon)}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                </li>
              );
            })}
        </ul>
      </div>

      <section aria-label="Resumo do carrinho" className="sum lg:sticky lg:top-6">
        <p className="m-0 flex items-baseline justify-between gap-3">
          <span>Total aproximado nas lojas</span>
          <strong className="disp whitespace-nowrap text-[32px]">{formatBRL(total)}</strong>
        </p>
        {savings > 0 ? (
          <p className="m-0 flex items-baseline justify-between gap-3 text-[var(--pop)]">
            <span>Você economiza</span>
            <strong className="text-lg">{formatBRL(savings)}</strong>
          </p>
        ) : null}
        <p className="m-0 flex items-center justify-between gap-3 border-t border-white/20 pt-4">
          <span>Créditos para resgatar tudo</span>
          <strong className="flex items-center gap-2 text-xl">
            <Coin /> {plan.total}
          </strong>
        </p>
        {wallet.signedIn ? (
          <p className="m-0 flex justify-between text-[13px]">
            <span>Seu saldo: {formatCreditsLabel(wallet.balance)}</span>
            <span>
              {plan.status === "ok"
                ? `Sobram ${wallet.balance - plan.total}`
                : `Faltam ${plan.missing}`}
            </span>
          </p>
        ) : null}
        <button
          type="button"
          className="tl-btn tl-btn--pop !min-h-[54px] gap-2"
          disabled={items.length === 0 || (wallet.signedIn && plan.total === 0)}
          onClick={redeemEverything}
        >
          {wallet.signedIn && items.length > 0 && plan.total === 0 ? (
            "Tudo resgatado"
          ) : (
            <>
              Resgatar tudo · <Coin /> {plan.total}
            </>
          )}
        </button>
        <p className="m-0 text-[13px] opacity-80">
          Valores aproximados. Preço, frete e estoque são definidos por cada loja no momento da
          compra.
        </p>
      </section>

      {shortfallOpen && plan.status === "insufficient" ? (
        <BrandDialog
          open
          onClose={() => setShortfallOpen(false)}
          variant="modal"
          title={`Faltam ${formatCreditsLabel(plan.missing)} para resgatar tudo`}
          titleClassName="order-2"
        >
          <img src={brand.lisoDesconfiado} alt="" className="order-1 size-24" />
          <p className="order-3 m-0 text-[15px] text-[var(--ink-soft)]">
            O carrinho precisa de {formatCreditsLabel(plan.total)} e você tem {wallet.balance}.
          </p>
          <div className="order-4">
            <QuestList onlyPending />
          </div>
          <button
            type="button"
            className="tl-btn tl-btn--brand order-5"
            onClick={() => setShortfallOpen(false)}
          >
            Escolher itens para resgatar
          </button>
          <button type="button" disabled className="tl-btn tl-btn--ghost order-6 opacity-70">
            Comprar créditos — em breve
          </button>
        </BrandDialog>
      ) : null}
    </div>
  );
}
