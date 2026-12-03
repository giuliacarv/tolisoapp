import { Link } from "@tanstack/react-router";
import { ArrowRight, Compass, Home } from "lucide-react";

import { Shell, SolPageShell } from "@/components/home3/shell";

/**
 * Página 404 no tema Solaris.
 * Usada tanto para URLs inexistentes quanto como fallback padrão do router.
 * Sem dependência de dados: renderiza igual no servidor e no cliente.
 */
export function NotFoundPage() {
  return (
    <SolPageShell mainClassName="flex items-center">
      <Shell className="py-[clamp(3rem,8vw,6rem)]">
        <div className="sol-card mx-auto max-w-2xl p-8 text-center sm:p-12">
          <span className="inline-flex items-center rounded-full bg-primary/10 px-3.5 py-1.5 text-[0.7rem] font-bold uppercase tracking-[0.2em] text-[var(--sol-strong)]">
            Erro 404
          </span>

          <p
            aria-hidden="true"
            className="mt-4 text-[clamp(4rem,15vw,7.5rem)] font-extrabold leading-none tracking-[-0.05em] text-primary/15"
          >
            404
          </p>

          <h1 className="mt-2 text-[clamp(1.75rem,5vw,2.75rem)] text-balance text-foreground">
            Esta página não foi encontrada
          </h1>

          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
            O endereço pode estar incorreto ou o conteúdo pode ter sido removido.
          </p>

          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link to="/" className="sol-pill text-sm">
              <Home aria-hidden="true" className="h-4 w-4" strokeWidth={2.2} />
              Voltar ao início
            </Link>

            <Link to="/ofertas" className="sol-pill-ghost group text-sm">
              <Compass aria-hidden="true" className="h-4 w-4" strokeWidth={2.2} />
              Explorar ofertas
              <ArrowRight
                aria-hidden="true"
                className="h-4 w-4 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5"
                strokeWidth={2.2}
              />
            </Link>
          </div>

          <nav aria-label="Atalhos úteis" className="mt-10 border-t border-border pt-6">
            <ul className="flex flex-wrap items-center justify-center gap-2">
              <li>
                <Link to="/cupons" className="sol-chip text-xs">
                  Cupons
                </Link>
              </li>
              <li>
                <Link to="/como-funciona" className="sol-chip text-xs">
                  Como funciona
                </Link>
              </li>
              <li>
                <Link to="/ajuda" className="sol-chip text-xs">
                  Ajuda
                </Link>
              </li>
              <li>
                <Link to="/contato" className="sol-chip text-xs">
                  Contato
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </Shell>
    </SolPageShell>
  );
}
