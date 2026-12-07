import { type ReactNode } from "react";
import { useAccount } from "@/hooks/use-account";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import { Shell } from "@/components/home3/shell";
import { SolFooter } from "@/components/home3/sol-footer";
import { SolHeader } from "@/components/home3/sol-header";
import { cn } from "@/lib/utils";

export interface AuthShellProps {
  /** Rótulo curto acima do título (ex.: "Acesso"). */
  eyebrow: string;
  title: string;
  description: string;
  /** Formulário da página. */
  children: ReactNode;
  /** Linha de apoio abaixo do cartão (links secundários). */
  footer?: ReactNode;
  className?: string;
}

/**
 * Moldura editorial compartilhada pelas páginas de autenticação.
 *
 * Usa o tema Solaris da home. Os formulários enviam as operações de conta
 * para funções de servidor; esta moldura apresenta a disponibilidade da conexão.
 */
export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
  className,
}: AuthShellProps) {
  const account = useAccount();

  return (
    <div className="theme-solaris auth-page flex min-h-dvh flex-col bg-background text-foreground">
      <a
        href="#sol-conteudo"
        className="sr-only rounded-full bg-primary px-4 py-3 text-sm font-bold text-primary-foreground focus-visible:not-sr-only focus-visible:absolute focus-visible:left-4 focus-visible:top-4 focus-visible:z-[100]"
      >
        Pular para o conteúdo principal
      </a>

      <SolHeader />

      <main
        id="sol-conteudo"
        tabIndex={-1}
        className="relative flex flex-1 items-center py-9 sm:py-12 lg:py-16"
      >
        <Shell className="grid items-center gap-9 lg:grid-cols-[minmax(0,1.05fr)_minmax(23rem,0.85fr)] lg:gap-16 xl:gap-24">
          <section className="mx-auto w-full max-w-[39rem] lg:mx-0">
            <Link
              to="/"
              className="group inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <ArrowLeft
                className="size-4 transition-transform duration-200 group-hover:-translate-x-1"
                strokeWidth={2.2}
                aria-hidden
              />
              Voltar ao início
            </Link>

            <header className="mt-8 sm:mt-10 lg:mt-12">
              {eyebrow ? (
                <div
                  data-sol-overline
                  className="mb-5 flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.2em] text-[var(--sol-strong)]"
                >
                  <span className="h-px w-8 bg-primary" aria-hidden />
                  {eyebrow}
                </div>
              ) : null}
              <h1 className="max-w-[13ch] font-display text-[clamp(2.65rem,5.6vw,5.1rem)] font-semibold leading-[0.98] tracking-[-0.055em] text-balance text-foreground">
                {title}
              </h1>
              <p className="mt-5 max-w-[42ch] text-base leading-[1.75] text-pretty text-muted-foreground sm:text-lg">
                {description}
              </p>
            </header>

            <div
              className="mt-12 hidden max-w-[28rem] items-center gap-5 lg:flex"
              aria-hidden="true"
            >
              <div className="relative grid size-[4.5rem] shrink-0 place-items-center rounded-full border border-primary/25">
                <span className="size-8 rounded-full border-[0.45rem] border-primary/80" />
                <span className="absolute -right-1 top-2 size-2 rounded-full bg-[var(--navy)]" />
              </div>
              <span className="h-px flex-1 bg-border" />
              <span className="size-2 rounded-full bg-primary/70" />
            </div>
          </section>

          <div className="mx-auto w-full max-w-[30rem] lg:mx-0 lg:justify-self-end">
            <div
              className={cn(
                "sol-card relative rounded-[1.6rem] border border-border/80 bg-card p-6 shadow-lift sm:p-8",
                className,
              )}
            >
              <span
                className="absolute left-8 top-0 h-1 w-14 rounded-b-full bg-primary"
                aria-hidden="true"
              />
              {!account.isPending && (!account.data?.configured || account.isError) ? (
                <div
                  role="alert"
                  className="mb-6 rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-left"
                >
                  <p className="text-sm font-bold text-foreground">
                    {account.isError
                      ? "Falha na conexão de contas."
                      : "Conta não configurada neste ambiente."}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {account.error instanceof Error
                      ? account.error.message
                      : "Configure a URL e a chave pública do Supabase para habilitar o login."}
                  </p>
                  {account.isError ? (
                    <button
                      type="button"
                      disabled={account.isFetching}
                      aria-busy={account.isFetching}
                      onClick={() => account.refetch()}
                      className="mt-2 min-h-11 text-sm font-semibold text-primary underline"
                    >
                      {account.isFetching ? "Conectando…" : "Tentar conectar novamente"}
                    </button>
                  ) : null}
                </div>
              ) : null}
              {children}
            </div>

            {footer ? (
              <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div>
            ) : null}

            <p className="mt-4 flex items-start justify-center gap-2 px-2 text-center text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-primary"
                strokeWidth={2}
                aria-hidden
              />
              <span>Use uma senha exclusiva para sua conta Tô Liso.</span>
            </p>
          </div>
        </Shell>
      </main>

      <SolFooter />
    </div>
  );
}

/**
 * Link textual de conta com contraste sobre o fundo claro Solaris.
 *
 * Ergonomia touch: `inline-flex` + `min-h-11` garantem 44px de altura de alvo
 * mesmo quando o texto tem apenas ~18px de caixa (WCAG 2.5.8), sem alterar o
 * ritmo tipográfico da linha em desktop.
 */
export const authLink =
  "inline-flex min-h-11 items-center rounded-sm font-semibold text-[var(--sol-strong)] underline underline-offset-4 transition-colors hover:text-[var(--navy)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

/** Campos opacos e legíveis, sem herdar transparência dos temas alternativos. */
export const authInput =
  "h-12 min-h-12 rounded-xl border-input bg-card text-base text-foreground placeholder:text-muted-foreground shadow-none transition-[border-color,box-shadow] md:text-base focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 aria-invalid:border-destructive";

export const authButton =
  "inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--sol-strong)] px-6 py-3 text-base font-semibold text-white shadow-soft transition-[background-color,box-shadow,transform] duration-normal ease-premium hover:-translate-y-px hover:bg-[var(--navy)] hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60";
