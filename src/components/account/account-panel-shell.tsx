import { useState, type ComponentType, type ReactNode } from "react";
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
  Share2,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserRound,
  Wallet,
} from "lucide-react";

import { Shell, SolPageShell } from "@/components/home3/shell";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  ACTIVE_ACCOUNT_SECTIONS,
  PLANNED_ACCOUNT_SECTIONS,
  getAccountInitials,
  getFirstName,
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
  clube: Wallet,
  indicacoes: Share2,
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
 * Combina destaque de boas-vindas, barra lateral fixa no desktop, pílulas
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
  const firstName = getFirstName(fullName);
  const activeDef =
    ACTIVE_ACCOUNT_SECTIONS.find((s) => s.id === activeSection) ??
    PLANNED_ACCOUNT_SECTIONS.find((s) => s.id === activeSection) ??
    ACTIVE_ACCOUNT_SECTIONS[0];

  function selectAndClose(section: AccountSectionId) {
    onSelectSection(section);
    setMobileMenuOpen(false);
  }

  function getCounterBadge(sectionId: AccountSectionId): string | null {
    if (sectionId === "favoritos") return String(favoritesCount);
    if (sectionId === "historico") return `${recentCount}/${RECENTLY_VIEWED_LIMIT}`;
    if (sectionId === "alertas" && priceTargetsCount > 0) return String(priceTargetsCount);
    if (sectionId === "cupons" && savedCouponsCount > 0) return String(savedCouponsCount);
    if (sectionId === "listas" && customListsCount > 0) return String(customListsCount);
    return null;
  }

  function renderNavButton(section: AccountSectionDefinition, compact = false) {
    const Icon = SECTION_ICONS[section.id];
    const active = activeSection === section.id;
    const isPlanned = section.status === "planned";
    const counter = getCounterBadge(section.id);

    return (
      <button
        key={section.id}
        type="button"
        aria-current={active ? "page" : undefined}
        onClick={() => selectAndClose(section.id)}
        className={cn(
          "group flex min-h-11 w-full items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition-all",
          active
            ? "bg-ink text-white shadow-soft"
            : isPlanned
              ? "text-foreground/80 hover:bg-secondary hover:text-foreground"
              : "text-foreground hover:bg-secondary",
          compact && "w-auto shrink-0 rounded-full px-4 py-2",
        )}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <Icon
            className={cn(
              "size-4 shrink-0",
              active
                ? "text-orange-200"
                : isPlanned
                  ? "text-muted-foreground group-hover:text-primary"
                  : "text-primary",
            )}
            strokeWidth={2.2}
          />
          <span className="truncate">{compact ? section.shortLabel : section.label}</span>
        </span>

        {counter ? (
          <span
            className={cn(
              "inline-flex min-w-6 shrink-0 items-center justify-center rounded-full px-2 py-0.5 text-[0.7rem] font-bold tabular-nums",
              active
                ? "bg-white/12 text-white"
                : "bg-secondary text-foreground group-hover:bg-card",
            )}
          >
            {counter}
          </span>
        ) : isPlanned && !compact ? (
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.08em]",
              active
                ? "bg-white/20 text-primary-foreground"
                : "bg-secondary text-muted-foreground group-hover:bg-card",
            )}
          >
            Em breve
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
        <p className="flex items-center gap-1.5 px-3 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
          <Sparkles className="size-3.5 text-[var(--sol-strong)]" strokeWidth={2.2} aria-hidden />
          Em breve no Clube
        </p>
        <ul className="mt-2 space-y-1">
          {PLANNED_ACCOUNT_SECTIONS.map((section) => (
            <li key={section.id}>{renderNavButton(section)}</li>
          ))}
        </ul>
      </div>

      <div className="space-y-1.5 border-t border-border pt-5">
        <Link
          to="/ofertas"
          onClick={() => setMobileMenuOpen(false)}
          className="flex min-h-11 items-center justify-between gap-2 rounded-2xl bg-secondary/75 px-3.5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary hover:text-[var(--sol-strong)]"
        >
          <span>Explorar ofertas</span>
          <ArrowRight className="size-4 shrink-0 text-[var(--sol-strong)]" aria-hidden />
        </Link>
        <Link
          to="/ajuda"
          onClick={() => setMobileMenuOpen(false)}
          className="flex min-h-11 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <HelpCircle className="size-4 shrink-0" strokeWidth={2} aria-hidden />
          <span>Central de ajuda</span>
        </Link>
      </div>
    </div>
  );

  return (
    <SolPageShell>
      <Shell className="py-6 sm:py-10 lg:py-12">
        {/* Banner superior de identidade do titular */}
        <section
          aria-labelledby="account-page-heading"
          className="sol-band relative isolate overflow-hidden rounded-[1.75rem] p-5 sm:p-8"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute -right-20 -top-36 size-[22rem] rounded-full border border-white/10"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-12 -top-28 size-72 rounded-full border border-white/10"
          />

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
              <div
                aria-hidden
                className="relative grid size-16 shrink-0 place-items-center rounded-[1.125rem] bg-primary text-xl font-bold tracking-tight text-white shadow-soft sm:size-[4.5rem] sm:text-2xl"
              >
                {initials}
                <span className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full bg-card shadow-xs">
                  <span className="size-2.5 rounded-full bg-[oklch(0.55_0.15_158)]" />
                </span>
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex w-fit items-center gap-2 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-orange-200">
                    <span aria-hidden className="h-px w-5 bg-orange-300" />
                    Seu espaço
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-1 text-xs font-semibold text-white/85">
                    <span className="size-2 rounded-full bg-[oklch(0.50_0.15_158)]" aria-hidden />
                    Sessão ativa
                  </span>
                </div>

                <h1
                  id="account-page-heading"
                  className="mt-2.5 text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl"
                >
                  Minha conta
                </h1>

                <p className="mt-2 max-w-[56ch] text-sm leading-relaxed text-white/75 sm:text-base">
                  {firstName ? (
                    <>
                      <strong className="font-bold text-white">Olá, {firstName}.</strong>{" "}
                    </>
                  ) : null}
                  Seu perfil, seus achados guardados e os produtos que você viu recentemente.
                </p>

                <p className="mt-2.5 inline-flex max-w-full items-center gap-2 rounded-lg border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-medium text-white/85">
                  <Mail className="size-3.5 shrink-0 text-orange-200" aria-hidden />
                  <span className="truncate">{email}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
              <Link to="/ofertas" className="sol-pill text-sm">
                Explorar ofertas
                <ArrowRight className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
              </Link>
              <button
                type="button"
                disabled={isMutating}
                aria-busy={isLoggingOut}
                className="sol-pill-ghost text-sm"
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
          </div>
        </section>

        {/* Navegação móvel/tablet: barra de pílulas + gaveta completa */}
        <div className="mt-5 flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Abrir todas as seções do painel"
            className="sol-pill-ghost shrink-0 px-3.5 text-xs sm:text-sm"
          >
            <Menu className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
            <span>Menu</span>
          </button>

          <nav
            aria-label="Atalhos das seções da conta"
            className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-1"
          >
            {ACTIVE_ACCOUNT_SECTIONS.map((section) => renderNavButton(section, true))}
            {PLANNED_ACCOUNT_SECTIONS.map((section) => renderNavButton(section, true))}
          </nav>
        </div>

        <Dialog open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <DialogContent className="theme-solaris sol-inner-page fixed inset-y-0 left-0 top-0 z-50 h-full max-h-dvh w-80 max-w-[88vw] translate-x-0 translate-y-0 overflow-y-auto rounded-none rounded-r-[1.5rem] border-r border-border bg-card p-5 text-foreground shadow-float sm:rounded-r-[1.5rem]">
            <div className="mb-4 border-b border-border pb-3 pr-10">
              <DialogTitle className="text-base font-extrabold text-foreground">
                Seções da conta
              </DialogTitle>
            </div>
            <nav aria-label="Menu completo da conta">{sidebarNavContent}</nav>
          </DialogContent>
        </Dialog>

        {/* Grade principal: sidebar fixa no desktop + conteúdo da seção ativa */}
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[17.5rem_minmax(0,1fr)] lg:gap-8">
          <aside className="hidden lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:block">
            <nav aria-label="Seções da conta" className="sol-card p-3">
              {sidebarNavContent}
            </nav>
          </aside>

          <div className="min-w-0 space-y-6">
            <p className="sr-only" role="status" aria-live="polite">
              Seção ativa: {activeDef.label}
              {activeDef.status === "planned" ? " (em breve)" : ""}
            </p>
            {children}
          </div>
        </div>
      </Shell>
    </SolPageShell>
  );
}
