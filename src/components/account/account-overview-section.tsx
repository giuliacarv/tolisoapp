import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Download,
  FolderHeart,
  Heart,
  HelpCircle,
  KeyRound,
  Share2,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserRound,
  Wallet,
} from "lucide-react";

import { productPriceLabel } from "@/domain/products/price-label";
import {
  PLANNED_ACCOUNT_SECTIONS,
  type AccountSectionId,
  type PlannedAccountSectionId,
} from "@/domain/account-dashboard";
import { RECENTLY_VIEWED_LIMIT } from "@/lib/local-preferences";
import type { Product } from "@/types";

const PLANNED_ICONS: Record<PlannedAccountSectionId, typeof Wallet> = {
  clube: Wallet,
  indicacoes: Share2,
};

export interface AccountOverviewSectionProps {
  readonly email: string;
  readonly fullName: string;
  readonly favoriteIds: readonly string[];
  readonly recentIds: readonly string[];
  readonly productsById: ReadonlyMap<string, Product>;
  readonly productsLoading: boolean;
  readonly localPendingFavorites: number;
  readonly localPendingRecent: number;
  readonly priceTargetsCount: number;
  readonly reachedTargetsCount: number;
  readonly savedCouponsCount: number;
  readonly customListsCount: number;
  readonly onNavigate: (section: AccountSectionId) => void;
}

/**
 * Visão geral do painel do cliente: exibe apenas métricas reais da conta e das
 * ferramentas ativas no navegador, prévia dos achados, atalhos úteis e módulos
 * ainda em planejamento.
 */
