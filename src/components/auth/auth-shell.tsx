import { type ReactNode } from "react";
import { useAccount } from "@/hooks/use-account";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ShieldCheck } from "lucide-react";

import { brand } from "@/components/brand/assets";
import { Shell } from "@/components/home3/shell";
import { SolFooter } from "@/components/home3/sol-footer";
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
  /** Mostra o seletor Entrar / Criar conta com a opção atual marcada. */
  tab?: "entrar" | "criar";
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
  tab,
}: AuthShellProps) {
  const account = useAccount();

  return (
    <div className="theme-solaris auth-page flex min-h-[calc(100dvh-var(--site-header-height)-var(--site-mobile-nav-height)-env(safe-area-inset-bottom))] flex-col bg-background text-foreground">
      <main
        id="sol-conteudo"
        tabIndex={-1}
        className="tl relative flex flex-1 flex-col lg:justify-center lg:py-12"
      >
        <Shell className="grid gap-5 !px-0 lg:mx-auto lg:w-[90%] lg:max-w-[180rem] lg:grid-cols-[minmax(0,1.35fr)_minmax(26rem,1fr)] lg:items-center lg:gap-[clamp(2rem,4vw,6rem)] lg:!px-0">
          <section className="relative w-full overflow-hidden rounded-b-[36px] bg-[var(--brand)] px-5 pb-7 pt-3 text-[var(--on-brand)] lg:self-stretch lg:rounded-[40px] lg:p-[clamp(3rem,4vw,6rem)]">
            <img
              src={brand.lisoSacou}
              alt=""
              className="absolute right-6 top-10 size-24 lg:bottom-[6%] lg:right-[5%] lg:top-auto lg:size-[clamp(9rem,11vw,16rem)]"
            />
            <Link
              to="/"
              className="relative inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--on-brand)] no-underline"
            >
              <ChevronLeft className="size-4" aria-hidden />
              Voltar ao início
            </Link>

            <header className="relative mt-3 lg:mt-[clamp(2rem,4svh,4rem)] xl:pr-[clamp(9rem,12vw,17rem)]">
              {eyebrow ? (
                <p className="m-0 mb-3 max-w-[70%] text-[13px] font-semibold">{eyebrow}</p>
              ) : null}
              <h1 className="disp m-0 max-w-[10ch] text-[44px] leading-[0.95] lg:max-w-[12ch] lg:text-[clamp(56px,5.2vw,120px)] lg:[overflow-wrap:normal] lg:[hyphens:manual]">
                {title}
              </h1>
              <p className="m-0 mt-4 max-w-[34ch] text-[15px] lg:max-w-[40ch] lg:text-[clamp(19px,1.25vw,24px)]">
                {description}
              </p>
            </header>
          </section>

          <div className="mx-auto w-full max-w-[30rem] px-5 pb-8 lg:mx-auto lg:max-w-[36rem] lg:px-0 lg:pb-0">
            {tab ? (
              <nav
                aria-label="Acesso à conta"
                className="mb-4 grid grid-cols-2 gap-1 rounded-full bg-[var(--tint)] p-1"
              >
                {(
                  [
                    ["entrar", "/entrar", "Entrar"],
                    ["criar", "/criar-conta", "Criar conta"],
                  ] as const
                ).map(([id, to, label]) => (
                  <Link
                    key={id}
                    to={to}
                    aria-current={tab === id ? "page" : undefined}
                    className={cn(
                      "grid min-h-11 place-items-center rounded-full text-sm font-bold text-[var(--ink)] no-underline",
                      tab === id && "bg-[var(--ink)] !text-[var(--surface)]",
                    )}
                  >
                    {label}
                  </Link>
                ))}
              </nav>
            ) : null}
            <div className={cn("relative lg:rounded-[28px] lg:bg-card lg:p-8", className)}>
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
              <span>
                Use uma senha exclusiva para sua conta pescapromo.com. A gente nunca pede dados de
                pagamento.
              </span>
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
  "h-14 min-h-14 rounded-2xl border-[1.5px] border-input bg-card text-base text-foreground placeholder:text-muted-foreground shadow-none transition-[border-color,box-shadow] md:text-base focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 aria-invalid:border-destructive";

export const authButton =
  "inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--sol-strong)] px-6 py-3 text-base font-semibold text-white shadow-soft transition-[background-color,box-shadow,transform] duration-normal ease-premium hover:-translate-y-px hover:bg-[var(--navy)] hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60";
