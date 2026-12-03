import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { AccountLink } from "@/components/auth/account-link";
import { useHydrated } from "@/hooks/use-hydrated";
import { Coins, Menu, Search, Sparkles, X } from "lucide-react";

import { handleAnchorClick } from "@/lib/smooth-scroll";
import { hasLiveCatalog } from "@/services/live-catalog-source";
import { cn } from "@/lib/utils";

const LINKS = [
  { label: "Ofertas", href: "#sol-ofertas", hash: "sol-ofertas", to: "/ofertas" },
  { label: "Cupons", href: "#sol-cupons", hash: "sol-cupons", to: "/cupons" },
  { label: "Categorias", href: "#sol-categorias", hash: "sol-categorias", to: null },
  {
    label: "Como funciona",
    href: "#sol-como-funciona",
    hash: "sol-como-funciona",
    to: "/como-funciona",
  },
] as const;

/**
 * Header flutuante em cápsula branca (Solaris).
 * Paira sobre o conteúdo com margem lateral e raio total.
 */
export function SolHeader() {
  const hydrated = useHydrated();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isHome = pathname === "/";
  const [open, setOpen] = useState(false);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const live = hasLiveCatalog();

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        menuToggleRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function isActiveRoute(to: string | null) {
    if (!to) return false;
    return pathname === to || pathname.startsWith(`${to}/`);
  }

  return (
    <header className="sticky top-0 z-50 pt-3 sm:pt-5">
      <div className="mx-auto w-full max-w-[84rem] px-[clamp(0.75rem,3vw,2.5rem)]">
        <div className="sol-card flex items-center gap-3 rounded-full px-3 py-2 backdrop-blur-xl sm:px-4">
          <Link to="/" className="flex min-h-11 items-center gap-2 rounded-full px-2">
            <span className="grid h-9 w-9 place-items-center rounded-2xl bg-primary">
              <Sparkles className="h-4 w-4 text-primary-foreground" strokeWidth={2.4} aria-hidden />
            </span>
            <span className="text-base font-extrabold tracking-[-0.04em] text-foreground">
              Economiz<span className="text-primary">AI</span>
            </span>
          </Link>

          <span className="ml-1 hidden rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground lg:inline-flex">
            {live ? "Catálogo público" : "Catálogo demonstrativo"}
          </span>

          <nav
            className="mx-auto hidden items-center gap-1 md:flex"
            aria-label={isHome ? "Seções da página" : "Navegação principal"}
          >
            {LINKS.map((link) => {
              if (!isHome && link.to) {
                const active = isActiveRoute(link.to);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold transition-colors",
                      active
                        ? "bg-primary/10 text-[var(--sol-strong)]"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                    )}
                  >
                    {link.label}
                  </Link>
                );
              }
              if (!isHome) {
                return (
                  <Link
                    key={link.href}
                    to="/"
                    hash={link.hash}
                    className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                );
              }
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(event) => handleAnchorClick(event, link.href)}
                  className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2 md:ml-0">
            {isHome ? (
              <a
                href="#sol-busca"
                onClick={(event) => handleAnchorClick(event, "#sol-busca")}
                aria-label="Ir para a busca"
                className="grid h-11 w-11 place-items-center rounded-full border border-border text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <Search className="h-4 w-4" strokeWidth={2.2} aria-hidden />
              </a>
            ) : (
              <Link
                to="/ofertas"
                aria-label="Buscar ofertas"
                className="grid h-11 w-11 place-items-center rounded-full border border-border text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <Search className="h-4 w-4" strokeWidth={2.2} aria-hidden />
              </Link>
            )}
            {!live ? (
              <Link
                to="/creditos"
                className="hidden min-h-11 items-center gap-1.5 rounded-full bg-secondary px-3 text-sm font-bold text-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:inline-flex"
              >
                <Coins className="h-4 w-4 text-primary" strokeWidth={2.2} aria-hidden />
                <span>Créditos</span>
                <span className="text-[0.65rem] font-extrabold uppercase tracking-wide text-muted-foreground">
                  demo
                </span>
              </Link>
            ) : null}
            <AccountLink className="sol-pill-ink hidden text-sm sm:inline-flex" />
            <button
              ref={menuToggleRef}
              type="button"
              disabled={!hydrated}
              onClick={() => setOpen((prev) => !prev)}
              aria-expanded={open}
              aria-controls="sol-mobile-menu"
              aria-label={open ? "Fechar menu" : "Abrir menu"}
              className="grid h-11 w-11 place-items-center rounded-full bg-ink text-white md:hidden"
            >
              {open ? (
                <X className="h-4 w-4" aria-hidden />
              ) : (
                <Menu className="h-4 w-4" aria-hidden />
              )}
            </button>
          </div>
        </div>

        <nav
          id="sol-mobile-menu"
          aria-label="Menu principal"
          className={cn("sol-card mt-2 overflow-hidden p-2 md:hidden", open ? "block" : "hidden")}
        >
          {LINKS.map((link) => {
            if (!isHome && link.to) {
              const active = isActiveRoute(link.to);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-12 items-center rounded-2xl px-4 text-sm font-semibold transition-colors",
                    active
                      ? "bg-primary/10 text-[var(--sol-strong)]"
                      : "text-foreground hover:bg-secondary",
                  )}
                >
                  {link.label}
                </Link>
              );
            }
            if (!isHome) {
              return (
                <Link
                  key={link.href}
                  to="/"
                  hash={link.hash}
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 items-center rounded-2xl px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
                >
                  {link.label}
                </Link>
              );
            }
            return (
              <a
                key={link.href}
                href={link.href}
                onClick={(event) => {
                  setOpen(false);
                  handleAnchorClick(event, link.href);
                }}
                className="flex min-h-12 items-center rounded-2xl px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
              >
                {link.label}
              </a>
            );
          })}
          {!live ? (
            <Link
              to="/creditos"
              onClick={() => setOpen(false)}
              className="flex min-h-12 items-center gap-2 rounded-2xl px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary sm:hidden"
            >
              <Coins className="h-4 w-4 text-primary" strokeWidth={2.2} aria-hidden />
              <span>Créditos (demo)</span>
            </Link>
          ) : null}
          <AccountLink onClick={() => setOpen(false)} className="sol-pill mt-2 w-full text-sm" />
        </nav>
      </div>
    </header>
  );
}
