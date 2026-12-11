import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import {
  ChevronDown,
  ChevronLeft,
  Heart,
  House,
  LayoutGrid,
  Search,
  ShoppingBag,
  Ticket,
  UserRound,
} from "lucide-react";

import { brand } from "@/components/brand/assets";
import { CategoryIcon } from "@/components/brand/category-visual";
import { Coin } from "@/components/brand/parts";
import { useRedeem } from "@/components/brand/redeem-context";
import { getCouponStatus } from "@/domain/coupons/coupon-rules";
import { useAccount } from "@/hooks/use-account";
import { useResource } from "@/hooks/use-async-resource";
import { useFavorites } from "@/hooks/use-favorites";
import { useHydrated } from "@/hooks/use-hydrated";
import { useWallet } from "@/hooks/use-wallet";
import { cn } from "@/lib/utils";
import { categoryQueries, couponQueries } from "@/services";

import { MegaMenu } from "./mega-menu";

const MAIN_LINKS = [
  { label: "Ofertas", to: "/ofertas" },
  { label: "Cupons", to: "/cupons" },
  { label: "Blog", to: "/blog" },
  { label: "Como funciona", to: "/como-funciona" },
] as const;

const SHORTCUTS = [
  { label: "Air fryer", dot: "bg-[var(--sky)]" },
  { label: "Fone bluetooth", dot: "bg-[var(--candy)]" },
  { label: "Teclado", dot: "bg-[var(--pop)]" },
  { label: "Smartwatch", dot: "bg-[var(--grape)]" },
  { label: "Skincare", dot: "bg-[var(--sky)]" },
] as const;

/** Telas internas no celular: voltar + título. */
const MOBILE_TITLES: Record<string, string> = {
  "/ofertas": "Ofertas",
  "/cupons": "Cupons",
  "/blog": "Manual do Liso",
  "/categorias": "Categorias",
  "/favoritos": "Meu carrinho",
};

/** Telas de conta que desenham o próprio topo no celular. */
const OWN_MOBILE_HEADER =
  /^\/(?:entrar|criar-conta|confirmar-email|recuperar-senha|redefinir-senha|auth)(?:\/|$)/;

function isActiveRoute(pathname: string, to: string) {
  return to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);
}

function useSearchForm(onSubmitted?: () => void) {
  const searchStr = useRouterState({ select: (state) => state.location.searchStr });
  const routeTerm = new URLSearchParams(searchStr).get("q") ?? "";
  const [draft, setDraft] = useState(routeTerm);
  const navigate = useNavigate();

  useEffect(() => setDraft(routeTerm), [routeTerm]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void navigate({ to: "/ofertas", search: { q: draft.trim() || undefined } });
    onSubmitted?.();
  }

  return {
    form: {
      role: "search",
      "aria-label": "Buscar produto ou loja",
      method: "get",
      action: "/ofertas",
      onSubmit,
    },
    input: {
      name: "q",
      type: "search",
      maxLength: 120,
      value: draft,
      onChange: (event: FormEvent<HTMLInputElement>) => setDraft(event.currentTarget.value),
      "aria-label": "Buscar produto ou loja",
    },
  } as const;
}

function useCartCount() {
  const favorites = useFavorites();
  return !favorites.isPending && !favorites.error && favorites.count > 0 ? favorites.count : null;
}

const cartLabel = (count: number | null) =>
  count ? `Carrinho, ${count} ${count === 1 ? "item" : "itens"}` : "Carrinho";

function Logo({ className }: { className: string }) {
  return (
    <Link
      to="/"
      aria-label="PescaOferta, início"
      className="flex min-h-11 min-w-0 shrink items-center lg:shrink-0"
    >
      <img
        src={brand.logo}
        alt="PescaOferta"
        width={300}
        height={55}
        className={cn("h-auto w-auto max-w-full object-contain", className)}
      />
    </Link>
  );
}

function CreditPill() {
  const wallet = useWallet();
  return wallet.signedIn ? (
    <Link
      to="/minha-conta"
      className="cr-pill min-h-11"
      aria-label={`Seu saldo: ${wallet.balance} créditos`}
    >
      <Coin /> {wallet.balance}
    </Link>
  ) : (
    <CreateAccountPill />
  );
}