export function AccountOverviewSection({
  email,
  fullName,
  favoriteIds,
  recentIds,
  productsById,
  productsLoading,
  localPendingFavorites,
  localPendingRecent,
  priceTargetsCount,
  reachedTargetsCount,
  savedCouponsCount,
  customListsCount,
  onNavigate,
}: AccountOverviewSectionProps) {
  const totalLocalPending = localPendingFavorites + localPendingRecent;
  const recentFillPercent = Math.min(
    100,
    Math.round((recentIds.length / RECENTLY_VIEWED_LIMIT) * 100),
  );

  return (
    <div className="space-y-6">
      {/* Destaque real quando alguma meta de preço já foi atingida no catálogo */}
      {reachedTargetsCount > 0 ? (
        <div
          role="status"
          className="sol-card flex flex-col gap-4 border border-[oklch(0.55_0.13_158/0.35)] bg-[oklch(0.55_0.13_158/0.09)] p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[oklch(0.55_0.13_158/0.16)] text-[oklch(0.36_0.12_158)]">
              <CheckCircle2 className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-extrabold text-foreground">
                {reachedTargetsCount}{" "}
                {reachedTargetsCount === 1
                  ? "meta de preço foi atingida no catálogo atual!"
                  : "metas de preço foram atingidas no catálogo atual!"}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Confira o valor e as condições na loja antes de decidir.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("alertas")}
            className="sol-pill shrink-0 text-xs sm:text-sm"
          >
            Ver metas atingidas
            <ArrowRight className="size-4" aria-hidden />
          </button>
        </div>
      ) : null}

      {/* Cartões de resumo com dados reais */}
      <section
        aria-label="Resumo da sua conta"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[1.15fr_1fr_1.15fr_1fr]"
      >
        <article className="sol-card flex flex-col justify-between border-t-2 border-t-primary bg-primary/[0.025] p-5">
          <div className="flex items-start justify-between gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-[var(--sol-strong)]">
              <Heart className="size-5" strokeWidth={2.2} aria-hidden />
            </span>
            <span className="rounded-full bg-secondary px-2.5 py-1 text-[0.7rem] font-bold text-foreground">
              Sincronizado
            </span>
          </div>
          <div className="mt-4">
            <p className="text-xs font-semibold text-muted-foreground">Achados guardados</p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums text-foreground">
              {favoriteIds.length}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("favoritos")}
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full text-xs font-bold text-[var(--sol-strong)] hover:underline"
          >
            Abrir favoritos
            <ArrowRight className="size-3.5" aria-hidden />
          </button>
        </article>

        <article className="sol-card flex flex-col justify-between border-t-2 border-t-ink p-5">
          <div className="flex items-start justify-between gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-[var(--sol-strong)]">
              <Clock className="size-5" strokeWidth={2.2} aria-hidden />
            </span>
            <span className="rounded-full bg-secondary px-2.5 py-1 text-[0.7rem] font-bold tabular-nums text-foreground">
              Máx. {RECENTLY_VIEWED_LIMIT}
            </span>
          </div>
          <div className="mt-4">
            <p className="text-xs font-semibold text-muted-foreground">Vistos recentemente</p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums text-foreground">
              {recentIds.length}
              <span className="text-base font-bold text-muted-foreground">
                /{RECENTLY_VIEWED_LIMIT}
              </span>
            </p>
            <div
              aria-hidden
              className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary"
            >
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${recentFillPercent}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("historico")}
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full text-xs font-bold text-[var(--sol-strong)] hover:underline"
          >
            Rever produtos
            <ArrowRight className="size-3.5" aria-hidden />
          </button>
        </article>

        <article className="sol-card flex flex-col justify-between border-t-2 border-t-saving p-5">
          <div className="flex items-start justify-between gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-[var(--sol-strong)]">
              <Bell className="size-5" strokeWidth={2.2} aria-hidden />
            </span>
            <span className="rounded-full bg-secondary px-2.5 py-1 text-[0.7rem] font-bold text-foreground">
              Navegador
            </span>
          </div>
          <div className="mt-4">
            <p className="text-xs font-semibold text-muted-foreground">Metas e organização</p>
            <p className="mt-1 text-xl font-extrabold tracking-tight text-foreground">
              {priceTargetsCount} {priceTargetsCount === 1 ? "meta" : "metas"} · {customListsCount}{" "}
              {customListsCount === 1 ? "lista" : "listas"}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {savedCouponsCount > 0
                ? `${savedCouponsCount} ${savedCouponsCount === 1 ? "cupom salvo" : "cupons salvos"} neste navegador.`
                : "Organize coleções, metas de preço e cupons."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("alertas")}
            className="mt-3 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full text-xs font-bold text-[var(--sol-strong)] hover:underline"
          >
            Gerenciar metas
            <ArrowRight className="size-3.5" aria-hidden />
          </button>
        </article>

        <article className="sol-card flex flex-col justify-between border-t-2 border-t-border p-5">
          <div className="flex items-start justify-between gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-[var(--sol-strong)]">
              {totalLocalPending > 0 ? (
                <Download className="size-5" strokeWidth={2.2} aria-hidden />
              ) : (
                <UserRound className="size-5" strokeWidth={2.2} aria-hidden />
              )}
            </span>
            <span className="rounded-full bg-secondary px-2.5 py-1 text-[0.7rem] font-bold text-foreground">
              {totalLocalPending > 0 ? "Importação" : "Perfil"}
            </span>
          </div>
          <div className="mt-4 min-w-0">
            <p className="text-xs font-semibold text-muted-foreground">
              {totalLocalPending > 0 ? "Neste dispositivo" : "Titular"}
            </p>
            <p className="mt-1 truncate text-lg font-extrabold tracking-tight text-foreground">
              {totalLocalPending > 0
                ? `${totalLocalPending} ${totalLocalPending === 1 ? "item local" : "itens locais"}`
                : fullName || "Complete seu nome"}
            </p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {totalLocalPending > 0 ? "Prontos para importar para sua conta." : email}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onNavigate(
                totalLocalPending > 0
                  ? localPendingFavorites > 0
                    ? "favoritos"
                    : "historico"
                  : "perfil",
              )
            }
            className="mt-3 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full text-xs font-bold text-[var(--sol-strong)] hover:underline"
          >
            {totalLocalPending > 0 ? "Revisar importação" : "Editar perfil"}
            <ArrowRight className="size-3.5" aria-hidden />
          </button>
        </article>
      </section>

      {/* Atalhos rápidos funcionais */}
      <section aria-labelledby="quick-actions-heading" className="sol-card p-5 sm:p-6">
        <h2 id="quick-actions-heading" className="text-lg font-extrabold text-foreground">
          Atalhos rápidos
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Ações prontas para usar agora na sua conta e no Tô Liso.
        </p>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <Link to="/ofertas" className="sol-pill text-xs sm:text-sm">
            Explorar ofertas
            <ArrowRight className="size-4 shrink-0" aria-hidden />
          </Link>
          <button
            type="button"
            onClick={() => onNavigate("alertas")}
            className="sol-pill-ghost text-xs sm:text-sm"
          >
            <Bell className="size-4 shrink-0 text-[var(--sol-strong)]" aria-hidden />
            Metas de preço
          </button>
          <button
            type="button"
            onClick={() => onNavigate("listas")}
            className="sol-pill-ghost text-xs sm:text-sm"
          >
            <FolderHeart className="size-4 shrink-0 text-[var(--sol-strong)]" aria-hidden />
            Minhas listas
          </button>
          <button
            type="button"
            onClick={() => onNavigate("cupons")}
            className="sol-pill-ghost text-xs sm:text-sm"
          >
            <Ticket className="size-4 shrink-0 text-[var(--sol-strong)]" aria-hidden />
            Cupons salvos
          </button>
          <Link to="/recuperar-senha" className="sol-pill-ghost text-xs sm:text-sm">
            <KeyRound className="size-4 shrink-0 text-[var(--sol-strong)]" aria-hidden />
            Trocar senha
          </Link>
          <button
            type="button"
            onClick={() => onNavigate("privacidade")}
            className="sol-pill-ghost text-xs sm:text-sm"
          >
            <ShieldCheck className="size-4 shrink-0 text-[var(--sol-strong)]" aria-hidden />
            Cookies e privacidade
          </button>
          <Link to="/ajuda" className="sol-pill-ghost text-xs sm:text-sm">
            <HelpCircle className="size-4 shrink-0 text-[var(--sol-strong)]" aria-hidden />
            Central de ajuda
          </Link>
        </div>
      </section>

      {/* Prévia lado a lado de Favoritos + Histórico */}
      <div className="grid gap-6 xl:grid-cols-2">
        <OverviewProductPreviewCard
          headingId="overview-favorites-heading"
          title="Seus achados guardados."
          subtitle="Itens salvos na sua conta para decidir na hora certa."
          ids={favoriteIds.slice(0, 3)}
          totalCount={favoriteIds.length}
          productsById={productsById}
          loading={productsLoading}
          emptyText="Encontrou algo que gostou? Guarde aqui para rever depois."
          ctaLabel="Ver todos os favoritos"
          onViewAll={() => onNavigate("favoritos")}
        />

        <OverviewProductPreviewCard
          headingId="overview-recent-heading"
          title="Vistos recentemente"
          subtitle="Aquele achado que você viu e quase deixou escapar."
          ids={recentIds.slice(0, 3)}
          totalCount={recentIds.length}
          productsById={productsById}
          loading={productsLoading}
          emptyText="Você ainda não viu nenhum achado por aqui."
          ctaLabel="Rever produtos"
          onViewAll={() => onNavigate("historico")}
        />
      </div>

      {/* Módulos ainda dependentes de backend dedicado */}
      <section aria-labelledby="roadmap-heading" className="sol-card p-5 sm:p-7">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
          <Sparkles className="size-3.5" strokeWidth={2.2} aria-hidden />
          Em breve no Clube
        </span>
        <h2 id="roadmap-heading" className="mt-3 text-xl font-extrabold text-foreground">
          Recursos que aguardam ativação no servidor
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Carteira de créditos e indicações premiadas dependem de regras e validação no servidor;
          nenhum saldo é contabilizado ou cobrado no momento.
        </p>

        <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
          {PLANNED_ACCOUNT_SECTIONS.map((section) => {
            const Icon = PLANNED_ICONS[section.id as PlannedAccountSectionId];
            return (
              <article
                key={section.id}
                className="flex flex-col justify-between rounded-[1.5rem] border border-dashed border-border bg-secondary/45 p-4 transition-colors hover:border-primary/45 hover:bg-secondary/75"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="grid size-10 place-items-center rounded-2xl bg-card text-[var(--sol-strong)] shadow-xs">
                      <Icon className="size-4" strokeWidth={2.2} aria-hidden />
                    </span>
                    <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                      Em breve
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-base font-extrabold text-foreground">
                    {section.label}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {section.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate(section.id)}
                  className="mt-4 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full text-xs font-bold text-[var(--sol-strong)] hover:underline"
                >
                  Abrir seção
                  <ArrowRight className="size-3.5" aria-hidden />
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function OverviewProductPreviewCard({
  headingId,
  title,
  subtitle,
  ids,
  totalCount,
  productsById,
  loading,
  emptyText,
  ctaLabel,
  onViewAll,
}: {
  readonly headingId: string;
  readonly title: string;
  readonly subtitle: string;
  readonly ids: readonly string[];
  readonly totalCount: number;
  readonly productsById: ReadonlyMap<string, Product>;
  readonly loading: boolean;
  readonly emptyText: string;
  readonly ctaLabel: string;
  readonly onViewAll: () => void;
}) {
  return (
    <section aria-labelledby={headingId} className="sol-card flex flex-col p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={headingId} className="text-lg font-extrabold text-foreground">
            {title}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="sol-pill-ghost shrink-0 px-3.5 text-xs"
        >
          {ctaLabel}
          {totalCount > 0 ? ` (${totalCount})` : ""}
        </button>
      </div>

      {loading && ids.length > 0 ? (
        <div role="status" aria-busy="true" className="mt-5 space-y-3">
          <span className="sr-only">Carregando produtos…</span>
          {ids.map((id) => (
            <div key={id} className="flex items-center gap-3 rounded-2xl bg-secondary/50 p-3">
              <div className="size-12 shrink-0 animate-pulse rounded-xl bg-secondary" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-3.5 w-3/4 animate-pulse rounded-full bg-secondary" />
                <div className="h-3 w-1/3 animate-pulse rounded-full bg-secondary" />
              </div>
            </div>
          ))}
        </div>
      ) : ids.length === 0 ? (
        <div className="mt-5 flex flex-1 flex-col items-start justify-center rounded-[1.5rem] bg-secondary/60 p-5">
          <p className="text-sm text-muted-foreground">{emptyText}</p>
          <Link
            to="/ofertas"
            className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-[var(--sol-strong)] underline underline-offset-4"
          >
            Explorar ofertas
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      ) : (
        <ul className="mt-5 space-y-2.5">
          {ids.map((id) => {
            const product = productsById.get(id);
            return (
              <li key={id}>
                {product ? (
                  <Link
                    to="/ofertas/$slug"
                    params={{ slug: product.slug }}
                    className="flex items-center gap-3.5 rounded-2xl border border-border/70 bg-secondary/35 p-2.5 transition-colors hover:border-primary/40 hover:bg-secondary/70"
                  >
                    <img
                      src={product.image}
                      alt=""
                      width={52}
                      height={52}
                      className="size-13 shrink-0 rounded-xl bg-card object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-foreground">{product.name}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                        <span>{product.store}</span>
                        <span aria-hidden>·</span>
                        <strong className="font-bold text-foreground">
                          {productPriceLabel(product)}
                        </strong>
                      </p>
                    </div>
                    <ArrowRight
                      className="size-4 shrink-0 text-muted-foreground"
                      strokeWidth={2}
                      aria-hidden
                    />
                  </Link>
                ) : (
                  <div className="rounded-2xl border border-border/70 bg-secondary/35 px-3.5 py-3 text-xs text-muted-foreground">
                    Produto indisponível no catálogo atual
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
