import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronRight, Eye, ShieldCheck, Tag } from "lucide-react";
import { useState } from "react";

import { brand } from "@/components/brand/assets";
import { categoryArt } from "@/components/brand/category-visual";
import { CouponCard } from "@/components/brand/coupon-card";
import { OfferCard, OfferSkeleton } from "@/components/brand/offer-card";
import { Coin } from "@/components/brand/parts";
import { QuestList } from "@/components/brand/quest-list";
import { useRedeem } from "@/components/brand/redeem-context";
import { ProductModals } from "@/components/home/product-modals";
import { getCouponStatus } from "@/domain/coupons/coupon-rules";
import { getProductUnavailableReason } from "@/domain/products/product-rules";
import { useResource } from "@/hooks/use-async-resource";
import { useProductModals } from "@/hooks/use-product-modals";
import { useWallet } from "@/hooks/use-wallet";
import { formatBRL } from "@/lib/format";
import { endingLabel } from "@/lib/relative-date";
import { cn } from "@/lib/utils";
import { categoryQueries, couponQueries, productQueries } from "@/services";
import type { Category, Coupon, Product } from "@/types";

import { SolFooter } from "./sol-footer";

const OFFER_FILTERS = [
  { id: "discount", label: "Maior desconto" },
  { id: "today", label: "Termina hoje" },
  { id: "cheap", label: "Até R$ 100" },
] as const;
type OfferFilter = (typeof OFFER_FILTERS)[number]["id"];

const isAvailable = (product: Product) => !getProductUnavailableReason(product);

/** Disponíveis primeiro, do maior desconto para o menor. */
function rankProducts(products: Product[]) {
  return [...products].sort(
    (a, b) =>
      Number(isAvailable(b)) - Number(isAvailable(a)) ||
      b.discountPercentage - a.discountPercentage,
  );
}

const WRAP = "mx-auto w-full max-w-[1280px] lg:px-[clamp(20px,5.5vw,80px)]";
const H2_MOBILE = "disp m-0 text-[30px] leading-[0.95]";
const H2_RESPONSIVE = cn(H2_MOBILE, "lg:text-[72px] lg:leading-[0.92]");

function MobileMore({ to, children }: { to: string; children: string }) {
  return (
    <Link
      to={to}
      className="flex min-h-11 shrink-0 items-center gap-1 text-sm font-bold text-[var(--ink)] underline underline-offset-4 lg:hidden"
    >
      {children} <ChevronRight className="size-4" aria-hidden />
    </Link>
  );
}

