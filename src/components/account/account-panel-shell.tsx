import { Fragment, useState, type ComponentType, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Bell,
  Clock,
  FolderHeart,
  Heart,
  HelpCircle,
  LayoutGrid,
  LoaderCircle,
  LogOut,
  Mail,
  Menu,
  ShoppingBag,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserRound,
} from "lucide-react";

import { Shell, SolPageShell } from "@/components/home3/shell";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  ACTIVE_ACCOUNT_SECTIONS,
  getAccountInitials,
  type AccountSectionDefinition,
  type AccountSectionId,
} from "@/domain/account-dashboard";
import { RECENTLY_VIEWED_LIMIT } from "@/lib/local-preferences";
import { cn } from "@/lib/utils";

type IconComponent = ComponentType<{ className?: string; strokeWidth?: number }>;

const SECTION_ICONS: Record<AccountSectionId, IconComponent> = {
  "visao-geral": LayoutGrid,
  favoritos: Heart,
  historico: Clock,
  perfil: UserRound,
  privacidade: ShieldCheck,
  alertas: Bell,
  cupons: Ticket,
  listas: FolderHeart,
};

export interface AccountPanelShellProps {
  readonly fullName: string;
  readonly email: string;
  readonly activeSection: AccountSectionId;
  readonly onSelectSection: (section: AccountSectionId) => void;
  readonly favoritesCount: number;
  readonly recentCount: number;
  readonly priceTargetsCount: number;
  readonly savedCouponsCount: number;
  readonly customListsCount: number;
  readonly isLoggingOut: boolean;
  readonly isMutating: boolean;
  readonly onLogout: () => void;
  readonly children: ReactNode;
}

/**
 * Moldura editorial do painel do cliente em `/minha-conta` (Design System Solaris).
 * Combina destaque de boas-vindas, navegação lateral no desktop, pílulas
 * roláveis + gaveta acessível no mobile, mantendo foco, contraste e zero overflow.
 */
