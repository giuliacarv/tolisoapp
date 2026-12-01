import { Sparkles } from "lucide-react";

import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { handleAnchorClick } from "@/lib/smooth-scroll";

import { Container } from "./primitives";

const COMPANY = {
  name: "EconomizAI",
  slogan: "Pesquisa de produtos com transparência.",
} as const;

const NAV_GROUPS = [
  {
    title: "Institucional",
    links: [
      { label: "Sobre nós", message: "A página institucional será publicada em breve." },
      { label: "Serviços", message: "A página institucional será publicada em breve." },
      { label: "Carreira", message: "A página institucional será publicada em breve." },
      { label: "Imprensa", message: "A página institucional será publicada em breve." },
    ],
  },
  {
    title: "Navegar",
    links: [
      { label: "Ofertas", to: "/ofertas" },
      { label: "Cupons", to: "/cupons" },
      { label: "Categorias", href: "#categorias" },
      { label: "Como funciona", to: "/como-funciona" },
      { label: "Créditos", to: "/creditos" },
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
      { label: "Divulgação de afiliados", to: "/afiliados" },
    ],
  },
] as const;

const SOON_MESSAGE = "Esta página será publicada em uma próxima etapa.";

export function InstitutionalFooter() {
  const year = new Date().getFullYear();

  return (
    <footer
      className="dark relative overflow-hidden rounded-t-3xl border-t border-border bg-background text-foreground"
      aria-labelledby="footer-heading"
    >
      {/* Orbe de luz sutil — cor violeta, deslocado para o canto superior direito. */}
      <div
        className="pointer-events-none absolute -right-24 -top-32 h-72 w-72 rounded-full bg-violet/10 blur-[120px]"
        aria-hidden="true"
      />

      <h2 id="footer-heading" className="sr-only">
        Rodapé institucional
      </h2>

      <Container className="relative py-12 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Coluna 1: Marca e contato */}
          <div className="lg:col-span-4">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet to-amber text-primary-foreground">
                <span className="text-xl font-extrabold tracking-tight">E</span>
              </div>
              <div className="min-w-0">
                <p className="truncate text-2xl font-extrabold tracking-tight text-foreground">
                  {COMPANY.name}
                </p>
                <p className="text-fluid-xs text-muted-foreground">{COMPANY.slogan}</p>
              </div>
            </div>

            <p className="mt-6 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Esta versão mostra produtos e preços demonstrativos e direciona buscas para as lojas.
              Não há comparação automática nem resgate real de cupons ou créditos.
            </p>

            <p className="mt-8 max-w-sm rounded-xl border border-border bg-secondary/30 p-4 text-sm leading-relaxed text-muted-foreground">
              <Sparkles className="mr-2 inline h-4 w-4 text-gold" aria-hidden="true" />
              Canais de atendimento e redes sociais ainda não estão ativos.
            </p>
          </div>

          {/* Coluna 2: Navegação em grid 2x2 / 4 colunas */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-5 lg:gap-6">
            {NAV_GROUPS.map((group) => (
              <div key={group.title}>
                <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-foreground">
                  {group.title}
                </h3>
                <ul className="mt-5 space-y-1">
                  {group.links.map((link) => (
                    <li key={link.label}>
                      {"to" in link ? (
                        <Link
                          to={link.to}
                          className="inline-flex min-h-11 w-full items-center text-left text-sm text-muted-foreground transition-colors hover:text-foreground"
                        >
                          {link.label}
                        </Link>
                      ) : "href" in link ? (
                        <a
                          href={link.href}
                          onClick={(event) => handleAnchorClick(event, link.href)}
                          className="inline-flex min-h-11 w-full items-center text-left text-sm text-muted-foreground transition-colors hover:text-foreground"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toast(link.message ?? SOON_MESSAGE)}
                          className="inline-flex min-h-11 w-full items-center text-left text-sm text-muted-foreground transition-colors hover:text-foreground"
                        >
                          {link.label}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Coluna 3: Newsletter */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-border bg-gradient-to-b from-secondary/30 to-secondary/10 p-6 backdrop-blur-sm">
              <h3 className="font-serif text-lg italic leading-tight text-foreground">
                Newsletter ainda indisponível
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                O cadastro por e-mail não está ativo. Nenhum endereço é enviado ou salvo nesta
                versão.
              </p>
            </div>
          </div>
        </div>

        {/* Barra inferior: redes sociais e direitos */}
        <div className="mt-14 border-t border-border pt-8">
          <div className="flex flex-col items-center gap-6 md:flex-row md:justify-between">
            <div className="text-center text-xs leading-relaxed text-muted-foreground md:text-right">
              <p>
                © {year} {COMPANY.name}. Todos os direitos reservados.
              </p>
              <p className="mt-1 max-w-md">
                Os preços e condições são de responsabilidade das lojas. Não há links de afiliado
                ativos nesta etapa.
              </p>
            </div>
          </div>
        </div>
      </Container>
    </footer>
  );
}