function Hero({ highlight }: { highlight: Product | undefined }) {
  const wallet = useWallet();
  const { openSignUp } = useRedeem();
  const total = wallet.totalAvailable;

  return (
    <section
      aria-labelledby="hero-title"
      className={cn(WRAP, "order-1 grid grid-cols-2 gap-2.5 lg:grid-cols-12 lg:gap-4")}
    >
      <div className="relative col-span-2 flex flex-col gap-4 overflow-hidden rounded-[30px] bg-[var(--brand)] px-5 pb-5 pt-6 text-[var(--on-brand)] lg:col-span-8 lg:row-span-2 lg:min-h-[640px] lg:justify-between lg:gap-10 lg:rounded-[40px] lg:bg-[var(--sky)] lg:p-12 lg:pb-10 lg:text-[var(--ink)]">
        <img
          src={brand.seloInk}
          alt=""
          className="absolute -right-[18px] -top-4 size-[92px] rotate-[14deg] lg:hidden"
        />
        <img
          src={brand.selo}
          alt="O clube de quem não gosta de pagar caro"
          className="absolute right-9 top-9 z-10 hidden size-44 rotate-[14deg] lg:block"
        />
        <h1
          id="hero-title"
          className="disp m-0 max-w-[8ch] text-[46px] leading-[0.9] tracking-[-0.035em] lg:max-w-[9.5ch] lg:text-[clamp(64px,8.4vw,120px)]"
        >
          Tá barato ou ainda dá pra ficar mais barato?
        </h1>
        <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-center lg:gap-5">
          <p className="m-0 max-w-[30ch] text-[15px] !leading-[1.45] lg:max-w-[34ch] lg:text-[19px]">
            <span className="lg:hidden">
              {wallet.signedIn
                ? "Cupons e ofertas de várias lojas. Você decide se vale."
                : "Cupons e ofertas de várias lojas. Crie sua conta e comece com créditos grátis."}
            </span>
            <span className="hidden lg:inline">
              Cupons e ofertas de várias lojas, num lugar só. Você decide se vale.
            </span>
          </p>
          {wallet.signedIn ? (
            <Link to="/ofertas" className="tl-btn tl-btn--pop !min-h-[54px] lg:hidden">
              Ver achados
            </Link>
          ) : (
            <button
              type="button"
              onClick={openSignUp}
              className="tl-btn tl-btn--pop !min-h-[54px] !gap-2.5 !px-[18px] !text-base lg:hidden"
            >
              <Coin /> Criar conta e ganhar {total} créditos
            </button>
          )}
          <Link
            to="/ofertas"
            className="tl-btn hidden !bg-[var(--ink)] !text-[var(--surface)] lg:inline-flex"
          >
            Ver achados
          </Link>
        </div>
      </div>

      <div className="relative flex min-h-[184px] flex-col justify-between overflow-hidden rounded-[26px] bg-[var(--sky)] p-3.5 text-[var(--ink)] lg:col-span-4 lg:min-h-[312px] lg:rounded-[40px] lg:bg-[var(--tint)] lg:p-7">
        <span className="max-w-full self-start rounded-full bg-[var(--surface)] px-2.5 py-1 text-xs font-bold lg:bg-[var(--sky)] lg:px-3.5 lg:py-1.5 lg:text-sm">
          {highlight ? (
            "Achado do dia"
          ) : (
            <>
              Garimpo pescapromo
              <wbr />
              .com
            </>
          )}
        </span>
        {highlight ? (
          <>
            <img
              src={highlight.image}
              alt=""
              className="absolute -right-3 top-7 w-[92px] rotate-[10deg] rounded-2xl lg:right-[-10px] lg:top-2.5 lg:w-[48%]"
            />
            {highlight.discountPercentage > 0 ? (
              <span className="tl-sticker !absolute right-8 top-[42%] z-10 hidden lg:inline-grid">
                <span>-{highlight.discountPercentage}%</span>
              </span>
            ) : null}
            <Link
              to="/ofertas/$slug"
              params={{ slug: highlight.slug }}
              className="relative -rotate-[5deg] self-stretch rounded-2xl bg-[var(--surface)] px-3 py-2.5 text-[var(--ink)] no-underline shadow-[0_4px_0_0_var(--ink)] lg:self-start lg:rounded-3xl lg:px-6 lg:py-[18px]"
            >
              <span className="hidden text-[13px] font-medium text-[var(--ink-soft)] lg:block">
                {highlight.name} · {highlight.store}
              </span>
              {highlight.originalPrice > highlight.currentPrice ? (
                <span className="strike text-xs font-semibold text-[var(--ink-soft)] lg:text-lg">
                  {formatBRL(highlight.originalPrice)}
                </span>
              ) : null}
              <span className="pulo disp !block text-[28px] leading-none text-[var(--brand)] lg:text-[52px]">
                {formatBRL(highlight.currentPrice)}
              </span>
            </Link>
          </>
        ) : (
          <img src={brand.bateia} alt="" className="mx-auto w-full max-w-[220px]" />
        )}
      </div>

      <Link
        to="/cupons"
        className="relative flex min-h-[184px] flex-col justify-between overflow-hidden rounded-[26px] bg-[var(--pop)] p-3.5 text-[var(--on-pop)] no-underline lg:hidden"
      >
        <span className="disp text-[22px] leading-[0.95]">Cupons por loja</span>
        <span className="flex flex-col gap-1">
          <span className="text-[13px] font-semibold">Confira as regras antes de usar</span>
          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-[var(--ink)] px-3 py-2 text-[13px] font-bold text-[var(--surface)]">
            Ver cupons <ChevronRight className="size-3.5" aria-hidden />
          </span>
        </span>
      </Link>

      <div className="relative hidden min-h-[312px] flex-col gap-3.5 overflow-hidden rounded-[40px] bg-[var(--candy)] p-7 text-[var(--on-candy)] lg:col-span-4 lg:flex">
        <p className="disp m-0 max-w-[10ch] text-[32px] leading-none">
          Seus primeiros {total} créditos são por nossa conta.
        </p>
        <span className="relative z-10 max-w-[24ch] text-sm">
          Complete as conquistas e use os créditos para resgatar cupons e ofertas.
        </span>
        {wallet.signedIn ? (
          <Link
            to="/minha-conta"
            className="tl-btn relative z-10 mt-auto self-start !bg-[var(--ink)] !text-[var(--surface)]"
          >
            Ver meu saldo
          </Link>
        ) : (
          <button
            type="button"
            onClick={openSignUp}
            className="tl-btn relative z-10 mt-auto self-start !bg-[var(--ink)] !text-[var(--surface)]"
          >
            Criar conta grátis
          </button>
        )}
        <img src={brand.lisoAchado} alt="" className="absolute -bottom-8 -right-4 size-40" />
      </div>
    </section>
  );
}

