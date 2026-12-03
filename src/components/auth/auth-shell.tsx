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

      <main id="sol-conteudo" tabIndex={-1} className="flex flex-1 flex-col py-8 sm:py-12">
        <Shell>
          <div className="mx-auto w-full max-w-[32rem]">
            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-2 rounded-full text-sm font-semibold text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <ArrowLeft className="size-4" strokeWidth={2.2} aria-hidden />
              Voltar ao início
            </Link>

            <div className="mt-4 sm:mt-6">
              {eyebrow ? (
                <span className="inline-flex w-fit items-center rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
                  {eyebrow}
                </span>
              ) : null}
              <h1 className="mt-3 text-3xl leading-tight tracking-tight text-balance text-foreground sm:text-4xl">
                {title}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-pretty text-muted-foreground">
                {description}
              </p>
            </div>

            <div className={cn("sol-card mt-6 border border-border p-6 sm:p-8", className)}>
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

            <p className="mt-4 flex items-start justify-center gap-2 text-center text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-primary"
                strokeWidth={2}
                aria-hidden
              />
              <span>Use uma senha exclusiva para sua conta EconomizAI.</span>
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
  "inline-flex min-h-11 items-center rounded-sm font-semibold text-accent underline underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

/** Campos opacos e legíveis, sem herdar transparência dos temas alternativos. */
export const authInput =
  "h-12 min-h-12 rounded-2xl border-input bg-card text-base text-foreground placeholder:text-muted-foreground shadow-none transition-[border-color,box-shadow] md:text-base focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 aria-invalid:border-destructive";

export const authButton =
  "inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--sol-strong)] px-6 py-3 text-base font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:bg-[var(--navy)] hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60";