export function AccountPanelShell({
  fullName,
  email,
  activeSection,
  onSelectSection,
  favoritesCount,
  recentCount,
  priceTargetsCount,
  savedCouponsCount,
  customListsCount,
  isLoggingOut,
  isMutating,
  onLogout,
  children,
}: AccountPanelShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const initials = getAccountInitials(fullName, email);
  const activeDef =
    ACTIVE_ACCOUNT_SECTIONS.find((s) => s.id === activeSection) ?? ACTIVE_ACCOUNT_SECTIONS[0];

  function selectAndClose(section: AccountSectionId) {
    onSelectSection(section);
    setMobileMenuOpen(false);
  }

  function getCounterBadge(sectionId: AccountSectionId): string | null {
    if (sectionId === "favoritos" && favoritesCount > 0) return String(favoritesCount);
    if (sectionId === "historico" && recentCount > 0) return String(recentCount);
    if (sectionId === "alertas" && priceTargetsCount > 0) return String(priceTargetsCount);
    if (sectionId === "cupons" && savedCouponsCount > 0) return String(savedCouponsCount);
    if (sectionId === "listas" && customListsCount > 0) return String(customListsCount);
    return null;
  }

  function renderNavButton(section: AccountSectionDefinition) {
    const Icon = SECTION_ICONS[section.id];
    const active = activeSection === section.id;
    const counter = getCounterBadge(section.id);

    return (
      <button
        key={section.id}
        type="button"
        aria-current={active ? "page" : undefined}
        onClick={() => selectAndClose(section.id)}
        className={cn(
          "group flex min-h-11 w-full items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition-all focus-visible:[--focus-ring:var(--foreground)]",
          active
            ? "border border-primary/15 bg-primary/10 text-[var(--sol-strong)] shadow-xs"
            : "text-foreground hover:bg-secondary",
        )}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <Icon className={cn("size-4 shrink-0 text-primary")} strokeWidth={2.2} />
          <span className="truncate">{section.label}</span>
        </span>

        {counter ? (
          <span
            className={cn(
              "inline-flex min-w-6 shrink-0 items-center justify-center rounded-full px-2 py-0.5 text-[0.7rem] font-bold tabular-nums",
              active
                ? "bg-primary/10 text-primary"
                : "bg-secondary text-foreground group-hover:bg-card",
            )}
          >
            {counter}
          </span>
        ) : null}
      </button>
    );
  }

  const sidebarNavContent = (
    <div className="flex flex-col gap-6">
      <div>
        <p className="px-3 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
          Seu espaço
        </p>
        <ul className="mt-2 space-y-1">
          {ACTIVE_ACCOUNT_SECTIONS.map((section) => (
            <li key={section.id}>{renderNavButton(section)}</li>
          ))}
        </ul>
      </div>

      <div className="border-t border-border pt-5">
        <Link
          to="/ajuda"
          onClick={() => setMobileMenuOpen(false)}
          className="flex min-h-[4.25rem] items-center justify-between gap-2.5 rounded-2xl border border-primary/15 bg-primary/[0.07] px-3.5 py-3 text-sm font-bold text-foreground transition-colors hover:bg-primary/[0.12]"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-card text-primary shadow-xs">
              <HelpCircle className="size-4" strokeWidth={2} aria-hidden />
            </span>
            <span>Central de ajuda</span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-primary" aria-hidden />
        </Link>
      </div>
    </div>
  );

  return (
    <SolPageShell showHeader={false} showFooter={false}>
      <Shell className="flex min-h-[calc(100dvh-2.5rem)] py-5 sm:py-8 lg:py-10">
        <div className="grid flex-1 overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-soft lg:grid-cols-[15.5rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)]">
          <aside className="hidden border-r border-border bg-secondary/25 p-4 lg:flex lg:flex-col">
            <Link
              to="/"
              aria-label="Tô Liso — início"
              className="flex min-h-12 items-center gap-3 border-b border-border px-3 pb-4"
            >
              <span
                aria-hidden
                className="grid size-9 place-items-center rounded-xl bg-ink text-primary"
              >
                <Sparkles className="size-4" strokeWidth={2.4} />
              </span>
              <span className="font-display text-base font-bold tracking-[-0.055em] text-foreground">
                Tô Liso.
              </span>
            </Link>
            <nav aria-label="Seções da conta" className="mt-4 flex-1">
              {sidebarNavContent}
            </nav>
          </aside>

          <div className="min-w-0 bg-background/35">
            <header className="relative isolate overflow-hidden border-b border-primary/10 bg-gradient-to-br from-primary/[0.08] via-card to-primary/[0.035] px-4 py-5 sm:px-7 sm:py-7 lg:px-8 lg:py-8">
              <span
                aria-hidden
                className="pointer-events-none absolute -right-20 -top-28 size-72 rounded-full border border-primary/10"
              />
              <span
                aria-hidden
                className="pointer-events-none absolute -right-9 -top-16 size-48 rounded-full border border-primary/10"
              />
              <div className="relative z-10 mb-5 flex min-w-0 items-center justify-between gap-3 lg:hidden">
                <Link
                  to="/"
                  aria-label="Tô Liso — início"
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl text-sm font-bold text-foreground"
                >
                  <span
                    aria-hidden
                    className="grid size-8 place-items-center rounded-lg bg-ink text-primary"
                  >
                    <Sparkles className="size-3.5" strokeWidth={2.4} />
                  </span>
                  <span className="font-display tracking-[-0.055em]">Tô Liso.</span>
                </Link>

                <Dialog open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                  <div className="flex min-w-0 items-center gap-2">
                    <DialogTrigger asChild>
                      <button
                        type="button"
                        aria-label="Abrir todas as seções do painel"
                        className="sol-pill-ghost min-h-10 shrink-0 px-3.5 text-xs sm:text-sm"
                      >
                        <Menu className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
                        <span>Menu</span>
                      </button>
                    </DialogTrigger>
                    <p
                      className="hidden max-w-24 truncate text-sm font-semibold text-muted-foreground min-[360px]:block"
                      aria-live="polite"
                    >
                      {activeDef.label}
                      {activeDef.status === "planned" ? " · Em breve" : ""}
                    </p>
                  </div>

                  <DialogContent
                    aria-describedby={undefined}
                    className="theme-solaris sol-inner-page content-start fixed inset-y-0 left-0 top-0 z-50 h-full max-h-dvh w-80 max-w-[88vw] translate-x-0 translate-y-0 overflow-y-auto rounded-none rounded-r-[1.5rem] border-r border-border bg-card p-5 text-foreground shadow-float sm:rounded-r-[1.5rem]"
                  >
                    <div className="mb-4 border-b border-border pb-3 pr-10">
                      <DialogTitle className="text-base font-extrabold text-foreground">
                        Seções da conta
                      </DialogTitle>
                    </div>
                    <nav aria-label="Menu completo da conta">{sidebarNavContent}</nav>
                  </DialogContent>
                </Dialog>
              </div>
              <div className="relative grid gap-4 sm:gap-6 md:grid-cols-[minmax(0,1fr)_minmax(17rem,0.82fr)] md:items-center lg:grid-cols-[minmax(0,1fr)_minmax(21rem,0.72fr)] lg:gap-8">
                <div className="min-w-0">
                  <span className="inline-flex w-fit items-center gap-2 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
                    <span aria-hidden className="h-px w-5 bg-primary" />
                    SEU ESPAÇO
                  </span>
                  <h1
                    id="account-page-heading"
                    className="mt-2.5 text-3xl font-extrabold tracking-[-0.045em] text-foreground sm:text-4xl"
                  >
                    Minha conta.
                  </h1>
                  <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
                    Seu perfil, seus achados guardados e os produtos que você viu recentemente.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <Link to="/ofertas" className="sol-pill text-sm shadow-soft">
                      Explorar ofertas
                      <ArrowRight className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
                    </Link>
                  </div>
                </div>

                <section
                  aria-label="Dados do perfil"
                  className="relative isolate overflow-hidden rounded-[1.5rem] border border-border/80 bg-card/90 p-4 shadow-soft backdrop-blur-sm sm:p-5"
                >
                  <ShoppingBag
                    className="pointer-events-none absolute -right-3 -top-4 size-24 rotate-12 text-primary/[0.07] max-[359px]:hidden"
                    strokeWidth={1.2}
                    aria-hidden
                  />
                  <div className="relative flex min-w-0 items-center gap-3.5">
                    <span
                      aria-hidden
                      className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary text-base font-extrabold text-primary-foreground shadow-soft sm:size-16 sm:text-lg"
                    >
                      {initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                        Seu perfil
                      </p>
                      <p className="mt-1 break-words text-sm font-extrabold leading-snug text-foreground min-[360px]:text-base sm:text-lg">
                        {fullName || email}
                      </p>
                    </div>
                  </div>
                  {fullName ? (
                    <p className="relative mt-2 flex items-start gap-1.5 break-words text-xs leading-relaxed text-muted-foreground">
                      <Mail className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
                      <span className="min-w-0">
                        {email.split(/([.@_+-])/).map((part, index) => (
                          <Fragment key={index}>
                            {part}
                            {/[.@_+-]/.test(part) ? <wbr /> : null}
                            {part === "@" ? <br className="min-[320px]:hidden" /> : null}
                          </Fragment>
                        ))}
                      </span>
                    </p>
                  ) : null}
                  <div className="relative mt-4 flex flex-wrap gap-2 lg:gap-1 max-[319px]:flex-col max-[319px]:gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSelectSection("perfil")}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-primary/20 bg-primary/[0.07] px-3.5 text-xs font-bold text-[var(--sol-strong)] transition-colors hover:bg-primary/[0.12] max-[319px]:w-full max-[319px]:justify-center sm:text-sm"
                    >
                      <UserRound className="size-4" strokeWidth={2} aria-hidden />
                      Editar perfil
                      <ArrowRight className="size-3.5" strokeWidth={2.2} aria-hidden />
                    </button>
                    <button
                      type="button"
                      disabled={isMutating}
                      aria-busy={isLoggingOut}
                      className="sol-pill-ghost min-h-10 px-3.5 text-xs max-[319px]:w-full max-[319px]:justify-center sm:text-sm"
                      onClick={onLogout}
                    >
                      {isLoggingOut ? (
                        <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden />
                      ) : (
                        <LogOut className="size-4 shrink-0" strokeWidth={2} aria-hidden />
                      )}
                      {isLoggingOut ? "Saindo…" : "Sair da conta"}
                    </button>
                  </div>
                </section>
              </div>
            </header>

            <div className="p-4 sm:p-6 lg:p-8">
              <div className="min-w-0 space-y-6">
                <p className="sr-only" role="status" aria-live="polite">
                  Seção ativa: {activeDef.label}
                  {activeDef.status === "planned" ? " (em breve)" : ""}
                </p>
                {children}
              </div>
            </div>
          </div>
        </div>
      </Shell>
    </SolPageShell>
  );
}