function Ticker({ products }: { products: Product[] }) {
  const deals = products
    .filter((product) => isAvailable(product) && product.discountPercentage > 0)
    .slice(0, 6)
    .map(
      (product) =>
        `${product.name.split(" ").slice(0, 3).join(" ")} -${product.discountPercentage}%`,
    );
  const phrases = deals.length ? deals : ["Todo mundo fica liso", "Só não precisa pagar caro"];
  const track = Array.from({ length: 6 }, () => phrases).flat();

  return (
    <div
      aria-hidden="true"
      className="order-2 -mx-6 -my-1.5 -rotate-[3deg] overflow-hidden bg-[var(--ink)] py-[11px] text-[var(--surface)] lg:-mx-10 lg:my-4 lg:-rotate-2 lg:py-[18px]"
    >
      <div className="disp flex gap-3 whitespace-nowrap pl-5 text-lg lg:gap-[18px] lg:text-[26px]">
        {track.map((phrase, index) => (
          <span key={index} className="inline-flex items-center gap-3 lg:gap-[18px]">
            {phrase}
            <span>✸</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function CategoryBlocks({ categories }: { categories: Category[] }) {
  return (
    <section
      id="sol-categorias"
      aria-labelledby="home-categories"
      className={cn(WRAP, "order-6 flex flex-col gap-3.5 lg:order-3 lg:gap-9")}
    >
      <div className="flex items-end justify-between gap-3 px-1 lg:px-0">
        <h2 id="home-categories" className={cn(H2_RESPONSIVE, "lg:max-w-[12ch]")}>
          Garimpe por categoria
        </h2>
        <MobileMore to="/categorias">Todas</MobileMore>
        <Link to="/ofertas" className="tl-btn tl-btn--ghost hidden lg:inline-flex">
          Explorar catálogo completo
        </Link>
      </div>
      <nav
        aria-label="Categorias principais"
        className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-4"
      >
        {categories.slice(0, 5).map((category, index) => {
          const art = categoryArt(category.iconName);
          const main = index === 0;
          return (
            <Link
              key={category.id}
              to="/categorias/$slug"
              params={{ slug: category.slug }}
              className={cn(
                "relative flex flex-col justify-between gap-4 overflow-hidden rounded-3xl p-4 no-underline lg:p-6",
                art.tone,
                main
                  ? "col-span-2 min-h-[170px] lg:row-span-2 lg:min-h-[440px] lg:rounded-[40px] lg:p-8"
                  : "min-h-[132px] lg:min-h-[212px] lg:rounded-[28px]",
              )}
            >
              <span className="relative z-10 flex max-w-[70%] flex-col gap-1">
                <span
                  className={cn(
                    "disp leading-none",
                    main ? "text-[40px] lg:text-[52px]" : "text-[22px] lg:text-[28px]",
                  )}
                >
                  {category.label}
                </span>
                <span className="hidden text-sm font-medium lg:block">{category.description}</span>
              </span>
              <img
                src={art.glyph}
                alt=""
                className={cn(
                  "absolute -bottom-4 -right-3.5 -rotate-[10deg]",
                  main ? "w-[46%] lg:w-[70%]" : "w-[62%] lg:w-[52%]",
                )}
              />
              <span className="relative z-10 hidden size-11 place-items-center rounded-full bg-[var(--surface)] text-[var(--ink)] lg:grid">
                <ArrowUpRight className="size-5" aria-hidden />
              </span>
            </Link>
          );
        })}
      </nav>
    </section>
  );
}

function Steps() {
  const steps = [
    {
      title: "Busque ou navegue",
      text: "Encontre achados e cupons por categoria, loja ou busca.",
      foot: "A gente garimpa",
    },
    {
      title: "Guarde e some",
      text: "Junte tudo no carrinho e veja quanto vai pagar nas lojas e quantos créditos vai usar.",
      foot: "Você decide",
    },
    {
      title: "Resgate e compre na loja",
      text: "Use créditos para revelar o cupom ou abrir a oferta. A compra acontece na loja.",
      foot: "A loja entrega",
    },
  ];

  return (
    <section aria-labelledby="home-steps" className="band-white on-white order-6 hidden lg:block">
      <div className={cn(WRAP, "flex flex-col gap-11 py-24")}>
        <div className="flex items-end justify-between gap-6">
          <h2 id="home-steps" className={cn(H2_RESPONSIVE, "max-w-[18ch]")}>
            Você já trabalhou para ganhar seu dinheiro. Deixa o garimpo com a gente.
          </h2>
          <img src={brand.bateia} alt="" className="w-[280px]" />
        </div>
        <ol className="m-0 grid list-none grid-cols-3 gap-6 p-0">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="flex flex-col gap-[18px] rounded-[28px] bg-[var(--tint)] p-7"
            >
              <span className="disp grid size-[72px] place-items-center rounded-full bg-[var(--surface)] text-4xl shadow-[inset_0_0_0_2px_var(--ink)]">
                {index + 1}
              </span>
              <h3 className="disp m-0 text-[28px] leading-none">{step.title}</h3>
              <p className="m-0 flex-1 text-[17px] !leading-normal text-[var(--ink-soft)]">
                {step.text}
              </p>
              <p className="m-0 border-t border-[var(--line)] pt-3.5 text-sm font-semibold text-[var(--brand)]">
                {step.foot}
              </p>
            </li>
          ))}
        </ol>
        <Link to="/ofertas" className="tl-btn tl-btn--pop self-start">
          Encontrar meu próximo achado
        </Link>
      </div>
    </section>
  );
}

const TRUST = [
  {
    Icon: ShieldCheck,
    title: "Seu dinheiro continua sob seu controle.",
    text: "Você decide se vale a pena comprar, quando e onde.",
  },
  {
    Icon: Eye,
    title: "Confira antes de comprar",
    text: "Preço, disponibilidade, frete, validade e condições podem mudar. Confirme tudo com a loja.",
  },
  {
    Icon: Tag,
    title: "Compra na loja",
    text: "O pagamento, a entrega, a garantia e o atendimento do pedido ficam com o vendedor.",
  },
];

function Trust() {
  return (
    <>
      <section
        aria-labelledby="home-trust-mobile"
        className="order-7 flex flex-col gap-3.5 rounded-[30px] bg-[var(--surface)] px-[18px] py-[22px] lg:hidden"
      >
        <h2 id="home-trust-mobile" className="disp m-0 text-[26px] leading-[0.95]">
          Nem todo desconto merece o seu dinheiro.
        </h2>
        <ul className="m-0 flex list-none flex-col gap-3 p-0 text-sm">
          {TRUST.map(({ Icon, title, text }) => (
            <li key={title} className="flex gap-2.5 !leading-[1.45]">
              <Icon className="size-5 shrink-0 text-[var(--brand)]" aria-hidden />
              <span>
                <strong>{title}</strong> {text}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="home-trust" className="order-7 hidden px-4 lg:block">
        <div className="relative overflow-hidden rounded-[40px] bg-[var(--ink)] py-24 text-[var(--surface)]">
          <div className={cn(WRAP, "grid grid-cols-12 gap-x-6")}>
            <img
              src={brand.lisoDesconfiadoNeg}
              alt=""
              className="absolute -bottom-20 left-[calc(clamp(20px,5.5vw,80px)-40px)] size-[360px]"
            />
            <div className="col-span-8 col-start-5 flex min-w-0 flex-col gap-6">
              <span className="text-base font-semibold text-[var(--sky)]">
                Nem todo desconto merece o seu dinheiro
              </span>
              <h2 id="home-trust" className="disp m-0 text-[72px] leading-[0.92]">
                Tem promoção que só é boa pra quem vende.
              </h2>
              <p className="m-0 max-w-[52ch] text-[19px] !leading-[1.55]">
                Preço riscado não é garantia de economia. Cupom anunciado nem sempre funciona. E uma
                etiqueta enorme de desconto não significa que você encontrou um bom negócio.
              </p>
              <div className="grid grid-cols-3 gap-6 pt-2">
                {TRUST.map(({ Icon, title, text }) => (
                  <div key={title} className="flex flex-col gap-2">
                    <Icon className="size-5 text-[var(--sky)]" aria-hidden />
                    <strong className="text-lg">{title}</strong>
                    <span className="text-[15px] opacity-85">{text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export interface Homepage3InitialData {
  readonly products?: Product[];
  readonly coupons?: Coupon[];
  readonly categories?: Category[];
}

/** Home do pescapromo.com — redesign v4 (tema Feira Festa). */
export function Homepage3View({ initialData }: { readonly initialData?: Homepage3InitialData }) {
  const products = useResource({
    ...productQueries.list(),
    ...(initialData?.products !== undefined ? { initialData: initialData.products } : {}),
  });
  const coupons = useResource({
    ...couponQueries.list(),
    ...(initialData?.coupons !== undefined ? { initialData: initialData.coupons } : {}),
  });
  const categories = useResource({
    ...categoryQueries.list(),
    ...(initialData?.categories !== undefined ? { initialData: initialData.categories } : {}),
  });
  const wallet = useWallet();
  const modals = useProductModals();
  const [filter, setFilter] = useState<OfferFilter>("discount");

  const ranked = rankProducts(products.data ?? []);
  const highlight = ranked.find(
    (product) => isAvailable(product) && product.discountPercentage > 0 && product.image,
  );
  const filtered = ranked.filter((product) => {
    if (filter === "today") return endingLabel(product.expiresAt) === "Termina hoje";
    if (filter === "cheap") return isAvailable(product) && product.currentPrice <= 100;
    return true;
  });
  const working = (coupons.data ?? [])
    .filter((coupon) => getCouponStatus(coupon) === "validated")
    .slice(0, 4);
  const allVerified =
    filtered.length > 0 &&
    filtered.every((product) => product.verified && !product.symbolicFallback);

  return (
    <div className="theme-solaris tl overflow-x-clip bg-[var(--ground)] text-[var(--ink)]">
      <main
        id="sol-conteudo"
        tabIndex={-1}
        className="flex flex-col gap-7 px-3 pt-3.5 lg:gap-24 lg:px-0 lg:pt-2"
      >
        <Hero highlight={highlight} />
        <Ticker products={ranked} />

        <section
          id="sol-cupons"
          aria-labelledby="home-coupons"
          className={cn("order-3 lg:order-5 lg:block lg:px-4", working.length === 0 && "hidden")}
        >
          <div className="coupon-band band-white on-white -mx-3 flex flex-col gap-3.5 px-3 pb-[22px] pt-[26px] lg:mx-0 lg:gap-14 lg:rounded-[40px] lg:!bg-[var(--brand)] lg:px-0 lg:py-[88px] lg:text-[var(--on-brand)]">
            <div className={cn(WRAP, "flex items-end justify-between gap-3 px-1 lg:gap-6")}>
              <div className="flex flex-col gap-4">
                <span className="hidden text-base font-semibold opacity-80 lg:block">
                  Antes de finalizar o carrinho
                </span>
                <h2 id="home-coupons" className={cn(H2_RESPONSIVE, "lg:max-w-[12ch]")}>
                  <span className="lg:hidden">Cupons que estão funcionando</span>
                  <span className="hidden lg:inline">Antes de pagar, procura um cupom.</span>
                </h2>
                <p className="m-0 hidden max-w-[44ch] text-[19px] !leading-normal lg:block">
                  Já sabe o que vai comprar? Encontre cupons por loja e confira as condições para
                  pagar menos.
                </p>
              </div>
              <MobileMore to="/cupons">Todos</MobileMore>
              <Link to="/cupons" className="tl-btn tl-btn--pop hidden lg:inline-flex">
                Ver todos os cupons
              </Link>
            </div>
            {working.length > 0 ? (
              <ul
                className={cn(
                  WRAP,
                  "m-0 flex list-none gap-2.5 overflow-x-auto p-0 pb-1.5 lg:grid lg:grid-cols-4 lg:gap-3.5 lg:overflow-visible",
                )}
              >
                {working.map((coupon) => (
                  <li key={coupon.id} className="w-[300px] shrink-0 lg:w-auto">
                    <CouponCard coupon={coupon} />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </section>

        <section
          id="sol-ofertas"
          aria-labelledby="home-offers"
          className="on-white-lg order-4 lg:bg-[var(--surface)] lg:py-[88px]"
        >
          <div className={cn(WRAP, "flex flex-col gap-3.5 lg:gap-9")}>
            <div className="flex items-end justify-between gap-3 px-1 lg:px-0">
              <div className="flex flex-col gap-3">
                <span className="hidden text-base font-semibold text-[var(--brand)] lg:block">
                  Garimpo pescapromo.com
                </span>
                <h2 id="home-offers" className={cn(H2_RESPONSIVE, "lg:max-w-[15ch]")}>
                  <span className="lg:hidden">
                    {allVerified ? "Achados verificados" : "Achados do garimpo"}
                  </span>
                  <span className="hidden lg:inline">
                    Achados que fazem seu dinheiro valer mais.
                  </span>
                </h2>
              </div>
              <MobileMore to="/ofertas">Ver mais</MobileMore>
              <Link to="/ofertas" className="tl-btn tl-btn--ghost hidden lg:inline-flex">
                Ver todas as ofertas
              </Link>
            </div>

            <div
              role="group"
              aria-label="Filtrar achados"
              className="flex gap-1.5 overflow-x-auto lg:hidden"
            >
              {OFFER_FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="tl-chip !min-h-11 shrink-0"
                  aria-pressed={filter === item.id}
                  onClick={() => setFilter(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {products.status === "error" ? (
              <div role="alert" className="rounded-3xl bg-[var(--surface)] p-5">
                <p className="m-0 mb-3 font-semibold">Não conseguimos carregar as ofertas agora.</p>
                <button type="button" className="tl-btn tl-btn--ghost" onClick={products.refetch}>
                  Tentar novamente
                </button>
              </div>
            ) : products.status === "loading" ? (
              <div
                role="status"
                aria-label="Carregando ofertas"
                className="grid grid-cols-2 gap-2.5 lg:grid-cols-5 lg:gap-4"
              >
                {Array.from({ length: 4 }, (_, index) => (
                  <OfferSkeleton key={index} />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <p className="m-0 px-1 text-sm text-[var(--ink-soft)]">
                Nada neste filtro agora. Experimente “Maior desconto”.
              </p>
            ) : (
              <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0 lg:grid-cols-5 lg:gap-4">
                {filtered.slice(0, 5).map((product, index) => (
                  <li key={product.id} className={cn("min-w-0", index === 4 && "hidden lg:block")}>
                    <OfferCard product={product} onDetails={modals.openDetails} />
                  </li>
                ))}
              </ul>
            )}
            <Link to="/ofertas" className="tl-btn tl-btn--ghost lg:hidden">
              Ver todos os achados
            </Link>
          </div>
        </section>

        <section
          aria-labelledby="home-quests"
          className="order-5 flex flex-col gap-3.5 rounded-[30px] bg-[var(--ink)] px-4 pb-4 pt-[22px] text-[var(--surface)] lg:hidden"
        >
          <div className="flex items-center gap-3 px-1">
            <img src={brand.lisoAchadoNeg} alt="" className="size-16" />
            <h2 id="home-quests" className="disp m-0 text-[28px] leading-[0.95]">
              Seus primeiros {wallet.totalAvailable} créditos são por nossa conta
            </h2>
          </div>
          <p className="m-0 px-1 text-sm">
            Cada resgate de cupom ou oferta usa créditos. Complete as conquistas e ganhe os seus.
          </p>
          <QuestList />
        </section>

        <CategoryBlocks categories={categories.data ?? []} />
        <Steps />
        <Trust />
      </main>

      <SolFooter />
      <ProductModals modals={modals} />
    </div>
  );
}
