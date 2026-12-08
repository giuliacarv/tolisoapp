import type { ComponentProps, ReactNode } from "react";

import { useSolReveal } from "@/hooks/use-sol-reveal";
import { cn } from "@/lib/utils";

import { SolFooter } from "./sol-footer";
import { SolHeader } from "./sol-header";

/** Container editorial do tema Solaris. */
export function Shell({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("mx-auto w-full max-w-[88rem] px-[clamp(1rem,4vw,2.75rem)]", className)}
      {...props}
    />
  );
}

export interface SolPageShellProps {
  children: ReactNode;
  mainId?: string;
  className?: string;
  mainClassName?: string;
  showHeader?: boolean;
  showFooter?: boolean;
}

/**
 * Moldura Solaris compartilhada por todas as páginas internas.
 * Garante a identidade editorial compartilhada: papel quente, tinta navy,
 * tipografia geométrica e laranja reservado para ações.
 */
export function SolPageShell({
  children,
  mainId = "sol-conteudo",
  className,
  mainClassName,
  showHeader = true,
  showFooter = true,
}: SolPageShellProps) {
  useSolReveal();

  return (
    <div
      className={cn(
        "theme-solaris sol-inner-page flex min-h-dvh flex-col bg-background text-foreground",
        className,
      )}
    >
      <a
        href={`#${mainId}`}
        tabIndex={0}
        className="fixed left-4 top-4 z-[100] -translate-y-[200%] rounded-full bg-primary px-4 py-3 text-sm font-bold text-primary-foreground focus-visible:translate-y-0"
      >
        Pular para o conteúdo principal
      </a>

      {showHeader ? <SolHeader /> : null}

      <main id={mainId} tabIndex={-1} className={cn("flex-1", mainClassName)}>
        {children}
      </main>

      {showFooter ? <SolFooter /> : null}
    </div>
  );
}

export interface SolPageHeroProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Superfície de tinta profunda ou cabeçalho sobre papel. */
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
      <section className={cn("pb-6 pt-[clamp(1.75rem,4vw,3rem)]", className)} data-sol-reveal>
        <Shell>
          <div className="sol-band relative isolate overflow-hidden rounded-[1.75rem] p-[clamp(1.75rem,4.5vw,4rem)]">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-12 -top-20 -z-10 size-72 rounded-full border border-white/10 sm:size-96"
            />
            <div className="max-w-3xl">
              {eyebrow ? (
                <span
                  data-sol-overline
                  className="inline-flex w-fit items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.2em] text-orange-200"
                >
                  <span aria-hidden className="h-px w-7 bg-orange-300" />
                  {eyebrow}
                </span>
              ) : null}
              <h1 className="mt-5 max-w-[16ch] text-balance text-[clamp(2.4rem,6vw,5rem)] text-white">
                {title}
              </h1>
              {description ? (
                <p className="mt-5 max-w-[55ch] text-pretty text-[clamp(0.95rem,1.5vw,1.1rem)] leading-relaxed text-white/75">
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
        "relative overflow-hidden pb-[clamp(2rem,4.5vw,3.5rem)] pt-[clamp(2.75rem,6vw,5rem)]",
        className,
      )}
      data-sol-reveal
    >
      <Shell>
        <div className="max-w-3xl">
          {eyebrow ? (
            <span
              data-sol-overline
              className="inline-flex w-fit items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.2em] text-[var(--sol-strong)]"
            >
              <span aria-hidden className="h-px w-7 bg-primary" />
              {eyebrow}
            </span>
          ) : null}
          <h1 className="mt-5 max-w-[18ch] text-balance text-[clamp(2.4rem,6vw,5rem)] text-foreground">
            {title}
          </h1>
          {description ? (
            <p className="mt-5 max-w-[58ch] text-pretty text-[clamp(0.95rem,1.5vw,1.1rem)] leading-relaxed text-muted-foreground">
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

/** Seção com ritmo editorial fluido e âncora compensando o header. */
export function SolSection({ className, ...props }: SolSectionProps) {
  return (
    <section
      className={cn("scroll-mt-28 py-[clamp(3rem,6vw,5.5rem)]", className)}
      data-sol-reveal
      {...props}
    />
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
  contentClassName?: string;
}

/** Cabeçalho de seção com hierarquia editorial e marcação laranja precisa. */
export function SolHeading({
  eyebrow,
  title,
  description,
  align = "left",
  as: Heading = "h2",
  action,
  className,
  contentClassName,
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
          contentClassName,
          align === "center" && "items-center text-center",
        )}
      >
        {eyebrow ? (
          <span
            data-sol-overline
            className="inline-flex w-fit items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.2em] text-[var(--sol-strong)]"
          >
            <span aria-hidden className="h-px w-6 bg-primary" />
            {eyebrow}
          </span>
        ) : null}
        <Heading className="text-balance text-[clamp(2rem,5vw,4rem)] text-foreground">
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
