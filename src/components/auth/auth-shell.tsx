import { type ReactNode } from "react";
import { useAccount } from "@/hooks/use-account";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import { Container } from "@/components/home/primitives";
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
export function AuthShell({ title, description, children, footer, className }: AuthShellProps) {
  const account = useAccount();

  return (
    <div className="theme-solaris auth-page min-h-dvh bg-background text-foreground">
      <Container className="flex min-h-dvh flex-col py-6 sm:py-10">
        <div className="mx-auto w-full max-w-[30rem]">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <ArrowLeft className="size-4" strokeWidth={2} aria-hidden />
            Voltar ao início
          </Link>

          <div className="mt-5 sm:mt-7">
            <h1 className="text-3xl leading-tight tracking-tight text-balance text-foreground sm:text-4xl">
              {title}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-pretty text-muted-foreground">
              {description}
            </p>
          </div>

          <div
            className={cn(
              "mt-6 rounded-[1rem] border border-border bg-card p-5 shadow-soft sm:p-7",
              className,
            )}
          >
            {!account.isPending && (!account.data?.configured || account.isError) ? (
              <div
                role="alert"
                className="mb-6 rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-left"
              >
                <p className="text-sm font-semibold text-foreground">
                  Conexão de contas indisponível.
                </p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Não foi possível conectar ao serviço de contas. Confira sua conexão e tente
                  novamente.
                </p>
                <button
                  type="button"
                  onClick={() => account.refetch()}
                  className="mt-2 min-h-11 text-sm font-semibold underline"
                >
                  Tentar conectar novamente
                </button>
              </div>
            ) : null}
            {children}
          </div>

          {footer ? (
            <div className="mt-4 text-center text-sm text-muted-foreground">{footer}</div>
          ) : null}

          <p className="mt-4 flex items-start justify-center gap-2 text-center text-xs leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden />
            <span>Use uma senha exclusiva para sua conta EconomizAI.</span>
          </p>
        </div>
      </Container>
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
  "h-12 min-h-12 rounded-[0.625rem] border-input bg-card text-base text-foreground placeholder:text-muted-foreground shadow-none transition-[border-color,box-shadow] md:text-base focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 aria-invalid:border-destructive";

export const authButton =
  "inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[0.625rem] bg-[var(--sol-strong)] px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-[var(--navy)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60";
