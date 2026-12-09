/**
 * CONFIGURAÇÕES DO PAINEL (`/admin/configuracoes`) — CENTRAL DE OPERAÇÕES (SOLARIS)
 * ---------------------------------------------------------------------------
 * Hub unificado integrado a todas as áreas de `/admin`:
 * Geral & aparência, Curadoria, Lojas, Categorias, Captura & bookmarklet,
 * Distribuição & canais, IA / LLM, Custos & telemetria e Sistema & segurança.
 */

import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2, Lock, Search, X } from "lucide-react";

import { useAdminOutlet } from "@/components/admin/admin-context";
import { AdminShell } from "@/components/admin/admin-shell";
import { AffiliateSettingsSection } from "@/components/admin/settings/affiliate-settings-section";
import { AiSettingsSection } from "@/components/admin/settings/ai-settings-section";
import { CaptureSettingsSection } from "@/components/admin/settings/capture-settings-section";
import { CategoriesSettingsSection } from "@/components/admin/settings/categories-settings-section";
import { CostsTelemetrySection } from "@/components/admin/settings/costs-telemetry-section";
import { DistributionSettingsSection } from "@/components/admin/settings/distribution-settings-section";
import { VitrineSettingsSection } from "@/components/admin/settings/vitrine-settings-section";
import { EditorialSettingsSection } from "@/components/admin/settings/editorial-settings-section";
import { GeneralSettingsSection } from "@/components/admin/settings/general-settings-section";
import {
  SETTINGS_SECTIONS,
  parseSettingsSection,
  type SettingsFeedback,
  type SettingsSectionId,
} from "@/components/admin/settings/settings-types";
import { StoresSettingsSection } from "@/components/admin/settings/stores-settings-section";
import { SystemSecuritySection } from "@/components/admin/settings/system-security-section";
import { SourceRegistrySettingsSection } from "@/components/admin/settings/source-registry-settings-section";
import { listMercadoAffiliateTargets } from "@/domain/admin/affiliate-updates";
import type {
  AdminCategoryRecord,
  AdminStoreRecord,
  AdminWorkspaceSettings,
} from "@/domain/admin/types";
import { cn } from "@/lib/utils";
import {
  saveOperatingCosts,
  saveStoreOrCategory,
  saveWorkspaceSettings,
} from "@/services/admin-service";

export const Route = createFileRoute("/admin/configuracoes")({
  validateSearch: (search: Record<string, unknown>) => ({
    secao: parseSettingsSection(search.secao),
  }),
  component: AdminConfiguracoesRoute,
});

const SECTION_GROUPS = ["Workspace", "Catálogo", "Automação", "Operação"] as const;

