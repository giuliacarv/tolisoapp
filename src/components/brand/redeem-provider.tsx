import { useRouterState } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { SignUpForm } from "@/components/auth/signup-form";
import { productPriceLabel } from "@/domain/products/price-label";
import { useFavorites } from "@/hooks/use-favorites";
import { useWallet } from "@/hooks/use-wallet";
import { getProductRetailerLink } from "@/lib/catalog-links";
import { formatBRL, formatCreditsLabel } from "@/lib/format";
import type { Coupon, Product } from "@/types";

import { brand } from "./assets";
import { BrandDialog } from "./brand-dialog";
import { couponValue } from "./coupon-value";
import { Coin, StoreLogo } from "./parts";
import { QuestList } from "./quest-list";
import { RedeemContext } from "./redeem-context";

type Item = { kind: "product"; product: Product } | { kind: "coupon"; coupon: Coupon };

const itemKey = (item: Item) =>
  item.kind === "product" ? `product:${item.product.id}` : `coupon:${item.coupon.id}`;
const itemCost = (item: Item) =>
  item.kind === "product" ? item.product.creditsRequired : item.coupon.creditsRequired;

const QUEST_SHORT = {
  signup: "Cadastro",
  email: "E-mail",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
} as const;

export function RedeemProvider({ children }: { children: ReactNode }) {
  const [signUpOpen, setSignUpOpen] = useState(false);
  const [item, setItem] = useState<Item | null>(null);
  const wallet = useWallet();
  const { signedIn } = wallet;
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  // Navegar fecha os pop-ups (ex.: "Ler termos de uso" dentro do cadastro).
  useEffect(() => {
    setSignUpOpen(false);
    setItem(null);
  }, [pathname]);

  const openSignUp = useCallback(() => {
    setItem(null);
    setSignUpOpen(true);
  }, []);
  const start = useCallback(
    (next: Item) => (signedIn ? setItem(next) : openSignUp()),
    [signedIn, openSignUp],
  );
  const actions = useMemo(
    () => ({
      openSignUp,
      redeemProduct: (product: Product) => start({ kind: "product", product }),
      redeemCoupon: (coupon: Coupon) => start({ kind: "coupon", coupon }),
    }),
    [openSignUp, start],
  );

  const plan = item ? wallet.preview(itemKey(item), itemCost(item)) : null;

  return (
    <RedeemContext.Provider value={actions}>
      {children}

      <BrandDialog
        open={signUpOpen}
        onClose={() => setSignUpOpen(false)}
        variant="sheet"
        title={`Entre no clube e ganhe ${wallet.totalAvailable} créditos`}
      >
        <ul className="m-0 grid list-none grid-cols-4 gap-1.5 p-0 text-center">
          {wallet.quests.map((quest) => (
            <li key={quest.id} className="rounded-2xl bg-[var(--ground)] px-1 py-2.5">
              <strong className="flex items-center justify-center gap-1 text-[15px]">
                +{quest.reward} <Coin />
              </strong>
              <span className="block text-[11px] font-semibold">{QUEST_SHORT[quest.id]}</span>
              {quest.available ? null : (
                <span className="block text-[10px] text-[var(--ink-soft)]">em breve</span>
              )}
            </li>
          ))}
        </ul>
        <SignUpForm />
        <p className="m-0 text-center text-sm">
          Já tem conta?{" "}
          <a href="/entrar" className="font-bold text-[var(--brand)] underline">
            Entrar
          </a>
        </p>
      </BrandDialog>

      {item && plan?.status === "insufficient" ? (
        <BrandDialog
          open
          onClose={() => setItem(null)}
          variant="modal"
          title={`Faltam ${formatCreditsLabel(plan.missing)} para resgatar`}
          titleClassName="order-2"
        >
          <img src={brand.lisoDesconfiado} alt="" className="order-1 size-24" />
          <p className="order-3 m-0 text-[15px] text-[var(--ink-soft)]">
            Esse resgate precisa de {formatCreditsLabel(itemCost(item))} e você tem {wallet.balance}
            .
            {wallet.quests.some((quest) => !quest.done && quest.available)
              ? " Complete uma conquista para ganhar mais."
              : ""}
          </p>
          <div className="order-4">
            <QuestList onlyPending />
          </div>
          <button type="button" disabled className="tl-btn tl-btn--ghost order-5 opacity-70">
            Comprar créditos — em breve
          </button>
        </BrandDialog>
      ) : item && plan ? (
        <ConfirmRedeem
          item={item}
          already={plan.status === "already"}
          balance={wallet.balance}
          onConfirm={() => wallet.redeem(itemKey(item), itemCost(item))}
          onClose={() => setItem(null)}
        />
      ) : null}
    </RedeemContext.Provider>
  );
}

