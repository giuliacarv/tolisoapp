import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

import { SolFooter } from "./sol-footer";
import { SolHeader } from "./sol-header";

/** Container do tema Solaris — respiro maior que o da home Obsidian. */
export function Shell({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("mx-auto w-full max-w-[84rem] px-[clamp(1rem,4vw,2.5rem)]", className)}
      {...props}
    />
  );
}

export interface SolPageShellProps {
  children: ReactNode;
  mainId?: string;
  className?: string;
  mainClassName?: string;
}

/**
 * Moldura Solaris compartilhada por todas as páginas internas.
 * Garante a mesma identidade visual da home principal (`/`): tema lavanda,
 * cabeçalho flutuante em cápsula, tipografia Poppins e rodapé em faixa laranja.
 */
export function SolPageShell({
  children,
  mainId = "sol-conteudo",
  className,
  mainClassName,
}: SolPageShellProps) {
  return (
    <div
      className={cn(
        "theme-solaris sol-inner-page flex min-h-dvh flex-col bg-background text-foreground",
        className,
      )}
    >
      <a
        href={`#${mainId}`}
        className="sr-only rounded-full bg-primary px-4 py-3 text-sm font-bold text-primary-foreground focus-visible:not-sr-only focus-visible:absolute focus-visible:left-4 focus-visible:top-4 focus-visible:z-[100]"
      >
        Pular para o conteúdo principal
      </a>

      <SolHeader />

      <main id={mainId} tabIndex={-1} className={cn("flex-1", mainClassName)}>
        {children}
      </main>

      <SolFooter />
    </div>
  );
}

export interface SolPageHeroProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Faixa laranja de alto contraste ou superfície lavanda com halo suave. */
  variant?: "default" | "band";
  children?: ReactNode;
  className?: string;
}

/** Cabeçalho editorial Solaris das páginas internas. */
export function SolPageHero({
  eyebrow,
  title,
  description,
  variant = "default",
  children,
  className,
}: SolPageHeroProps) {
  if (variant === "band") {
    return (
      <section className={cn("pb-6 pt-[clamp(1.75rem,4vw,3rem)]", className)}>
        <Shell>
          <div className="sol-band rounded-[2.5rem] p-[clamp(1.75rem,4.5vw,3.5rem)] shadow-lift">
            <div className="max-w-3xl">
              {eyebrow ? (
                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-white">
                  {eyebrow}
                </span>
              ) : null}
              <h1 className="mt-4 text-balance text-[clamp(2rem,5.5vw,3.75rem)] text-white">
                {title}
              </h1>
              {description ? (
                <p className="mt-4 max-w-[58ch] text-pretty text-[clamp(0.95rem,1.5vw,1.1rem)] leading-relaxed text-white">
                  {description}
                </p>
              ) : null}
              {children ? <div className="mt-7">{children}</div> : null}
            </div>
          </div>
        </Shell>
      </section>
    );
  }

  return (
    <section
      className={cn(
        "relative overflow-hidden pb-[clamp(2rem,4.5vw,3.5rem)] pt-[clamp(2rem,5vw,4rem)]",
        className,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-primary/12 blur-[110px]"
      />
      <Shell>
        <div className="max-w-3xl">
          {eyebrow ? (
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-primary/10 px-3.5 py-1.5 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
              {eyebrow}
            </span>
          ) : null}
          <h1 className="mt-4 text-balance text-[clamp(2rem,5.5vw,3.75rem)] text-foreground">
            {title}
          </h1>
          {description ? (
            <p className="mt-4 max-w-[58ch] text-pretty text-[clamp(0.95rem,1.5vw,1.1rem)] leading-relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}
          {children ? <div className="mt-7">{children}</div> : null}
        </div>
      </Shell>
    </section>
  );
}

export interface SolSectionProps extends ComponentProps<"section"> {
  id?: string;
}

/** Seção com ritmo vertical fluido e âncora compensando o header flutuante. */
export function SolSection({ className, ...props }: SolSectionProps) {
  return (
    <section className={cn("scroll-mt-28 py-[clamp(3.5rem,8vw,7rem)]", className)} {...props} />
  );
}

export interface SolHeadingProps {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  align?: "left" | "center";
  as?: "h1" | "h2";
  action?: ReactNode;
  className?: string;
}

/** Cabeçalho de seção: sobrancelha em pílula + título display + apoio. */
export function SolHeading({
  eyebrow,
  title,
  description,
  align = "left",
  as: Heading = "h2",
  action,
  className,
}: SolHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between",
        align === "center" && "sm:flex-col sm:items-center",
        className,
      )}
    >
      <div
        className={cn(
          "flex max-w-2xl flex-col gap-3",
          align === "center" && "items-center text-center",
        )}
      >
        {eyebrow ? (
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
            {eyebrow}
          </span>
        ) : null}
        <Heading className="text-balance text-[clamp(1.9rem,5vw,3.4rem)] text-foreground">
          {title}
        </Heading>
        {description ? (
          <p className="max-w-[52ch] text-pretty text-[clamp(0.95rem,1.4vw,1.05rem)] leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
