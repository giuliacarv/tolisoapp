import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ChevronDown,
  Heart,
  Home,
  Menu,
  Search,
  Sparkles,
  Tag,
  Ticket,
  UserRound,
  X,
} from "lucide-react";

import { useResource } from "@/hooks/use-async-resource";
import { useHydrated } from "@/hooks/use-hydrated";
import { categoryQueries } from "@/services";
import { cn } from "@/lib/utils";

import { AccountLink } from "@/components/auth/account-link";
import { SavedItemsDrawer } from "./saved-items-drawer";

const MAIN_LINKS = [
  { label: "Início", to: "/" },
  { label: "Ofertas", to: "/ofertas" },
  { label: "Cupons", to: "/cupons" },
  { label: "Como funciona", to: "/como-funciona" },
] as const;

function isActiveRoute(pathname: string, to: string) {
  return to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);
}

function CategoryNavigationContent({ onSelect }: { onSelect: () => void }) {
  const categories = useResource(categoryQueries.list());

  if (categories.status === "loading") {
    return (
      <p role="status" className="px-3 py-3 text-sm text-muted-foreground">
        Carregando categorias...
      </p>
    );
  }

  if (categories.status === "error") {
    return (
      <div role="alert" className="flex flex-col items-start gap-2 px-3 py-3">
        <p className="text-sm text-muted-foreground">
          Não conseguimos carregar as categorias agora.
        </p>
        <button
          type="button"
          onClick={categories.refetch}
          className="min-h-11 text-sm font-bold text-[var(--sol-strong)] underline underline-offset-4"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <ul className="grid gap-1 sm:grid-cols-2">
      {(categories.data ?? []).map((category) => (
        <li key={category.id}>
          <Link
            to="/ofertas"
            search={{ q: category.label }}
            onClick={onSelect}
            className="flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {category.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function GlobalSearchForm({
  id,
  onSubmitted,
  className,
}: {
  id: string;
  onSubmitted?: () => void;
  className?: string;
}) {
  const searchStr = useRouterState({ select: (state) => state.location.searchStr });
  const routeTerm = new URLSearchParams(searchStr).get("q") ?? "";
  const [draft, setDraft] = useState(routeTerm);
  const navigate = useNavigate();

  useEffect(() => setDraft(routeTerm), [routeTerm]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = draft.trim();
    void navigate({
      to: "/ofertas",
      search: { q: term || undefined },
    });
    onSubmitted?.();
  }

  return (
    <form
      role="search"
      aria-label="Buscar produto ou loja"
      method="get"
      action="/ofertas"
      onSubmit={handleSubmit}
      className={cn(
        "flex min-w-0 items-center gap-2 rounded-xl border border-border bg-background p-1",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 px-3">
        <Search className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden />
        <input
          id={id}
          name="q"
          type="search"
          maxLength={120}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          aria-label="Buscar produto ou loja"
          placeholder="Buscar produto ou loja"
          className="min-h-10 w-full min-w-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
      </div>
      <button type="submit" className="sol-pill min-h-10 shrink-0 px-4 text-sm">
        Buscar
      </button>
    </form>
  );
}

/** Header público único; a camada opcional de campanha fica ausente sem fonte ativa. */
export function GlobalHeader() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [compact, setCompact] = useState(false);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const categoryMenuRef = useRef<HTMLDivElement>(null);
  const categoryTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const hydrated = useHydrated();

  useEffect(() => {
    function updateCompactState() {
      setCompact(window.scrollY > 24);
    }

    updateCompactState();
    window.addEventListener("scroll", updateCompactState, { passive: true });
    return () => window.removeEventListener("scroll", updateCompactState);
  }, []);

  useEffect(() => {
    setCategoryMenuOpen(false);
    setMobileMenuOpen(false);
    setMobileCategoriesOpen(false);
    setMobileSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        window.requestAnimationFrame(() => mobileMenuTriggerRef.current?.focus());
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!categoryMenuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (!categoryMenuRef.current?.contains(event.target as Node)) {
        setCategoryMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setCategoryMenuOpen(false);
        window.requestAnimationFrame(() => categoryTriggerRef.current?.focus());
      }
    }

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [categoryMenuOpen]);

  function closeCategoryMenu() {
    setCategoryMenuOpen(false);
  }

  return (
    <header
      data-testid="global-header"
      data-compact={compact}
      className="theme-solaris sticky top-0 z-40 border-b border-border bg-card text-foreground"
    >
      <div className="mx-auto w-full px-[clamp(0.75rem,3vw,2.5rem)] lg:w-[90%] lg:max-w-[180rem] lg:px-0">
        <div
          className={cn(
            "flex min-h-16 items-center gap-2 py-2 transition-[min-height,padding] duration-200 sm:gap-3 lg:gap-5",
            compact && "lg:min-h-14 lg:py-1",
          )}
        >
          <Link
            to="/"
            aria-label="Tô Liso — início"
            className="group flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="grid size-9 place-items-center rounded-lg bg-ink text-primary transition-transform duration-200 group-hover:-rotate-6">
              <Sparkles className="size-4" strokeWidth={2.4} aria-hidden />
            </span>
            <span className="font-display text-base font-bold tracking-[-0.055em] text-foreground max-[319px]:hidden">
              Tô Liso.
            </span>
          </Link>

          <GlobalSearchForm id="global-search-desktop" className="hidden flex-1 lg:flex" />

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 lg:ml-0">
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen((open) => !open);
                setMobileMenuOpen(false);
              }}
              aria-expanded={mobileSearchOpen}
              aria-controls="global-mobile-search"
              aria-label={mobileSearchOpen ? "Fechar busca" : "Buscar produto ou loja"}
              className="grid size-11 place-items-center rounded-lg border border-border text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
            >
              {mobileSearchOpen ? (
                <X className="size-4" strokeWidth={2} aria-hidden />
              ) : (
                <Search className="size-4" strokeWidth={2} aria-hidden />
              )}
            </button>

            <SavedItemsDrawer />

            <AccountLink
              className="sol-pill-ghost hidden min-h-11 px-4 text-sm lg:inline-flex"
              authenticatedClassName="sol-pill-ghost hidden min-h-11 px-4 text-sm lg:inline-flex"
            />

            <button
              ref={mobileMenuTriggerRef}
              type="button"
              disabled={!hydrated}
              onClick={() => {
                setMobileMenuOpen((open) => !open);
                setMobileSearchOpen(false);
              }}
              aria-expanded={mobileMenuOpen}
              aria-controls="sol-mobile-menu"
              aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"}
              className="grid size-11 place-items-center rounded-lg bg-ink text-white transition-colors hover:bg-[var(--sol-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="size-4" strokeWidth={2} aria-hidden />
              ) : (
                <Menu className="size-4" strokeWidth={2} aria-hidden />
              )}
            </button>
          </div>
        </div>

        {mobileSearchOpen ? (
          <div id="global-mobile-search" className="pb-3 lg:hidden">
            <GlobalSearchForm
              id="global-search-mobile"
              onSubmitted={() => setMobileSearchOpen(false)}
            />
          </div>
        ) : null}

        <nav
          aria-label="Navegação principal"
          className={cn(
            "hidden min-h-12 items-center gap-1 border-t border-border/70 lg:flex",
            compact && "lg:min-h-10",
          )}
        >
          {MAIN_LINKS.map((link) => {
            const active = isActiveRoute(pathname, link.to);
            return (
              <Link
                key={link.to}
                to={link.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-primary/10 text-[var(--sol-strong)]"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                {link.label}
              </Link>
            );
          })}

          <div ref={categoryMenuRef} className="relative">
            <button
              ref={categoryTriggerRef}
              type="button"
              disabled={!hydrated}
              aria-expanded={categoryMenuOpen}
              aria-controls="global-category-menu"
              onClick={() => setCategoryMenuOpen((open) => !open)}
              className={cn(
                "inline-flex min-h-10 items-center gap-1 rounded-lg px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                categoryMenuOpen
                  ? "bg-primary/10 text-[var(--sol-strong)]"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              Categorias
              <ChevronDown
                className={cn("size-4 transition-transform", categoryMenuOpen && "rotate-180")}
                aria-hidden
              />
            </button>
            {categoryMenuOpen ? (
              <div
                id="global-category-menu"
                role="region"
                aria-label="Categorias"
                className="absolute left-0 top-full z-50 mt-2 w-[min(34rem,calc(100vw-2rem))] rounded-xl border border-border bg-card p-4"
              >
                <h2 className="mb-3 px-3 font-display text-base font-bold text-foreground">
                  Categorias
                </h2>
                <CategoryNavigationContent onSelect={closeCategoryMenu} />
              </div>
            ) : null}
          </div>
        </nav>

        {mobileMenuOpen ? (
          <nav
            id="sol-mobile-menu"
            aria-label="Menu principal"
            className="max-h-[calc(100dvh-var(--site-header-height)-var(--site-mobile-nav-height))] overflow-y-auto border-t border-border/70 py-2 lg:hidden"
          >
            {MAIN_LINKS.map((link) => {
              const active = isActiveRoute(pathname, link.to);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-12 items-center rounded-lg px-3 text-sm font-semibold",
                    active
                      ? "bg-primary/10 text-[var(--sol-strong)]"
                      : "text-foreground hover:bg-secondary",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}

            <button
              type="button"
              aria-expanded={mobileCategoriesOpen}
              aria-controls="global-mobile-categories"
              onClick={() => setMobileCategoriesOpen((open) => !open)}
              className="flex min-h-12 w-full items-center justify-between rounded-lg px-3 text-left text-sm font-semibold text-foreground hover:bg-secondary"
            >
              Categorias
              <ChevronDown
                className={cn("size-4 transition-transform", mobileCategoriesOpen && "rotate-180")}
                aria-hidden
              />
            </button>
            {mobileCategoriesOpen ? (
              <div
                id="global-mobile-categories"
                role="region"
                aria-label="Categorias"
                className="border-l border-border py-1 pl-2"
              >
                <CategoryNavigationContent
                  onSelect={() => {
                    setMobileCategoriesOpen(false);
                    setMobileMenuOpen(false);
                  }}
                />
              </div>
            ) : null}

            <AccountLink
              onClick={() => setMobileMenuOpen(false)}
              className="sol-pill mt-2 w-full text-sm"
              authenticatedClassName="sol-pill-ghost mt-2 w-full text-sm"
            />
          </nav>
        ) : null}
      </div>
    </header>
  );
}

const MOBILE_LINKS = [
  { label: "Início", to: "/", Icon: Home },
  { label: "Ofertas", to: "/ofertas", Icon: Tag },
  { label: "Cupons", to: "/cupons", Icon: Ticket },
  { label: "Favoritos", to: "/favoritos", Icon: Heart },
  { label: "Conta", to: "/minha-conta", Icon: UserRound },
] as const;

export function MobileSiteNavigation() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <nav
      aria-label="Navegação móvel"
      className="theme-solaris fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto grid h-[var(--site-mobile-nav-height)] max-w-[40rem] grid-cols-5">
        {MOBILE_LINKS.map(({ label, to, Icon }) => {
          const active = isActiveRoute(pathname, to);
          return (
            <li key={to} className="min-w-0">
              <Link
                to={to}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-full min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 text-[0.62rem] font-semibold leading-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring min-[360px]:text-[0.68rem]",
                  active ? "text-[var(--sol-strong)]" : "text-muted-foreground",
                )}
              >
                <Icon className="size-5 shrink-0" strokeWidth={2} aria-hidden />
                <span className="max-w-full truncate">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
