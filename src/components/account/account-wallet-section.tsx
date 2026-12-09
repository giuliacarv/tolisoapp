import { Link } from "@tanstack/react-router";

import { brand } from "@/components/brand/assets";
import { Coin } from "@/components/brand/parts";
import { QuestList } from "@/components/brand/quest-list";
import { getProductUnavailableReason } from "@/domain/products/product-rules";
import { useResource } from "@/hooks/use-async-resource";
import { useWallet } from "@/hooks/use-wallet";
import { formatBRL, formatCreditsLabel } from "@/lib/format";
import { couponQueries, productQueries } from "@/services";
import type { Product } from "@/types";

const QUEST_LABEL = {
  signup: "Bônus de cadastro",
  email: "E-mail verificado",
  whatsapp: "Grupo do WhatsApp",
  instagram: "Instagram",
} as const;

/** Saldo, resumo do carrinho, conquistas e extrato da carteira deste navegador. */
export function AccountWalletSection({ cartProducts }: { cartProducts: readonly Product[] }) {
  const wallet = useWallet();
  const products = useResource(productQueries.list());
  const coupons = useResource(couponQueries.list());
  const done = wallet.quests.filter((quest) => quest.done);
  const progress = wallet.totalAvailable
    ? Math.round((wallet.earned / wallet.totalAvailable) * 100)
    : 0;
  const available = cartProducts.filter((product) => !getProductUnavailableReason(product));
  const total = available.reduce((sum, product) => sum + product.currentPrice, 0);

  const statement = [
    ...wallet.redemptions.map(({ itemKey, cost }) => {
      const [kind, id] = itemKey.split(":");
      const product = kind === "product" ? products.data?.find((item) => item.id === id) : null;
      const coupon = kind === "coupon" ? coupons.data?.find((item) => item.id === id) : null;
      return {
        key: itemKey,
        item: product?.name ?? coupon?.title ?? "Item fora do catálogo",
        origin: product?.store ?? coupon?.store ?? "—",
        value: -cost,
      };
    }),
    ...done.map((quest) => ({
      key: quest.id,
      item: QUEST_LABEL[quest.id],
      origin: "Conquista",
      value: quest.reward,
    })),
  ];

  return (
    <div className="tl grid gap-3 lg:grid-cols-[1.5fr_1fr] lg:gap-5">
      <section
        aria-label="Seu saldo"
        className="relative overflow-hidden rounded-[30px] bg-[var(--brand)] p-5 text-[var(--on-brand)] lg:p-8"
      >
        <img
          src={brand.lisoAchadoNeg}
          alt=""
          className="absolute -right-4 -top-2 size-28 lg:size-36"
        />
        <p className="m-0 text-sm font-semibold">Seu saldo</p>
        <p className="m-0 mt-3 flex items-center gap-3">
          <Coin className="!size-12" />
          <span className="disp text-[64px] leading-none">{wallet.balance}</span>
          <span className="disp text-2xl">{wallet.balance === 1 ? "crédito" : "créditos"}</span>
        </p>
        <div className="prog mt-4" aria-hidden="true">
          <span style={{ width: `${progress}%` }} />
        </div>
        <p className="m-0 mt-2 text-[13px]">
          {wallet.earned} de {formatCreditsLabel(wallet.totalAvailable)} grátis conquistados
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href="#conquistas-da-conta" className="tl-btn tl-btn--pop">
            Ganhar créditos
          </a>
          <button
            type="button"
            disabled
            className="tl-btn !bg-[var(--brand-deep)] !text-[var(--on-brand)]"
          >
            Comprar créditos — em breve
          </button>
        </div>
      </section>

      <section
        aria-label="Resumo do carrinho"
        className="flex flex-col gap-3 rounded-[30px] bg-[var(--ink)] p-5 text-[var(--surface)] lg:p-8"
      >
        <h2 className="disp m-0 text-[28px]">Meu carrinho</h2>
        <p className="m-0 flex items-baseline justify-between gap-3 text-sm">
          <span>
            {available.length} {available.length === 1 ? "oferta" : "ofertas"} · total aproximado
          </span>
          <strong className="disp whitespace-nowrap text-[28px]">{formatBRL(total)}</strong>
        </p>
        <Link to="/favoritos" className="tl-btn tl-btn--pop mt-auto">
          Ver carrinho
        </Link>
      </section>

      <section
        id="conquistas-da-conta"
        aria-label="Conquistas"
        className="flex flex-col gap-3 rounded-[30px] bg-[var(--tint)] p-3 lg:p-6"
      >
        <div className="flex items-baseline justify-between px-2 pt-1">
          <h2 className="disp m-0 text-2xl">Conquistas</h2>
          <span className="text-[13px] font-bold">
            {done.length} de {wallet.quests.length}
          </span>
        </div>
        <QuestList />
      </section>

      <section
        aria-label="Histórico de resgates"
        className="rounded-[30px] bg-[var(--surface)] p-5 lg:p-7"
      >
        <h2 className="disp m-0 text-2xl">Extrato de créditos</h2>
        {statement.length === 0 ? (
          <p className="mb-0 mt-3 text-sm text-[var(--ink-soft)]">Nenhum movimento ainda.</p>
        ) : (
          <ul className="m-0 mt-3 list-none p-0">
            {statement.map((row) => (
              <li
                key={row.key}
                className="flex items-center justify-between gap-3 border-b border-[var(--line)] py-2.5 text-sm last:border-0"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{row.item}</span>
                  <span className="block text-xs text-[var(--ink-soft)]">{row.origin}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5 font-bold">
                  {row.value > 0 ? `+${row.value}` : row.value} <Coin />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