function CreateAccountPill() {
  const wallet = useWallet();
  const { openSignUp } = useRedeem();
  return (
    <button type="button" className="cr-pill cr-pill--earn min-h-11 border-0" onClick={openSignUp}>
      <Coin /> Ganhe {wallet.totalAvailable} créditos
    </button>
  );
}

function CouponsToday() {
  const coupons = useResource(couponQueries.list());
  const today = new Date().toDateString();
  const count = (coupons.data ?? []).filter(
    (coupon) =>
      getCouponStatus(coupon) === "validated" &&
      coupon.checkedAt &&
      new Date(coupon.checkedAt).toDateString() === today,
  ).length;

  if (count === 0) return null;
  return (
    <Link to="/cupons" className="hd-today">
      <Ticket className="size-4" aria-hidden /> {count}{" "}
      {count === 1 ? "cupom conferido" : "cupons conferidos"} hoje
    </Link>
  );
}

function DesktopHeader({ pathname }: { pathname: string }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const hydrated = useHydrated();
  const account = useAccount();
  const wallet = useWallet();
  const { openSignUp } = useRedeem();
  const count = useCartCount();
  const search = useSearchForm();
  const user = account.data?.user;

  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setMenuOpen(false);
      window.requestAnimationFrame(() => triggerRef.current?.focus());
    }
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const toggleMenu = (trigger: HTMLButtonElement) => {
    triggerRef.current = trigger;
    setMenuOpen((open) => !open);
  };

  const [offers, ...rest] = MAIN_LINKS;
  const isBlogRoute = pathname === "/blog" || pathname.startsWith("/blog/");
  const link = (item: (typeof MAIN_LINKS)[number]) => (
    <Link
      key={item.to}
      to={item.to}
      className="hd-link"
      aria-current={isActiveRoute(pathname, item.to) ? "page" : undefined}
    >
      {item.label}
    </Link>
  );

  return (
    <div ref={rootRef} className="hd-desk wrap relative hidden flex-col gap-3 pb-2 pt-4 lg:flex">
      <div className="hd-desk__top flex min-h-[52px] items-center gap-3 xl:gap-7">
        <Logo className="hd-desk__logo h-7 xl:h-9" />
        <nav aria-label="Navegação principal" className="hd-desk__nav flex items-center gap-1">
          {link(offers)}
          <button
            type="button"
            disabled={!hydrated}
            aria-expanded={menuOpen}
            aria-controls="global-category-menu"
            onClick={(event) => toggleMenu(event.currentTarget)}
            className={cn(
              "hd-link cursor-pointer border-0 bg-transparent",
              menuOpen && "!bg-[var(--ink)] !text-[var(--surface)]",
            )}
          >
            Categorias <ChevronDown className="size-4" aria-hidden />
          </button>
          {rest.map(link)}
        </nav>
        <div className="hd-desk__actions ml-auto flex shrink-0 items-center gap-2 xl:gap-2.5">
          <Link
            to="/favoritos"
            className="icon-btn !bg-[var(--surface)]"
            aria-label={cartLabel(count)}
          >
            <ShoppingBag className="size-5" aria-hidden />
            {count ? <span className="badge-n">{count}</span> : null}
          </Link>
          {user ? (
            <>
              <Link
                to="/minha-conta"
                className="hd-bal"
                aria-label={`Seu saldo: ${wallet.balance} créditos`}
              >
                <Coin /> {wallet.balance}
              </Link>
              <Link to="/minha-conta" className="hd-av" aria-label="Minha conta">
                {(user.name || user.email).trim().charAt(0).toUpperCase()}
              </Link>
            </>
          ) : (
            <>
              <Link to="/entrar" className="hd-link">
                {account.isPending ? "Conta" : "Entrar"}
              </Link>
              <button
                type="button"
                onClick={openSignUp}
                className="tl-btn tl-btn--pop !min-h-12 whitespace-nowrap !pl-3.5 !pr-5"
              >
                <Coin />
                <span>
                  Criar conta
                  <span className="lg:max-xl:sr-only">
                    {" "}
                    e ganhar {wallet.totalAvailable} créditos
                  </span>
                </span>
              </button>
            </>
          )}
        </div>
      </div>

      {!isBlogRoute ? (
        <div className="hd-band">
          <form {...search.form} className="hd-search">
            <button
              type="button"
              disabled={!hydrated}
              className="hd-cat cursor-pointer border-0"
              aria-expanded={menuOpen}
              aria-controls="global-category-menu"
              onClick={(event) => toggleMenu(event.currentTarget)}
            >
              <LayoutGrid className="size-4" aria-hidden /> Todas as categorias
              <ChevronDown className="size-4" aria-hidden />
            </button>
            <Search className="ml-2 size-5 shrink-0 text-[var(--ink-soft)]" aria-hidden />
            <input {...search.input} placeholder="O que você quer comprar hoje?" />
            <button
              type="submit"
              className="tl-btn !min-h-[50px] !bg-[var(--ink)] !px-[26px] !text-base !text-[var(--surface)]"
            >
              Buscar
            </button>
          </form>
          <div className="hd-band__chips flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm font-bold text-[var(--on-brand)]">Busque por</span>
            {SHORTCUTS.map((shortcut) => (
              <Link
                key={shortcut.label}
                to="/ofertas"
                search={{ q: shortcut.label }}
                className="hd-chip"
              >
                <span className={shortcut.dot} />
                {shortcut.label}
              </Link>
            ))}
            <CouponsToday />
          </div>
        </div>
      ) : null}
      {menuOpen ? (
        // Véu abaixo do header, como na referência `mega-menu-desktop`; clicar fora fecha.
        <div
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-x-0 bottom-0 top-[var(--sticky-header-offset,8rem)] z-30 bg-[var(--ground)]/65"
        />
      ) : null}
      {menuOpen ? (
        <div
          id="global-category-menu"
          role="region"
          aria-label="Todas as categorias"
          className="absolute inset-x-0 top-full z-50 mt-2"
        >
          <MegaMenu onSelect={() => setMenuOpen(false)} />
        </div>
      ) : null}
    </div>
  );
}