function ConfirmRedeem({
  item,
  already,
  balance,
  onConfirm,
  onClose,
}: {
  item: Item;
  already: boolean;
  balance: number;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const favorites = useFavorites();
  const cost = itemCost(item);
  const isProduct = item.kind === "product";
  const store = isProduct ? item.product.store : item.coupon.store;
  const link = item.kind === "product" ? getProductRetailerLink(item.product) : null;
  const href = item.kind === "product" ? link?.href : item.coupon.destinationUrl;
  const code = item.kind === "coupon" ? item.coupon.code : "";
  const revealed = already && !isProduct;

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Cupom copiado");
    } catch {
      toast.error("Não foi possível copiar. Selecione o código e copie.");
    }
  }

  return (
    <BrandDialog
      open
      onClose={onClose}
      variant="sheet"
      title={
        revealed
          ? "Seu cupom está liberado"
          : isProduct
            ? "Resgatar esta oferta?"
            : "Resgatar este cupom?"
      }
      titleClassName="order-2"
    >
      <div className="order-1 mt-8 flex items-center gap-3 rounded-3xl bg-[var(--ground)] p-2.5">
        {item.kind === "product" && item.product.image ? (
          <img
            src={item.product.image}
            alt=""
            className="size-[72px] shrink-0 rounded-2xl bg-[var(--tint)] object-contain p-2"
          />
        ) : (
          <StoreLogo store={store} className="!h-11 shrink-0" />
        )}
        <div className="min-w-0">
          <p className="m-0 text-xs font-semibold text-[var(--ink-soft)]">{store}</p>
          <p className="m-0 text-sm font-semibold">
            {item.kind === "product" ? item.product.name : item.coupon.title}
          </p>
          <p className="m-0 flex items-baseline gap-2">
            <span className="disp text-xl">
              {item.kind === "product" ? productPriceLabel(item.product) : couponValue(item.coupon)}
            </span>
            {item.kind === "product" && item.product.originalPrice > item.product.currentPrice ? (
              <span className="of2__old">{formatBRL(item.product.originalPrice)}</span>
            ) : null}
          </p>
        </div>
      </div>

      {revealed ? (
        <div className="order-3 flex items-center gap-2">
          <span className="cp2__code select-all">{code || "Sem código: o desconto é na loja"}</span>
          {code ? (
            <button type="button" className="tl-btn tl-btn--quiet" onClick={copy}>
              Copiar cupom
            </button>
          ) : null}
        </div>
      ) : (
        <dl className="order-3 m-0 flex flex-col gap-2.5 text-[15px]">
          <div className="flex justify-between">
            <dt>Custo</dt>
            <dd className="m-0 flex items-center gap-1.5 font-bold">
              <Coin /> {already ? "Já resgatado" : formatCreditsLabel(cost)}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt>Saldo depois do resgate</dt>
            <dd className="m-0 font-bold">
              {formatCreditsLabel(already ? balance : balance - cost)}
            </dd>
          </div>
        </dl>
      )}

      <p className="order-4 m-0 text-[13px] text-[var(--ink-soft)]">
        {isProduct
          ? `Você vai para a página da ${store}. Preço, frete e estoque podem mudar — confirme tudo antes de pagar.`
          : "Confira regras, validade e valor mínimo antes de finalizar a compra."}
        {link?.isAffiliate ? " Este é um link comissionado." : ""}
      </p>

      <div className="order-5 flex flex-col gap-3">
        {!isProduct && !revealed ? (
          <button type="button" className="tl-btn tl-btn--brand min-h-14" onClick={onConfirm}>
            Usar {formatCreditsLabel(cost)} e ver o cupom
          </button>
        ) : href ? (
          <a
            className="tl-btn tl-btn--brand min-h-14"
            href={href}
            target="_blank"
            rel={link?.rel ?? "noopener noreferrer"}
            onClick={() => {
              if (!isProduct) return;
              onConfirm();
              onClose();
            }}
          >
            {already || !isProduct
              ? "Ver na loja"
              : `Usar ${formatCreditsLabel(cost)} e ir pra loja`}
            <ExternalLink className="size-4" aria-hidden />
          </a>
        ) : null}
        {item.kind === "product" && !favorites.isFavorite(item.product.id) ? (
          <button
            type="button"
            className="tl-btn tl-btn--ghost"
            onClick={() => {
              favorites.toggleFavorite(item.product.id, item.product.symbolicFallback);
              toast.success("Achado guardado");
              onClose();
            }}
          >
            Guardar no carrinho
          </button>
        ) : null}
      </div>
    </BrandDialog>
  );
}
