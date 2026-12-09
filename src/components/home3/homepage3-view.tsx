import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronRight, Eye, ShieldCheck, Tag } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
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
import { DEFAULT_HOME_TICKER, resolveTickerPhrases } from "@/domain/home/ticker";
import { useProductModals } from "@/hooks/use-product-modals";
import { useWallet } from "@/hooks/use-wallet";
import { formatBRL } from "@/lib/format";
import { endingLabel } from "@/lib/relative-date";
import { cn } from "@/lib/utils";
import { categoryQueries, couponQueries, productQueries } from "@/services";
import { getHomeTicker } from "@/services/home-ticker-service";
import type { Category, Product } from "@/types";

import { OfferCarousel } from "./offer-carousel";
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

/** Mesma largura do header de busca (.wrap): 90% da tela no desktop. */
const WRAP = "mx-auto w-full lg:w-[90%] lg:max-w-[180rem]";
const H2_MOBILE = "disp m-0 text-[30px] leading-[0.95]";
/** Títulos escalam pela largura e pela altura da tela: cada dobra cabe sem rolagem. */
const H2_RESPONSIVE = cn(
  H2_MOBILE,
  "lg:text-[clamp(44px,min(4.4vw,7.4svh),104px)] lg:leading-[0.92]",
);
/** Altura útil da dobra no desktop: tela menos o header fixo. */
const FOLD = "lg:min-h-[calc(100svh-var(--header-compact,6.5rem))]";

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
      className={cn(
        WRAP,
        "order-1 grid grid-cols-2 gap-2.5 lg:h-[calc(100svh-var(--header-full,14.75rem)-0.75rem)] lg:max-h-[70rem] lg:min-h-[30rem] lg:grid-cols-12 lg:grid-rows-2 lg:gap-4",
      )}
    >
      <div className="relative col-span-2 flex flex-col gap-4 overflow-hidden rounded-[30px] bg-[var(--brand)] px-5 pb-5 pt-6 text-[var(--on-brand)] lg:col-span-8 lg:row-span-2 lg:min-h-0 lg:justify-between lg:gap-[clamp(1rem,3svh,2.5rem)] lg:rounded-[40px] lg:bg-[var(--sky)] lg:p-[clamp(1.75rem,min(3vw,5svh),3.5rem)] lg:text-[var(--ink)]">
        <img
          src={brand.seloInk}
          alt=""
          className="absolute -right-[18px] -top-4 size-[92px] rotate-[14deg] lg:hidden"
        />
        <img
          src={brand.selo}
          alt="O clube de quem não gosta de pagar caro"
          className="absolute right-[clamp(1.25rem,2.4vw,3rem)] top-[clamp(1.25rem,2.4vw,3rem)] z-10 hidden size-[clamp(7rem,min(11vw,22svh),13rem)] rotate-[14deg] lg:block"
        />
        <h1
          id="hero-title"
          className="disp m-0 max-w-[8ch] text-[46px] leading-[0.9] tracking-[-0.035em] lg:max-w-[9.5ch] lg:text-[clamp(52px,min(6.4vw,11.5svh),168px)]"
        >
          Tá barato ou ainda dá pra ficar mais barato?
        </h1>
        <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-center lg:gap-5">
          <p className="m-0 max-w-[30ch] text-[15px] !leading-[1.45] lg:max-w-[38ch] lg:text-[clamp(16px,1.1vw,22px)]">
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

      <div className="relative flex min-h-[184px] flex-col justify-between overflow-hidden rounded-[26px] bg-[var(--sky)] p-3.5 text-[var(--ink)] lg:col-span-4 lg:min-h-0 lg:rounded-[40px] lg:bg-[var(--tint)] lg:p-[clamp(1.25rem,1.6vw,2rem)]">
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
              className="absolute -right-3 top-7 w-[92px] rotate-[10deg] rounded-2xl lg:right-[-10px] lg:top-2.5 lg:h-[62%] lg:w-auto"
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
              <span className="pulo disp !block text-[28px] leading-none text-[var(--brand)] lg:text-[clamp(36px,min(3vw,6svh),72px)]">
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

      <div className="relative hidden min-h-0 flex-col gap-3 overflow-hidden rounded-[40px] bg-[var(--candy)] p-[clamp(1.25rem,1.6vw,2rem)] text-[var(--on-candy)] lg:col-span-4 lg:flex">
        <p className="disp m-0 max-w-[12ch] text-[clamp(26px,min(2.1vw,4.4svh),48px)] leading-none">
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
        <img
          src={brand.lisoAchado}
          alt=""
          className="absolute -bottom-[12%] -right-4 size-[clamp(7rem,min(10vw,22svh),13rem)]"
        />
      </div>
    </section>
  );
}