function CategoryRail() {
  const categories = useResource(categoryQueries.list());
  return (
    <nav aria-label="Categorias" className="rail -mx-3 px-3">
      <Link to="/categorias">
        <span className="ri">
          <LayoutGrid className="size-4" aria-hidden />
        </span>
        Todas
      </Link>
      {(categories.data ?? []).map((category) => (
        <Link key={category.id} to="/categorias/$slug" params={{ slug: category.slug }}>
          <span className="ri">
            <CategoryIcon name={category.iconName} />
          </span>
          {category.label}
        </Link>
      ))}
    </nav>
  );
}

function MobileHeader({ pathname }: { pathname: string }) {
  const router = useRouter();
  const search = useSearchForm();
  const isBlogArticle = pathname.startsWith("/blog/") && pathname !== "/blog/";
  const isCategoryDetail = pathname.startsWith("/categorias/") && pathname !== "/categorias/";
  const title = isBlogArticle
    ? "Manual do Liso"
    : isCategoryDetail
      ? "Categorias"
      : MOBILE_TITLES[pathname];

  if (OWN_MOBILE_HEADER.test(pathname)) return null;

  if (title) {
    return (
      <div className="flex items-center gap-2 px-3 pt-3 lg:hidden">
        <button
          type="button"
          aria-label={
            isBlogArticle
              ? "Voltar ao Manual do Liso"
              : isCategoryDetail
                ? "Voltar às categorias"
                : "Voltar"
          }
          className="icon-btn"
          onClick={() => {
            if (isBlogArticle) {
              void router.navigate({ to: "/blog" });
              return;
            }
            if (isCategoryDetail) {
              void router.navigate({ to: "/categorias" });
              return;
            }
            if (window.history.length > 1) router.history.back();
            else void router.navigate({ to: "/" });
          }}
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <span className="disp mr-auto text-[22px]">{title}</span>
        <CreditPill />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5 px-3 pt-3 lg:hidden">
      <div className="flex items-center gap-2">
        <span className="mr-auto min-w-0 pl-1.5">
          <Logo className="max-h-6 min-[390px]:max-h-7" />
        </span>
        <CreditPill />
        <Link to="/minha-conta" className="icon-btn" aria-label="Minha conta">
          <UserRound className="size-5" aria-hidden />
        </Link>
      </div>
      <form
        {...search.form}
        className="flex min-h-[54px] items-center gap-2.5 rounded-full bg-[var(--surface)] pl-[18px] pr-1.5 shadow-[inset_0_0_0_2px_var(--ink)]"
      >
        <Search className="size-5 shrink-0 text-[var(--ink-soft)]" aria-hidden />
        <input
          {...search.input}
          placeholder="Produto ou loja"
          className="min-w-0 flex-1 border-0 bg-transparent text-base text-[var(--ink)] outline-none"
        />
        <button type="submit" className="tl-btn tl-btn--brand !min-h-11 !px-4 !text-sm">
          Buscar
        </button>
      </form>
      {pathname === "/" ? <CategoryRail /> : null}
    </div>
  );
}

/** Âncoras `#id` da mesma página rolam com suavidade e respeitam o header fixo. */
function useSmoothAnchors() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href*='#']");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname)
        return;
      if (!url.hash || url.hash === "#") return;
      const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!target) return;
      event.preventDefault();
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      window.history.pushState(null, "", url.hash);
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
}