function AdminConfiguracoesRoute() {
  const { secao } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { snapshot, refresh, onSwitchLocalPersona, switchingPersona } = useAdminOutlet();
  const canManage = snapshot.operator.canManageSettings;

  const [sectionSearch, setSectionSearch] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<SettingsFeedback | null>(null);

  const activeSection: SettingsSectionId = secao;
  const activeMeta =
    SETTINGS_SECTIONS.find((section) => section.id === activeSection) ?? SETTINGS_SECTIONS[0];

  const filteredSections = useMemo(() => {
    const q = sectionSearch.trim().toLowerCase();
    if (!q) return SETTINGS_SECTIONS;
    return SETTINGS_SECTIONS.filter((s) =>
      [s.label, s.description, s.group, ...s.keywords].join(" ").toLowerCase().includes(q),
    );
  }, [sectionSearch]);

  const activeOffersByStore = useMemo(() => {
    const counts = new Map<string, number>();
    for (const offer of snapshot.publishedOffers) {
      if (offer.status === "published" && !offer.archivedAt) {
        counts.set(offer.payload.storeId, (counts.get(offer.payload.storeId) ?? 0) + 1);
      }
    }
    return counts;
  }, [snapshot.publishedOffers]);

  const activeCouponsByStore = useMemo(() => {
    const counts = new Map<string, number>();
    for (const coupon of snapshot.coupons) {
      if (coupon.status === "published") {
        counts.set(coupon.storeId, (counts.get(coupon.storeId) ?? 0) + 1);
      }
    }
    return counts;
  }, [snapshot.coupons]);

  const activeOffersByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const offer of snapshot.publishedOffers) {
      if (offer.status === "published" && !offer.archivedAt) {
        counts.set(offer.payload.categoryId, (counts.get(offer.payload.categoryId) ?? 0) + 1);
      }
    }
    return counts;
  }, [snapshot.publishedOffers]);

  const canonicalProductsByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const prod of snapshot.canonicalProducts) {
      if (prod.defaultCategoryId) {
        counts.set(prod.defaultCategoryId, (counts.get(prod.defaultCategoryId) ?? 0) + 1);
      }
    }
    return counts;
  }, [snapshot.canonicalProducts]);

  function selectSection(nextId: SettingsSectionId) {
    setFeedback(null);
    void navigate({
      search: { secao: nextId },
      replace: true,
    });
  }

  async function persistWorkspaceSettings(
    nextSettings: AdminWorkspaceSettings,
    successMessage: string,
  ) {
    setFeedback(null);
    setBusyKey("workspace-settings");
    try {
      const result = await saveWorkspaceSettings({
        data: {
          ...nextSettings,
          distribution: {
            ...nextSettings.distribution,
            defaultHashtags: [...nextSettings.distribution.defaultHashtags],
          },
        },
      });
      if (result.kind !== "ok") {
        setFeedback({ kind: "error", message: result.message });
        return false;
      }
      await refresh(false);
      setFeedback({ kind: "success", message: successMessage });
      return true;
    } catch (error) {
      setFeedback({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Não foi possível salvar as configurações.",
      });
      return false;
    } finally {
      setBusyKey(null);
    }
  }

  async function persistStore(store: AdminStoreRecord, actionLabel: string) {
    setFeedback(null);
    setBusyKey(`store:${store.id}`);
    try {
      const result = await saveStoreOrCategory({
        data: {
          kind: "store",
          store: {
            id: store.id,
            slug: store.slug,
            name: store.name,
            domains: [...store.domains],
            logoUrl: store.logoUrl || "/favicon.png",
            externalUrl: store.externalUrl,
            active: store.active,
            extractionAllowed: store.extractionAllowed,
            permissionReference: store.permissionReference ?? "",
            affiliateDomains: [...(store.affiliateDomains ?? [])],
            defaultAffiliateProgram: store.defaultAffiliateProgram,
            defaultShippingPreset: store.defaultShippingPreset,
            defaultReviewWindowDays: Math.min(7, Math.max(1, store.defaultReviewWindowDays)),
          },
        },
      });
      if (result.kind !== "ok") {
        setFeedback({ kind: "error", message: result.message });
        return false;
      }
      await refresh(true);
      setFeedback({ kind: "success", message: actionLabel });
      return true;
    } catch (error) {
      setFeedback({
        kind: "error",
        message: error instanceof Error ? error.message : "Não foi possível atualizar a loja.",
      });
      return false;
    } finally {
      setBusyKey(null);
    }
  }

  async function persistCategory(category: AdminCategoryRecord, actionLabel: string) {
    setFeedback(null);
    setBusyKey(`cat:${category.id}`);
    try {
      const result = await saveStoreOrCategory({
        data: {
          kind: "category",
          category: {
            id: category.id,
            slug: category.slug,
            label: category.label,
            description: category.description,
            iconName: category.iconName,
            active: category.active,
          },
        },
      });
      if (result.kind !== "ok") {
        setFeedback({ kind: "error", message: result.message });
        return false;
      }
      await refresh(true);
      setFeedback({ kind: "success", message: actionLabel });
      return true;
    } catch (error) {
      setFeedback({
        kind: "error",
        message: error instanceof Error ? error.message : "Não foi possível atualizar a categoria.",
      });
      return false;
    } finally {
      setBusyKey(null);
    }
  }

  function getSectionBadge(id: SettingsSectionId): string | undefined {
    if (id === "lojas") return String(snapshot.stores.length);
    if (id === "categorias") return String(snapshot.categories.length);
    if (id === "ia") return snapshot.aiStatus.enabled ? "ON" : "OFF";
    return undefined;
  }

  return (
    <AdminShell
      operator={snapshot.operator}
      metrics={snapshot.metrics}
      onSwitchLocalPersona={onSwitchLocalPersona}
      switchingPersona={switchingPersona}
      title="Configurações"
      subtitle="Central unificada de preferências, curadoria, lojas, categorias, captura, distribuição, IA, custos e segurança."
    >
      <div className="space-y-5">
        {!canManage ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-border bg-secondary/70 p-4 text-xs text-foreground"
          >
            <Lock className="mt-0.5 size-4 shrink-0 text-[var(--sol-strong)]" aria-hidden />
            <p className="leading-relaxed">
              <strong>Modo somente leitura (Editor):</strong> você pode consultar todas as
              configurações, alterar o tema local e copiar o bookmarklet. Alterações persistidas no
              workspace exigem o perfil <strong>Gestor (Owner)</strong>.
            </p>
          </div>
        ) : null}

        {feedback ? (
          <div
            role={feedback.kind === "error" ? "alert" : "status"}
            className={cn(
              "flex items-start justify-between gap-3 rounded-xl border p-4 text-sm",
              feedback.kind === "error"
                ? "border-destructive/30 bg-destructive/10 text-destructive"
                : "border-saving/30 bg-saving/10 text-saving",
            )}
          >
            <div className="flex items-start gap-2.5">
              {feedback.kind === "error" ? (
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
              ) : (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
              )}
              <p className="font-medium">{feedback.message}</p>
            </div>
            <button
              type="button"
              aria-label="Dispensar aviso"
              onClick={() => setFeedback(null)}
              className="rounded-lg p-1 opacity-75 hover:opacity-100"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ) : null}

        {/* Navegação móvel/tablet (pills horizontais sem estourar largura) */}
        <div className="lg:hidden">
          <div
            role="tablist"
            aria-label="Seções de configurações"
            className="flex gap-1.5 overflow-x-auto pb-1"
          >
            {SETTINGS_SECTIONS.map((section) => {
              const Icon = section.icon;
              const active = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectSection(section.id)}
                  className={cn(
                    "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5 shrink-0" aria-hidden />
                  <span>{section.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Grade principal: navegação lateral sticky no desktop + conteúdo */}
        <div className="grid gap-6 lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:items-start">
          <aside
            aria-label="Navegação das configurações"
            className="hidden rounded-xl border border-border bg-card p-3 lg:sticky lg:top-20 lg:block"
          >
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <input
                type="search"
                value={sectionSearch}
                onChange={(e) => setSectionSearch(e.target.value)}
                aria-label="Filtrar seções de configurações"
                placeholder="Filtrar seção…"
                className="h-8.5 w-full rounded-lg border border-input bg-background pl-8 pr-2.5 text-xs text-foreground placeholder:text-muted-foreground"
              />
            </div>

            <nav aria-label="Categorias de configuração" className="mt-3 space-y-4">
              {SECTION_GROUPS.map((groupName) => {
                const items = filteredSections.filter((s) => s.group === groupName);
                if (items.length === 0) return null;
                return (
                  <div key={groupName}>
                    <p className="px-2 text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground/80">
                      {groupName}
                    </p>
                    <ul className="mt-1 space-y-0.5">
                      {items.map((section) => {
                        const Icon = section.icon;
                        const active = activeSection === section.id;
                        const badge = getSectionBadge(section.id);
                        return (
                          <li key={section.id}>
                            <button
                              type="button"
                              aria-current={active ? "page" : undefined}
                              onClick={() => selectSection(section.id)}
                              className={cn(
                                "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors",
                                active
                                  ? "bg-secondary font-semibold text-foreground ring-1 ring-inset ring-border"
                                  : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground",
                              )}
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <Icon
                                  className={cn(
                                    "size-3.5 shrink-0",
                                    active ? "text-primary" : "text-muted-foreground",
                                  )}
                                  aria-hidden
                                />
                                <span className="truncate">{section.label}</span>
                              </span>
                              {badge ? (
                                <span
                                  className={cn(
                                    "shrink-0 rounded-md px-1.5 py-0.5 text-[0.625rem] font-semibold tabular-nums",
                                    badge === "ON"
                                      ? "bg-saving/12 text-saving"
                                      : "bg-card text-muted-foreground ring-1 ring-border/70",
                                  )}
                                >
                                  {badge}
                                </span>
                              ) : null}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}

              {filteredSections.length === 0 ? (
                <p className="px-2 py-3 text-xs text-muted-foreground">Nenhuma seção encontrada.</p>
              ) : null}
            </nav>
          </aside>

          <div className="min-w-0 space-y-5">
            {/* Cabeçalho contextual da seção ativa */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-3">
              <div className="min-w-0">
                <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground">
                  {activeMeta.group}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-foreground">{activeMeta.label}</p>
              </div>
              <p className="text-xs text-muted-foreground">{activeMeta.description}</p>
            </div>

            {activeSection === "geral" ? (
              <GeneralSettingsSection
                snapshot={snapshot}
                onSwitchLocalPersona={onSwitchLocalPersona}
                switchingPersona={switchingPersona}
              />
            ) : null}

            {activeSection === "editorial" ? (
              <EditorialSettingsSection
                settings={snapshot.workspaceSettings}
                stores={snapshot.stores}
                categories={snapshot.categories}
                canManage={canManage}
                busy={busyKey === "workspace-settings"}
                onSave={persistWorkspaceSettings}
              />
            ) : null}

            {activeSection === "lojas" ? (
              <StoresSettingsSection
                stores={snapshot.stores}
                activeOffersByStore={activeOffersByStore}
                activeCouponsByStore={activeCouponsByStore}
                defaultReviewWindowDays={
                  snapshot.workspaceSettings.editorial.defaultReviewWindowDays
                }
                canManage={canManage}
                busyKey={busyKey}
                onPersistStore={persistStore}
                onFeedback={setFeedback}
              />
            ) : null}

            {activeSection === "categorias" ? (
              <CategoriesSettingsSection
                categories={snapshot.categories}
                activeOffersByCategory={activeOffersByCategory}
                canonicalProductsByCategory={canonicalProductsByCategory}
                canManage={canManage}
                busyKey={busyKey}
                onPersistCategory={persistCategory}
                onFeedback={setFeedback}
              />
            ) : null}

            {activeSection === "captura" ? (
              <CaptureSettingsSection
                settings={snapshot.workspaceSettings}
                stores={snapshot.stores}
                aiEnabled={snapshot.aiStatus.enabled}
                aiProviderLabel={snapshot.aiStatus.providerLabel}
                canManage={canManage}
                busy={busyKey === "workspace-settings"}
                onSave={persistWorkspaceSettings}
              />
            ) : null}

            {activeSection === "fontes" ? (
              <SourceRegistrySettingsSection
                settings={snapshot.workspaceSettings}
                canManage={canManage}
                busy={busyKey === "workspace-settings"}
                onSave={persistWorkspaceSettings}
              />
            ) : null}

            {activeSection === "afiliados" ? (
              <AffiliateSettingsSection
                stores={snapshot.stores}
                canManage={canManage}
                onPersistStore={persistStore}
                mercadoTargets={canManage ? listMercadoAffiliateTargets(snapshot) : []}
                onRefresh={() => refresh(false)}
              />
            ) : null}

            {activeSection === "distribuicao" ? (
              <DistributionSettingsSection
                settings={snapshot.workspaceSettings}
                canManage={canManage}
                busy={busyKey === "workspace-settings"}
                onSave={persistWorkspaceSettings}
              />
            ) : null}

            {activeSection === "vitrine" ? (
              <VitrineSettingsSection
                settings={snapshot.workspaceSettings}
                canManage={canManage}
                busy={busyKey === "workspace-settings"}
                onSave={persistWorkspaceSettings}
              />
            ) : null}

            {activeSection === "ia" ? (
              <AiSettingsSection
                snapshot={snapshot}
                canManage={canManage}
                onRefresh={() => refresh(false)}
              />
            ) : null}

            {activeSection === "custos" ? (
              <CostsTelemetrySection
                operatingCosts={snapshot.operatingCosts}
                metrics={snapshot.metrics}
                canManage={canManage}
                onSaveOperatingCosts={async (value) => {
                  const result = await saveOperatingCosts({ data: value });
                  if (result.kind !== "ok") throw new Error(result.message);
                  await refresh(false);
                }}
              />
            ) : null}

            {activeSection === "sistema" ? <SystemSecuritySection snapshot={snapshot} /> : null}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
