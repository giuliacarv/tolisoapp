import { Sparkles } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { Shell } from "./shell";

const COLUMNS = [
  {
    title: "Navegar",
    links: [
      { label: "Ofertas", to: "/ofertas" },
      { label: "Cupons", to: "/cupons" },
      { label: "Como funciona", to: "/como-funciona" },
    ],
  },
  {
    title: "Suporte",
    links: [
      { label: "Central de ajuda", to: "/ajuda" },
      { label: "Contato", to: "/contato" },
      { label: "Favoritos", to: "/favoritos" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Termos de uso", to: "/termos" },
      { label: "Privacidade", to: "/privacidade" },
      { label: "Cookies", to: "/cookies" },
      { label: "Afiliados", to: "/afiliados" },
    ],
  },
] as const;

/** Fechamento em tinta azul-marinho, com a mesma assinatura laranja da marca. */
export function SolFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative isolate overflow-hidden bg-ink pb-8 pt-14 text-white sm:pt-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full border border-white/5"
      />
      <Shell className="relative">
        <div className="grid gap-10 border-b border-white/15 pb-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,2fr)] lg:gap-16 lg:pb-14">
          <div className="flex flex-col gap-5">
            <span className="flex items-center gap-2">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary">
                <Sparkles
                  className="h-4 w-4 text-primary-foreground"
                  strokeWidth={2.4}
                  aria-hidden
                />
              </span>
              <span className="font-display text-lg font-bold tracking-[-0.055em] text-white">
                Tô Liso.
              </span>
            </span>
            <p className="max-w-sm text-sm leading-relaxed text-white/80">
              Todo mundo fica liso. Só não precisa pagar caro.
            </p>
          </div>

          <div className="grid gap-x-8 gap-y-9 sm:grid-cols-3">
            {COLUMNS.map((column) => (
              <div key={column.title}>
                <h3 className="flex items-center gap-2 text-[0.68rem] font-bold uppercase tracking-[0.18em] text-white/90">
                  <span aria-hidden="true" className="h-px w-4 bg-primary" />
                  {column.title}
                </h3>
                <ul className="mt-4 space-y-1">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        to={link.to}
                        className="inline-flex min-h-11 items-center text-sm font-medium text-white/75 transition-[color,transform] duration-200 hover:translate-x-1 hover:text-primary focus-visible:text-primary"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2 text-xs text-white/70 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Tô Liso. Preços e condições são definidos pelas lojas.</p>
        </div>
      </Shell>
    </footer>
  );
}