/**
 * Header compacto no desktop depois de rolar. Histerese larga (compacta após 320px,
 * expande abaixo de 40px) para a compensação de rolagem nunca reabrir o estado anterior.
 */
function useCompactOnScroll(beforeToggle: () => void) {
  const [compact, setCompact] = useState(false);
  const state = useRef({ compact: false, beforeToggle });
  state.current.beforeToggle = beforeToggle;
  useEffect(() => {
    const sync = () => {
      const current = state.current.compact;
      const next = current ? window.scrollY > 40 : window.scrollY > 320;
      if (next === current) return;
      state.current.beforeToggle();
      state.current.compact = next;
      setCompact(next);
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, []);
  return compact;
}

/** Header público único: faixa de busca no desktop, topo compacto no celular. */
export function GlobalHeader() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const headerRef = useRef<HTMLElement>(null);

  useSmoothAnchors();

  const heightBeforeToggle = useRef(0);
  const compact = useCompactOnScroll(() => {
    heightBeforeToggle.current = headerRef.current?.offsetHeight ?? 0;
  });

  // Publica a altura real do header fixo para as âncoras não ficarem escondidas atrás dele.
  // --header-full (topo da página) e --header-compact (rolando) dimensionam as dobras.
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const root = document.documentElement.style;
    const publish = () => {
      const height = header.offsetHeight + 8;
      root.setProperty("--sticky-header-offset", `${height}px`);
      root.setProperty(
        header.dataset.compact === "true" ? "--header-compact" : "--header-full",
        `${height}px`,
      );
    };
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  // Ao compactar/expandir, compensa a rolagem: o conteúdo não pula na tela.
  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header || !heightBeforeToggle.current) return;
    const delta = heightBeforeToggle.current - header.offsetHeight;
    heightBeforeToggle.current = 0;
    if (delta) window.scrollBy({ top: -delta, behavior: "instant" });
  }, [compact]);

  return (
    <header
      ref={headerRef}
      data-testid="global-header"
      data-compact={compact || undefined}
      className="theme-solaris tl sticky top-0 z-40 !bg-[var(--background)]"
    >
      <MobileHeader pathname={pathname} />
      <DesktopHeader pathname={pathname} />
    </header>
  );
}

const MOBILE_LINKS = [
  { label: "Início", to: "/", Icon: House },
  { label: "Categorias", to: "/categorias", Icon: LayoutGrid },
  { label: "Cupons", to: "/cupons", Icon: Ticket },
  { label: "Carrinho", to: "/favoritos", Icon: Heart },
  { label: "Conta", to: "/minha-conta", Icon: UserRound },
] as const;

export function MobileSiteNavigation() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const count = useCartCount();

  if (OWN_MOBILE_HEADER.test(pathname)) return null;

  return (
    <nav
      aria-label="Navegação móvel"
      className="bnav tl fixed inset-x-2.5 bottom-[calc(12px+env(safe-area-inset-bottom))] z-40 mx-auto max-w-[40rem] lg:!hidden"
    >
      {MOBILE_LINKS.map(({ label, to, Icon }) => (
        <Link
          key={to}
          to={to}
          aria-label={label === "Carrinho" ? cartLabel(count) : label}
          aria-current={isActiveRoute(pathname, to) ? "page" : undefined}
        >
          <span className="bi">
            <Icon className="size-5" aria-hidden />
            {label === "Carrinho" && count ? <span className="badge-n">{count}</span> : null}
          </span>
          {label}
        </Link>
      ))}
    </nav>
  );
}
