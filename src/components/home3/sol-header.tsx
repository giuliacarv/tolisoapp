import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { AccountLink } from "@/components/auth/account-link";
import { useHydrated } from "@/hooks/use-hydrated";
import { Menu, Search, Sparkles, X } from "lucide-react";

import { handleAnchorClick } from "@/lib/smooth-scroll";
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

/** Navegação Solaris em papel quente, com moldura leve e acentos precisos. */
export function SolHeader() {
  const hydrated = useHydrated();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isHome = pathname === "/";
  const [open, setOpen] = useState(false);
  const menuToggleRef = useRef<HTMLButtonElement>(null);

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
    <header className="relative z-50 pt-3 sm:pt-5">
      <div className="mx-auto w-full max-w-[84rem] px-[clamp(0.75rem,3vw,2.5rem)]">
        <div className="flex items-center gap-3 rounded-[1.25rem] border border-border/80 bg-card/95 px-3 py-2 shadow-[0_12px_36px_-30px_var(--navy)] backdrop-blur-xl sm:gap-5 sm:px-4">
          <Link
            to="/"
            aria-label="Tô Liso — início"
            className="group flex min-h-11 items-center gap-2 rounded-xl px-2"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink text-primary transition-transform duration-300 group-hover:rotate-[-6deg]">
              <Sparkles className="h-4 w-4 text-primary" strokeWidth={2.4} aria-hidden />
            </span>
            <span className="font-display text-base font-bold tracking-[-0.055em] text-foreground">
              Tô Liso.
            </span>
          </Link>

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
                      "relative inline-flex min-h-11 items-center px-3 text-[0.84rem] font-semibold transition-colors duration-200 after:absolute after:inset-x-3 after:bottom-1.5 after:h-px after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 hover:after:scale-x-100",
                      active
                        ? "text-[var(--sol-strong)] after:scale-x-100"
                        : "text-muted-foreground hover:text-foreground",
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
                    className="group relative inline-flex min-h-11 items-center px-3 text-[0.84rem] font-semibold text-muted-foreground transition-colors duration-200 after:absolute after:inset-x-3 after:bottom-1.5 after:h-px after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 hover:text-foreground hover:after:scale-x-100"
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
                  className="group relative inline-flex min-h-11 items-center px-3 text-[0.84rem] font-semibold text-muted-foreground transition-colors duration-200 after:absolute after:inset-x-3 after:bottom-1.5 after:h-px after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 hover:text-foreground hover:after:scale-x-100"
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
                className="grid h-11 w-11 place-items-center rounded-xl border border-border/80 text-foreground transition-[background-color,border-color,color,transform] duration-200 hover:-translate-y-0.5 hover:border-primary hover:bg-primary/5 hover:text-primary"
              >
                <Search className="h-4 w-4" strokeWidth={2.2} aria-hidden />
              </a>
            ) : (
              <Link
                to="/ofertas"
                aria-label="Buscar ofertas"
                className="grid h-11 w-11 place-items-center rounded-xl border border-border/80 text-foreground transition-[background-color,border-color,color,transform] duration-200 hover:-translate-y-0.5 hover:border-primary hover:bg-primary/5 hover:text-primary"
              >
                <Search className="h-4 w-4" strokeWidth={2.2} aria-hidden />
              </Link>
            )}
            <AccountLink
              className="sol-pill-ink hidden text-sm sm:inline-flex"
              authenticatedClassName="sol-pill-ghost hidden text-sm sm:inline-flex"
            />
            <button
              ref={menuToggleRef}
              type="button"
              disabled={!hydrated}
              onClick={() => setOpen((prev) => !prev)}
              aria-expanded={open}
              aria-controls="sol-mobile-menu"
              aria-label={open ? "Fechar menu" : "Abrir menu"}
              className="grid h-11 w-11 place-items-center rounded-xl bg-ink text-white transition-transform duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 md:hidden"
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
          className={cn(
            "mt-2 overflow-hidden rounded-2xl border border-border/80 bg-card/98 p-2 shadow-[0_18px_46px_-34px_var(--navy)] md:hidden",
            open ? "block" : "hidden",
          )}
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
                    "flex min-h-12 items-center rounded-xl px-4 text-sm font-semibold transition-colors",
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
                  className="flex min-h-12 items-center rounded-xl px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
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
                className="flex min-h-12 items-center rounded-xl px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
              >
                {link.label}
              </a>
            );
          })}
          <AccountLink
            onClick={() => setOpen(false)}
            className="sol-pill mt-2 w-full text-sm"
            authenticatedClassName="sol-pill-ghost mt-2 w-full text-sm"
          />
        </nav>
      </div>
    </header>
  );
}
