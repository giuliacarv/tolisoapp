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
  Menu,
  ShieldCheck,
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
    <SolPageShell showFooter={false}>
      <Shell className="flex min-h-[calc(100dvh-var(--site-header-height)-var(--site-mobile-nav-height)-env(safe-area-inset-bottom))] py-5 sm:py-8 lg:py-10">
        <div className="tl grid flex-1 content-start gap-4 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-6">
          <aside className="hidden self-start rounded-[28px] bg-card p-4 lg:flex lg:flex-col">
            <nav aria-label="Seções da conta" className="flex-1">
              {sidebarNavContent}
            </nav>
          </aside>

          <div className="min-w-0">
            <header className="relative">
              <div className="relative z-10 mb-5 flex min-w-0 items-center justify-between gap-3 lg:hidden">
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
              <h1 id="account-page-heading" className="sr-only">
                Minha conta.
              </h1>
              <section aria-label="Dados do perfil" className="flex min-w-0 flex-col gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden
                    className="grid size-14 shrink-0 place-items-center rounded-full border-4 border-[var(--pop-deep)] bg-[var(--pop)] text-base font-extrabold text-[var(--on-pop)]"
                  >
                    {initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="disp m-0 break-words text-[28px] leading-none lg:text-[48px]">
                      {fullName ? `Oi, ${fullName.trim().split(/\s+/)[0]}.` : "Oi."}
                    </p>
                    <p className="m-0 mt-1 break-all text-[13px] text-muted-foreground">{email}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 max-[319px]:flex-col">
                  <button
                    type="button"
                    onClick={() => onSelectSection("perfil")}
                    className="tl-btn tl-btn--ghost !min-h-11 text-sm"
                  >
                    <UserRound className="size-4" aria-hidden />
                    Editar perfil
                  </button>
                  <button
                    type="button"
                    disabled={isMutating}
                    aria-busy={isLoggingOut}
                    className="tl-btn tl-btn--ghost !min-h-11 text-sm"
                    onClick={onLogout}
                  >
                    {isLoggingOut ? (
                      <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden />
                    ) : (
                      <LogOut className="size-4 shrink-0" aria-hidden />
                    )}
                    {isLoggingOut ? "Saindo…" : "Sair da conta"}
                  </button>
                </div>
              </section>
            </header>

            <div className="pt-4">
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
