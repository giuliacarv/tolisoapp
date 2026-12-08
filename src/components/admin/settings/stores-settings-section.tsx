import { useMemo, useState } from "react";
import { AlertTriangle, Check, Edit3, Globe, Loader2, Plus, Search, Store, X } from "lucide-react";

import { buildSlugFromTitle } from "@/domain/admin/offer-validation";
import type { AdminStoreRecord } from "@/domain/admin/types";
import { isSafeHttpsUrl } from "@/domain/catalog-links";
import { cn } from "@/lib/utils";
import type { SettingsFeedback } from "./settings-types";

interface StoresSettingsSectionProps {
  readonly stores: readonly AdminStoreRecord[];
  readonly activeOffersByStore: ReadonlyMap<string, number>;
  readonly activeCouponsByStore: ReadonlyMap<string, number>;
  readonly defaultReviewWindowDays: number;
  readonly canManage: boolean;
  readonly busyKey: string | null;
  readonly onPersistStore: (store: AdminStoreRecord, actionLabel: string) => Promise<boolean>;
  readonly onFeedback: (feedback: SettingsFeedback | null) => void;
}

interface StoreFormState {
  name: string;
  domainsText: string;
  externalUrl: string;
  defaultAffiliateProgram: string;
  defaultShippingPreset: string;
  defaultReviewWindowDays: number;
  permissionReference: string;
  affiliateDomainsText: string;
  extractionAllowed: boolean;
  active: boolean;
}

type StoreFilter = "all" | "active" | "inactive" | "extraction";

function parseDomains(raw: string): string[] {
  return raw
    .split(/[\s,;]+/)
    .map((d) =>
      d
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, "")
        .replace(/\/.*$/, ""),
    )
    .filter(Boolean);
}

function makeEmptyStoreForm(defaultReviewWindowDays: number): StoreFormState {
  return {
    name: "",
    domainsText: "",
    externalUrl: "",
    defaultAffiliateProgram: "",
    defaultShippingPreset: "",
    defaultReviewWindowDays: Math.min(7, Math.max(1, defaultReviewWindowDays)),
    permissionReference: "",
    affiliateDomainsText: "",
    extractionAllowed: false,
    active: true,
  };
}

function formFromStore(store: AdminStoreRecord): StoreFormState {
  return {
    name: store.name,
    domainsText: store.domains.join(", "),
    externalUrl: store.externalUrl,
    defaultAffiliateProgram: store.defaultAffiliateProgram,
    defaultShippingPreset: store.defaultShippingPreset,
    defaultReviewWindowDays: Math.min(7, Math.max(1, store.defaultReviewWindowDays)),
    permissionReference: store.permissionReference ?? "",
    affiliateDomainsText: (store.affiliateDomains ?? []).join(", "),
    extractionAllowed: store.extractionAllowed,
    active: store.active,
  };
}