function Ticker({ phrases }: { phrases: string[] }) {
  // Cada metade da trilha precisa cobrir a tela inteira para o laço não mostrar emenda.
  const repeat = Math.max(1, Math.ceil(10 / phrases.length));
  const half = Array.from({ length: repeat }, () => phrases).flat();
  const duration = `${Math.max(24, half.length * 4)}s`;

  return (
    <div
      aria-hidden="true"
      className="order-2 -mx-6 -my-1.5 -rotate-[3deg] overflow-hidden bg-[var(--ink)] py-[11px] text-[var(--surface)] lg:-mx-10 lg:my-0 lg:-rotate-2 lg:py-[18px]"
    >
      <div
        className="tl-marquee disp flex whitespace-nowrap text-lg lg:text-[26px]"
        style={{ "--marquee-duration": duration } as React.CSSProperties}
      >
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 gap-3 pr-3 lg:gap-[18px] lg:pr-[18px]">
            {half.map((phrase, index) => (
              <span key={index} className="inline-flex items-center gap-3 lg:gap-[18px]">
                {phrase}
                <span>✸</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Atalhos reais que completam o mosaico quando faltam categorias para fechar a grade. */
const EXTRA_BLOCKS = [
  {
    id: "cupons",
    label: "Cupons por loja",
    description: "Códigos com regras e validade à vista.",
    to: "/cupons",
    tone: "bg-[var(--brand)] text-[var(--on-brand)]",
    glyph: brand.cupom,
  },
  {
    id: "catalogo",
    label: "Catálogo completo",
    description: "Todos os achados ativos num lugar só.",
    to: "/ofertas",
    tone: "bg-[var(--sky)] text-[var(--on-sky)]",
    glyph: brand.stickerAchado,
  },
  {
    id: "categorias",
    label: "Todas as categorias",
    description: "O mapa completo do garimpo.",
    to: "/categorias",
    tone: "bg-[var(--coin)] text-[var(--surface)]",
    glyph: brand.etiqueta,
  },
] as const;

/** Quantos atalhos fecham a grade de 4 colunas (o bloco principal ocupa 2×2). */
function extraBlockCount(smallCount: number) {
  const missing = smallCount <= 4 ? 4 - smallCount : (4 - ((smallCount - 4) % 4)) % 4;
  return Math.min(missing, EXTRA_BLOCKS.length);
}

const TILE =
  "group relative flex flex-col justify-between gap-4 overflow-hidden rounded-3xl p-4 no-underline lg:rounded-[28px] lg:p-[clamp(1.1rem,1.4vw,1.75rem)]";
const TILE_ARROW =
  "relative z-10 hidden size-11 shrink-0 place-items-center rounded-full bg-[var(--surface)] text-[var(--ink)] transition-transform group-hover:rotate-45 lg:grid";
const GLYPH = "pointer-events-none absolute transition-transform duration-300 ease-out";

function CategoryBlocks({ categories }: { categories: Category[] }) {
  const extras = EXTRA_BLOCKS.slice(0, extraBlockCount(Math.max(0, categories.length - 1)));
  // No celular (2 colunas) um atalho fecha a última linha quando sobra uma categoria.
  const mobileExtras = Math.max(0, categories.length - 1) % 2;

  return (
    <section
      id="sol-categorias"
      aria-labelledby="home-categories"
      className={cn(
        WRAP,
        "order-6 flex flex-col gap-3.5 lg:order-3 lg:gap-[clamp(1.5rem,4svh,2.75rem)]",
      )}
    >
      <div className="flex items-end justify-between gap-3 px-1 lg:gap-12 lg:px-0">
        <h2 id="home-categories" className={cn(H2_RESPONSIVE, "lg:shrink-0")}>
          Garimpe por categoria
        </h2>
        <p className="m-0 hidden max-w-[46ch] text-right text-[clamp(16px,1.1vw,22px)] !leading-snug text-[var(--ink-soft)] lg:block">
          Achados de várias lojas, separados por categoria e com preço, loja e data da checagem à
          vista. Menos tempo procurando, mais tempo decidindo.
        </p>
        <MobileMore to="/categorias">Todas</MobileMore>
      </div>
      <nav
        aria-label="Categorias principais"
        className="grid grid-cols-2 gap-2.5 lg:auto-rows-[clamp(8.5rem,17.5svh,16rem)] lg:grid-cols-4 lg:gap-4"
      >
        {categories.map((category, index) => {
          const art = categoryArt(category.iconName);
          const main = index === 0;
          return (
            <Link
              key={category.id}
              to="/ofertas"
              search={{ q: category.label }}
              className={cn(
                TILE,
                art.tone,
                main
                  ? "col-span-2 min-h-[170px] lg:row-span-2 lg:min-h-0 lg:rounded-[40px] lg:p-[clamp(1.5rem,2.2vw,2.75rem)]"
                  : "min-h-[132px] lg:min-h-0",
              )}
            >
              <span className="pointer-events-none absolute -bottom-1/4 -right-[18%] aspect-square w-[78%] rounded-full bg-white/15" />
              <span className="relative z-10 flex max-w-[78%] flex-col gap-1.5 lg:max-w-[58%]">
                <span
                  className={cn(
                    "disp leading-[0.95] [overflow-wrap:normal]",
                    main
                      ? "text-[40px] lg:text-[clamp(44px,min(3.6vw,7svh),88px)]"
                      : "text-[20px] lg:text-[clamp(24px,min(1.75vw,3.6svh),40px)]",
                  )}
                >
                  {category.label}
                </span>
                <span
                  className={cn(
                    "hidden font-medium opacity-85",
                    main ? "max-w-[28ch] text-[clamp(15px,1vw,20px)] lg:block" : "text-sm xl:block",
                  )}
                >
                  {category.description}
                </span>
              </span>
              {main && art.accent ? (
                <img
                  src={art.accent}
                  alt=""
                  className={cn(
                    GLYPH,
                    "bottom-[4%] right-[42%] h-[38%] w-auto max-w-[30%] -rotate-[16deg] group-hover:-rotate-[22deg]",
                  )}
                />
              ) : null}
              {/* Glifo dimensionado pela altura do bloco: sai pelo canto inferior direito. */}
              <img
                src={art.glyph}
                alt=""
                className={cn(
                  GLYPH,
                  "-rotate-[10deg] group-hover:-rotate-[4deg] group-hover:scale-105",
                  main
                    ? "-bottom-[12%] -right-[6%] h-[96%] w-auto max-w-[58%]"
                    : "-bottom-[18%] -right-[8%] h-[78%] w-auto max-w-[56%] lg:h-[105%]",
                )}
              />
              <span className={cn(TILE_ARROW, !main && "[@media(max-height:960px)]:!hidden")}>
                <ArrowUpRight className="size-5" aria-hidden />
              </span>
            </Link>
          );
        })}
        {extras.map((block, index) => (
          <Link
            key={block.id}
            to={block.to}
            className={cn(
              TILE,
              block.tone,
              "min-h-[132px] lg:min-h-0",
              index < mobileExtras ? "flex" : "hidden lg:flex",
            )}
          >
            <span className="pointer-events-none absolute -bottom-1/4 -right-[18%] aspect-square w-[78%] rounded-full bg-white/15" />
            <span className="relative z-10 flex max-w-[78%] flex-col gap-1.5 lg:max-w-[62%]">
              <span className="disp text-[20px] leading-[0.95] lg:text-[clamp(24px,min(1.75vw,3.6svh),40px)]">
                {block.label}
              </span>
              <span className="hidden text-sm font-medium opacity-85 xl:block">
                {block.description}
              </span>
            </span>
            <img
              src={block.glyph}
              alt=""
              className={cn(
                GLYPH,
                "-bottom-[18%] -right-[10%] h-[78%] w-auto max-w-[56%] -rotate-[10deg] lg:h-[100%] group-hover:-rotate-[4deg] group-hover:scale-105",
              )}
            />
            <span className={cn(TILE_ARROW, "[@media(max-height:960px)]:!hidden")}>
              <ArrowUpRight className="size-5" aria-hidden />
            </span>
          </Link>
        ))}
      </nav>
      <Link to="/ofertas" className="tl-btn tl-btn--ghost hidden self-center lg:inline-flex">
        Explorar catálogo completo
      </Link>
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
    <section
      aria-labelledby="home-steps"
      className={cn("band-white on-white order-6 hidden lg:flex lg:items-center", FOLD)}
    >
      <div
        className={cn(
          WRAP,
          "flex flex-col gap-[clamp(1.25rem,4svh,3rem)] py-[clamp(2rem,5svh,5rem)]",
        )}
      >
        <div className="flex items-center justify-between gap-8">
          <div className="flex flex-col items-start gap-[clamp(1rem,3svh,1.75rem)]">
            <h2 id="home-steps" className={cn(H2_RESPONSIVE, "max-w-[24ch]")}>
              Você já trabalhou para ganhar seu dinheiro! Agora deixa o garimpo com a gente.
            </h2>
            <Link to="/ofertas" className="tl-btn tl-btn--pop">
              Encontrar meu próximo achado
            </Link>
          </div>
          <img src={brand.bateia} alt="" className="h-[clamp(7rem,24svh,16rem)] w-auto shrink-0" />
        </div>
        <ol className="m-0 grid list-none grid-cols-3 gap-[clamp(1rem,1.6vw,2rem)] p-0">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="flex flex-col gap-[clamp(0.6rem,1.6svh,1.1rem)] rounded-[28px] bg-[var(--tint)] p-[clamp(1.25rem,1.6vw,2rem)]"
            >
              <div className="flex items-center gap-3.5">
                <span className="disp grid size-[clamp(2.75rem,6svh,4rem)] shrink-0 place-items-center rounded-full bg-[var(--pop)] text-[clamp(1.4rem,3.2svh,2rem)]">
                  {index + 1}
                </span>
                <h3 className="disp m-0 text-[clamp(22px,min(1.7vw,3.6svh),36px)] leading-none">
                  {step.title}
                </h3>
              </div>
              <p className="m-0 flex-1 text-[clamp(15px,1vw,19px)] !leading-normal text-[var(--ink-soft)]">
                {step.text}
              </p>
              <p className="m-0 border-t border-[var(--line)] pt-3 text-sm font-semibold text-[var(--brand)]">
                {step.foot}
              </p>
            </li>
          ))}
        </ol>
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
        <div
          className={cn(
            "relative flex items-center overflow-hidden rounded-[40px] bg-[var(--ink)] text-[var(--surface)]",
            "lg:min-h-[min(calc(100svh-var(--header-compact,6.5rem)),56rem)]",
          )}
        >
          {/* Mascote ocupa toda a coluna esquerda e some pela borda inferior. */}
          <img
            src={brand.lisoDesconfiadoNeg}
            alt=""
            className="pointer-events-none absolute left-[-6%] top-[-4%] h-[min(105%,40vw)] w-auto max-w-none xl:left-[-4%] xl:top-[-9%] xl:h-[min(125%,66vw)]"
          />
          <div
            className={cn(
              WRAP,
              "relative grid grid-cols-12 gap-x-[clamp(1.5rem,2vw,3rem)] py-[clamp(2rem,6svh,5.5rem)]",
            )}
          >
            <div className="col-span-7 col-start-6 flex min-w-0 flex-col gap-[clamp(0.75rem,2.4svh,1.75rem)]">
              <span className="text-[clamp(15px,1vw,19px)] font-semibold text-[var(--sky)]">
                Nem todo desconto merece o seu dinheiro
              </span>
              <h2
                id="home-trust"
                className="disp m-0 text-[clamp(44px,min(4.8vw,8.5svh),112px)] leading-[0.92]"
              >
                Tem promoção que só é boa pra quem vende.
              </h2>
              <p className="m-0 max-w-[64ch] text-[clamp(16px,1.15vw,22px)] !leading-[1.5] opacity-90">
                Preço riscado não é garantia de economia. Cupom anunciado nem sempre funciona. E uma
                etiqueta enorme de desconto não significa que você encontrou um bom negócio.
              </p>
              <ul className="m-0 grid list-none grid-cols-1 gap-[clamp(0.75rem,1.2vw,1.5rem)] p-0 pt-2 xl:grid-cols-3">
                {TRUST.map(({ Icon, title, text }) => (
                  <li
                    key={title}
                    className="flex flex-col gap-2 rounded-[24px] bg-white/[0.07] p-[clamp(1rem,1.4vw,1.75rem)]"
                  >
                    <span className="flex items-start gap-2.5">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--pop)] text-[var(--on-pop)]">
                        <Icon className="size-[18px]" aria-hidden />
                      </span>
                      <strong className="pt-1.5 text-[clamp(16px,1.05vw,20px)] leading-snug">
                        {title}
                      </strong>
                    </span>
                    <span className="text-[clamp(14px,0.9vw,17px)] !leading-normal opacity-80">
                      {text}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/** Home do pescapromo.com — redesign v4 (tema Feira Festa). */
export function Homepage3View() {
  const products = useResource(productQueries.list());
  const coupons = useResource(couponQueries.list());
  const categories = useResource(categoryQueries.list());
  const wallet = useWallet();
  const modals = useProductModals();
  const [filter, setFilter] = useState<OfferFilter>("discount");
  const ticker = useQuery({
    queryKey: ["home-ticker"],
    queryFn: () => getHomeTicker(),
    staleTime: 5 * 60_000,
  });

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
  const tickerPhrases = resolveTickerPhrases(
    ticker.data ?? DEFAULT_HOME_TICKER,
    products.data ?? [],
    isAvailable,
  );
  const allVerified =
    filtered.length > 0 &&
    filtered.every((product) => product.verified && !product.symbolicFallback);

  return (
    <div className="theme-solaris tl overflow-x-clip bg-[var(--ground)] text-[var(--ink)]">
      <main
        id="sol-conteudo"
        tabIndex={-1}
        className="flex flex-col gap-7 px-3 pt-3.5 lg:gap-[clamp(3.5rem,10svh,7rem)] lg:px-0 lg:pt-2"
      >
        <Hero highlight={highlight} />
        <Ticker phrases={tickerPhrases} />

        <section
          id="sol-cupons"
          aria-labelledby="home-coupons"
          className={cn("order-3 lg:order-5 lg:block lg:px-4", working.length === 0 && "hidden")}
        >
          <div
            className={cn(
              "coupon-band band-white on-white -mx-3 flex flex-col gap-3.5 px-3 pb-[22px] pt-[26px] lg:mx-0 lg:justify-center lg:gap-[clamp(1.75rem,5svh,3.5rem)] lg:rounded-[40px] lg:!bg-[var(--pop)] lg:px-0 lg:py-[clamp(2.5rem,7svh,5.5rem)]",
              working.length > 0 &&
                "lg:min-h-[min(calc(100svh-var(--header-compact,6.5rem)),56rem)]",
            )}
          >
            <div className={cn(WRAP, "flex items-end justify-between gap-3 px-1 lg:gap-8 lg:px-0")}>
              <div className="flex flex-col gap-[clamp(0.75rem,2svh,1.25rem)]">
                <span className="hidden text-[clamp(15px,1vw,19px)] font-semibold lg:block">
                  Antes de finalizar o carrinho
                </span>
                <h2 id="home-coupons" className={H2_RESPONSIVE}>
                  <span className="lg:hidden">Cupons que estão funcionando</span>
                  <span className="hidden lg:inline">
                    <span className="block whitespace-nowrap">Antes de pagar,</span>
                    <span className="block whitespace-nowrap">procura um cupom.</span>
                  </span>
                </h2>
                <p className="m-0 hidden max-w-[52ch] text-[clamp(16px,1.15vw,22px)] !leading-normal lg:block">
                  Já sabe o que vai comprar? Encontre cupons por loja e confira as condições para
                  pagar menos.
                </p>
              </div>
              <MobileMore to="/cupons">Todos</MobileMore>
              <Link
                to="/cupons"
                className="tl-btn hidden shrink-0 !bg-[var(--ink)] !text-[var(--surface)] lg:inline-flex"
              >
                Ver todos os cupons
              </Link>
            </div>
            {working.length > 0 ? (
              <ul
                className={cn(
                  WRAP,
                  // auto-fit: os cards sempre ocupam a largura inteira, com 1, 2 ou 4 cupons.
                  // Uma única linha: 3 cupons até 1535px, 4 acima disso.
                  "my-0 flex list-none gap-2.5 overflow-x-auto p-0 pb-1.5 lg:grid lg:grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] lg:gap-[clamp(0.875rem,1.2vw,1.5rem)] lg:overflow-visible lg:pb-0 lg:max-2xl:[&>li:nth-child(n+4)]:hidden",
                )}
              >
                {working.map((coupon) => (
                  <li key={coupon.id} className="w-[300px] shrink-0 lg:w-auto lg:min-w-0">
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
          className="on-white-lg order-4 lg:bg-[var(--surface)] lg:py-[clamp(1.5rem,5svh,5.5rem)]"
        >
          <div className={cn(WRAP, "flex flex-col gap-3.5 lg:gap-9")}>
            <div className="flex items-end justify-between gap-3 px-1 lg:px-0">
              <div className="flex flex-col gap-3">
                <span className="hidden text-base font-semibold text-[var(--brand)] lg:block">
                  Garimpo pescapromo.com
                </span>
                <h2 id="home-offers" className={cn(H2_RESPONSIVE, "lg:max-w-[24ch]")}>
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
              <>
                <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0 lg:hidden">
                  {filtered.slice(0, 4).map((product) => (
                    <li key={product.id} className="min-w-0">
                      <OfferCard product={product} onDetails={modals.openDetails} />
                    </li>
                  ))}
                </ul>
                <div className="-mx-[5.5556%] hidden lg:block">
                  <OfferCarousel products={filtered.slice(0, 12)} onDetails={modals.openDetails} />
                </div>
              </>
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