export function StoresSettingsSection({
  stores,
  activeOffersByStore,
  activeCouponsByStore,
  defaultReviewWindowDays,
  canManage,
  busyKey,
  onPersistStore,
  onFeedback,
}: StoresSettingsSectionProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StoreFilter>("all");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newStore, setNewStore] = useState<StoreFormState>(() =>
    makeEmptyStoreForm(defaultReviewWindowDays),
  );
  const [editingStoreId, setEditingStoreId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<StoreFormState | null>(null);
  const [confirmDeactivateId, setConfirmDeactivateId] = useState<string | null>(null);

  const filteredStores = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stores.filter((store) => {
      if (filter === "active" && !store.active) return false;
      if (filter === "inactive" && store.active) return false;
      if (filter === "extraction" && !store.extractionAllowed) return false;
      if (!q) return true;
      return [store.name, store.slug, ...store.domains, store.defaultAffiliateProgram]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [stores, search, filter]);

  function validateForm(
    form: StoreFormState,
  ):
    | { ok: true; domains: string[]; externalUrl: string; affiliateDomains: string[] }
    | { ok: false; message: string } {
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      return { ok: false, message: "Informe o nome da loja." };
    }
    const domains = parseDomains(form.domainsText);
    if (domains.length === 0) {
      return { ok: false, message: "Informe pelo menos um domínio oficial (ex.: loja.com.br)." };
    }
    const externalUrl = form.externalUrl.trim() || `https://${domains[0]}`;
    if (!isSafeHttpsUrl(externalUrl)) {
      return {
        ok: false,
        message: "A URL principal da loja precisa ser um endereço HTTPS válido.",
      };
    }
    if (form.extractionAllowed && !form.permissionReference.trim()) {
      return {
        ok: false,
        message:
          "Registre a referência de autorização da fonte antes de habilitar extração automática.",
      };
    }
    return {
      ok: true,
      domains,
      externalUrl,
      affiliateDomains: parseDomains(form.affiliateDomainsText),
    };
  }

  async function handleCreateStore(event: React.FormEvent) {
    event.preventDefault();
    if (!canManage) return;
    onFeedback(null);

    const validated = validateForm(newStore);
    if (!validated.ok) {
      onFeedback({ kind: "error", message: validated.message });
      return;
    }

    const trimmedName = newStore.name.trim();
    const slug = buildSlugFromTitle(trimmedName);
    if (!slug) {
      onFeedback({ kind: "error", message: "Não foi possível gerar o identificador da loja." });
      return;
    }

    const ok = await onPersistStore(
      {
        id: slug,
        slug,
        name: trimmedName,
        domains: validated.domains,
        logoUrl: "/favicon.png",
        externalUrl: validated.externalUrl,
        active: newStore.active,
        extractionAllowed: newStore.extractionAllowed,
        permissionReference: newStore.permissionReference.trim(),
        affiliateDomains: validated.affiliateDomains,
        defaultAffiliateProgram: newStore.defaultAffiliateProgram.trim(),
        defaultShippingPreset: newStore.defaultShippingPreset.trim(),
        defaultReviewWindowDays: newStore.defaultReviewWindowDays,
      },
      `Loja "${trimmedName}" adicionada com sucesso.`,
    );
    if (ok) {
      setNewStore(makeEmptyStoreForm(defaultReviewWindowDays));
      setShowCreateForm(false);
    }
  }

  async function handleSaveEdit(store: AdminStoreRecord, event: React.FormEvent) {
    event.preventDefault();
    if (!canManage || !editForm) return;
    onFeedback(null);

    const validated = validateForm(editForm);
    if (!validated.ok) {
      onFeedback({ kind: "error", message: validated.message });
      return;
    }

    const trimmedName = editForm.name.trim();
    const ok = await onPersistStore(
      {
        ...store,
        name: trimmedName,
        domains: validated.domains,
        externalUrl: validated.externalUrl,
        active: editForm.active,
        extractionAllowed: editForm.extractionAllowed,
        permissionReference: editForm.permissionReference.trim(),
        affiliateDomains: validated.affiliateDomains,
        defaultAffiliateProgram: editForm.defaultAffiliateProgram.trim(),
        defaultShippingPreset: editForm.defaultShippingPreset.trim(),
        defaultReviewWindowDays: editForm.defaultReviewWindowDays,
      },
      `Configurações da loja "${trimmedName}" atualizadas.`,
    );
    if (ok) {
      setEditingStoreId(null);
      setEditForm(null);
    }
  }

  function handleToggleStoreActive(store: AdminStoreRecord) {
    if (!canManage) return;
    const linkedOffers = activeOffersByStore.get(store.id) ?? 0;
    const linkedCoupons = activeCouponsByStore.get(store.id) ?? 0;
    if (store.active && linkedOffers + linkedCoupons > 0 && confirmDeactivateId !== store.id) {
      setConfirmDeactivateId(store.id);
      return;
    }
    setConfirmDeactivateId(null);
    void onPersistStore(
      { ...store, active: !store.active },
      !store.active
        ? `Loja "${store.name}" reativada no catálogo.`
        : `Loja "${store.name}" desativada. Ofertas e cupons vinculados foram ocultados da vitrine pública.`,
    );
  }

  return (
    <section
      aria-labelledby="heading-stores"
      className="rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2
            id="heading-stores"
            className="flex items-center gap-2 text-base font-semibold text-foreground"
          >
            <Store className="size-4 text-[var(--sol-strong)]" aria-hidden />
            Lojas e fontes parceiras ({stores.length})
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Domínios reconhecidos na captura, autorização editorial, afiliação padrão, frete e
            janela de revisão (1–7 dias). Cadastrar uma loja não comprova parceria comercial.
          </p>
        </div>

        {canManage ? (
          <button
            type="button"
            onClick={() => {
              setShowCreateForm((v) => !v);
              setEditingStoreId(null);
            }}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-95"
          >
            <Plus className="size-3.5" strokeWidth={2.5} aria-hidden />
            {showCreateForm ? "Fechar formulário" : "Adicionar loja"}
          </button>
        ) : null}
      </div>

      {/* Filtros e busca */}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Filtrar lojas por nome, domínio ou programa de afiliados"
            placeholder="Buscar por loja, domínio ou afiliado…"
            className="min-h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground"
          />
        </div>

        <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar status das lojas">
          {(
            [
              { id: "all", label: `Todas (${stores.length})` },
              { id: "active", label: `Ativas (${stores.filter((s) => s.active).length})` },
              { id: "inactive", label: `Inativas (${stores.filter((s) => !s.active).length})` },
              {
                id: "extraction",
                label: `Extração ativa (${stores.filter((s) => s.extractionAllowed).length})`,
              },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              aria-pressed={filter === chip.id}
              onClick={() => setFilter(chip.id)}
              className={cn(
                "rounded-lg px-2.5 py-1.5 text-[0.7rem] font-semibold transition-colors",
                filter === chip.id
                  ? "bg-foreground text-background"
                  : "bg-secondary text-muted-foreground hover:text-foreground",
              )}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Formulário de criação */}
      {canManage && showCreateForm ? (
        <StoreEditorForm
          idPrefix="new-store"
          value={newStore}
          onChange={setNewStore}
          busy={busyKey !== null}
          submitLabel="Salvar loja"
          onCancel={() => setShowCreateForm(false)}
          onSubmit={(e) => void handleCreateStore(e)}
        />
      ) : null}

      {/* Lista de lojas */}
      <div className="mt-4 space-y-3">
        {filteredStores.length === 0 ? (
          <div className="rounded-lg border border-border bg-background p-6 text-center text-xs text-muted-foreground">
            Nenhuma loja corresponde aos filtros aplicados.
          </div>
        ) : (
          filteredStores.map((store) => {
            const activeOfferCount = activeOffersByStore.get(store.id) ?? 0;
            const activeCouponCount = activeCouponsByStore.get(store.id) ?? 0;
            const isBusy = busyKey === `store:${store.id}`;
            const confirmingDeactivate = confirmDeactivateId === store.id;
            const isEditing = editingStoreId === store.id && editForm !== null;

            return (
              <div key={store.id} className="rounded-lg border border-border bg-background p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
                        {store.name}
                      </h3>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold",
                          store.active
                            ? "bg-saving/12 text-saving"
                            : "bg-secondary text-muted-foreground",
                        )}
                      >
                        {store.active ? "Ativa" : "Inativa"}
                      </span>
                      <span className="inline-flex items-center rounded-full bg-secondary px-2 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-muted-foreground">
                        {activeOfferCount}{" "}
                        {activeOfferCount === 1 ? "oferta ativa" : "ofertas ativas"}
                      </span>
                      {activeCouponCount > 0 ? (
                        <span className="inline-flex items-center rounded-full bg-secondary px-2 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-muted-foreground">
                          {activeCouponCount}{" "}
                          {activeCouponCount === 1 ? "cupom ativo" : "cupons ativos"}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <Globe className="size-3.5 shrink-0" aria-hidden />
                      {store.domains.map((domain) => (
                        <code
                          key={domain}
                          className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-[0.7rem] text-foreground"
                        >
                          {domain}
                        </code>
                      ))}
                      {(store.affiliateDomains ?? []).map((affDomain) => (
                        <code
                          key={`aff-${affDomain}`}
                          title="Domínio de rastreamento afiliado autorizado"
                          className="rounded-md bg-[var(--sol-soft)] px-1.5 py-0.5 font-mono text-[0.7rem] text-[var(--sol-strong)]"
                        >
                          afiliado: {affDomain}
                        </code>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>
                        Afiliado:{" "}
                        <strong className="text-foreground">
                          {store.defaultAffiliateProgram || "Não definido"}
                        </strong>
                      </span>
                      <span>
                        Frete:{" "}
                        <strong className="text-foreground">
                          {store.defaultShippingPreset || "Padrão"}
                        </strong>
                      </span>
                      <span className="tabular-nums">
                        Janela de revisão:{" "}
                        <strong className="text-foreground">
                          {store.defaultReviewWindowDays}d
                        </strong>
                      </span>
                      <span>
                        Autorização:{" "}
                        <strong className="text-foreground">
                          {store.permissionReference?.trim() ? "Registrada" : "Pendente"}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canManage ? (
                      <label className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-[0.7rem] font-semibold text-muted-foreground">
                        <span>Revisão:</span>
                        <select
                          aria-label={`Janela de revisão em dias para ${store.name}`}
                          value={store.defaultReviewWindowDays}
                          disabled={isBusy}
                          onChange={(e) => {
                            const nextDays = Number.parseInt(e.target.value, 10);
                            void onPersistStore(
                              { ...store, defaultReviewWindowDays: nextDays },
                              `Janela de revisão de "${store.name}" atualizada para ${nextDays} dia(s).`,
                            );
                          }}
                          className="bg-transparent font-semibold tabular-nums text-foreground focus-visible:outline-none"
                        >
                          {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                            <option key={d} value={d}>
                              {d}d
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : null}

                    {canManage ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          if (isEditing) {
                            setEditingStoreId(null);
                            setEditForm(null);
                          } else {
                            setEditingStoreId(store.id);
                            setEditForm(formFromStore(store));
                            setShowCreateForm(false);
                          }
                        }}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary/70 disabled:opacity-60"
                      >
                        <Edit3 className="size-3.5" aria-hidden />
                        {isEditing ? "Fechar" : "Editar"}
                      </button>
                    ) : null}

                    <button
                      type="button"
                      disabled={!canManage || isBusy}
                      onClick={() =>
                        void onPersistStore(
                          { ...store, extractionAllowed: !store.extractionAllowed },
                          `Extração automática para "${store.name}" ${!store.extractionAllowed ? "habilitada" : "desabilitada"}.`,
                        )
                      }
                      aria-pressed={store.extractionAllowed}
                      className={cn(
                        "inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                        store.extractionAllowed
                          ? "border-saving/40 bg-saving/10 text-saving"
                          : "border-border bg-secondary text-muted-foreground",
                      )}
                    >
                      {store.extractionAllowed ? "Extração ativa" : "Extração bloqueada"}
                    </button>

                    <button
                      type="button"
                      disabled={!canManage || isBusy}
                      onClick={() => handleToggleStoreActive(store)}
                      aria-pressed={store.active}
                      className={cn(
                        "inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                        store.active
                          ? "border-border bg-card text-foreground hover:border-destructive/50"
                          : "border-primary bg-primary text-primary-foreground",
                      )}
                    >
                      {isBusy ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : null}
                      {store.active ? "Desativar" : "Reativar"}
                    </button>
                  </div>
                </div>

                {isEditing && editForm ? (
                  <StoreEditorForm
                    idPrefix={`edit-store-${store.id}`}
                    value={editForm}
                    onChange={setEditForm}
                    busy={isBusy}
                    submitLabel="Salvar alterações"
                    onCancel={() => {
                      setEditingStoreId(null);
                      setEditForm(null);
                    }}
                    onSubmit={(e) => void handleSaveEdit(store, e)}
                  />
                ) : null}

                {confirmingDeactivate ? (
                  <div
                    role="alert"
                    className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber/50 bg-amber/10 p-3 text-xs"
                  >
                    <p className="flex items-center gap-2 font-semibold text-foreground">
                      <AlertTriangle
                        className="size-4 shrink-0 text-[var(--sol-strong)]"
                        aria-hidden
                      />
                      <span>
                        Esta loja possui{" "}
                        <strong className="tabular-nums">{activeOfferCount}</strong> oferta(s) e{" "}
                        <strong className="tabular-nums">{activeCouponCount}</strong> cupom(ns)
                        publicados. Desativar ocultará imediatamente esses registros da vitrine
                        pública.
                      </span>
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeactivateId(null)}
                        className="rounded-lg border border-border bg-card px-2.5 py-1 font-semibold text-foreground"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleStoreActive(store)}
                        className="rounded-lg bg-destructive px-2.5 py-1 font-semibold text-destructive-foreground"
                      >
                        Confirmar desativação
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

function StoreEditorForm({
  idPrefix,
  value,
  onChange,
  busy,
  submitLabel,
  onCancel,
  onSubmit,
}: {
  readonly idPrefix: string;
  readonly value: StoreFormState;
  readonly onChange: (next: StoreFormState) => void;
  readonly busy: boolean;
  readonly submitLabel: string;
  readonly onCancel: () => void;
  readonly onSubmit: (event: React.FormEvent) => void;
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="mt-4 space-y-4 rounded-lg border border-primary/30 bg-card p-4"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label
            htmlFor={`${idPrefix}-name`}
            className="block text-xs font-semibold text-foreground"
          >
            Nome da loja *
          </label>
          <input
            id={`${idPrefix}-name`}
            type="text"
            value={value.name}
            onChange={(e) => onChange({ ...value, name: e.target.value })}
            placeholder="Ex.: Casas Bahia"
            className="mt-1 min-h-9 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-domains`}
            className="block text-xs font-semibold text-foreground"
          >
            Domínios oficiais (separados por vírgula) *
          </label>
          <input
            id={`${idPrefix}-domains`}
            type="text"
            value={value.domainsText}
            onChange={(e) => onChange({ ...value, domainsText: e.target.value })}
            placeholder="casasbahia.com.br, m.casasbahia.com.br"
            className="mt-1 min-h-9 w-full rounded-lg border border-input bg-background px-3 font-mono text-xs text-foreground"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-url`}
            className="block text-xs font-semibold text-foreground"
          >
            URL principal (HTTPS)
          </label>
          <input
            id={`${idPrefix}-url`}
            type="url"
            value={value.externalUrl}
            onChange={(e) => onChange({ ...value, externalUrl: e.target.value })}
            placeholder="https://www.casasbahia.com.br"
            className="mt-1 min-h-9 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-affiliate`}
            className="block text-xs font-semibold text-foreground"
          >
            Programa de afiliados padrão
          </label>
          <input
            id={`${idPrefix}-affiliate`}
            type="text"
            value={value.defaultAffiliateProgram}
            onChange={(e) => onChange({ ...value, defaultAffiliateProgram: e.target.value })}
            placeholder="Ex.: Awin / Lomadee / Direto"
            className="mt-1 min-h-9 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-shipping`}
            className="block text-xs font-semibold text-foreground"
          >
            Predefinição de frete
          </label>
          <input
            id={`${idPrefix}-shipping`}
            type="text"
            value={value.defaultShippingPreset}
            onChange={(e) => onChange({ ...value, defaultShippingPreset: e.target.value })}
            placeholder="Ex.: Frete conforme CEP ou retirada em loja"
            className="mt-1 min-h-9 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-window`}
            className="block text-xs font-semibold text-foreground"
          >
            Janela de revisão (1–7 dias)
          </label>
          <input
            id={`${idPrefix}-window`}
            type="number"
            min={1}
            max={7}
            value={value.defaultReviewWindowDays}
            onChange={(e) =>
              onChange({
                ...value,
                defaultReviewWindowDays: Math.min(
                  7,
                  Math.max(1, Number.parseInt(e.target.value, 10) || 1),
                ),
              })
            }
            className="mt-1 min-h-9 w-full rounded-lg border border-input bg-background px-3 text-xs tabular-nums text-foreground"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor={`${idPrefix}-permission`}
            className="block text-xs font-semibold text-foreground"
          >
            Referência de permissão de uso e extração
          </label>
          <input
            id={`${idPrefix}-permission`}
            type="text"
            value={value.permissionReference}
            onChange={(e) => onChange({ ...value, permissionReference: e.target.value })}
            placeholder="URL ou documento que autoriza consulta/uso comercial desta fonte"
            className="mt-1 min-h-9 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-affiliate-domains`}
            className="block text-xs font-semibold text-foreground"
          >
            Domínios de rastreio aprovados
          </label>
          <input
            id={`${idPrefix}-affiliate-domains`}
            type="text"
            value={value.affiliateDomainsText}
            onChange={(e) => onChange({ ...value, affiliateDomainsText: e.target.value })}
            placeholder="awin1.com, amzn.to"
            className="mt-1 min-h-9 w-full rounded-lg border border-input bg-background px-3 font-mono text-xs text-foreground"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-foreground">
            <input
              type="checkbox"
              checked={value.active}
              onChange={(e) => onChange({ ...value, active: e.target.checked })}
              className="size-4 accent-primary"
            />
            Loja ativa na vitrine
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-foreground">
            <input
              type="checkbox"
              checked={value.extractionAllowed}
              onChange={(e) => onChange({ ...value, extractionAllowed: e.target.checked })}
              className="size-4 accent-primary"
            />
            Permitir extração determinística
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary/70"
          >
            <X className="size-3.5" aria-hidden />
            Cancelar
          </button>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-95 disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <Check className="size-3.5" aria-hidden />
            )}
            {submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
