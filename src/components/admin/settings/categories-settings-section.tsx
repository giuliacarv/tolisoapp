import { useMemo, useState } from "react";
import {
  Check,
  Edit3,
  Home,
  Laptop,
  Loader2,
  Plus,
  Search,
  Shirt,
  Smartphone,
  Sparkles,
  Tag,
  Watch,
  X,
} from "lucide-react";

import { buildSlugFromTitle } from "@/domain/admin/offer-validation";
import type { AdminCategoryRecord } from "@/domain/admin/types";
import { cn } from "@/lib/utils";
import type { SettingsFeedback } from "./settings-types";

interface CategoriesSettingsSectionProps {
  readonly categories: readonly AdminCategoryRecord[];
  readonly activeOffersByCategory: ReadonlyMap<string, number>;
  readonly canonicalProductsByCategory: ReadonlyMap<string, number>;
  readonly canManage: boolean;
  readonly busyKey: string | null;
  readonly onPersistCategory: (
    category: AdminCategoryRecord,
    actionLabel: string,
  ) => Promise<boolean>;
  readonly onFeedback: (feedback: SettingsFeedback | null) => void;
}

const CATEGORY_ICONS: Record<
  AdminCategoryRecord["iconName"],
  { readonly label: string; readonly icon: typeof Smartphone }
> = {
  smartphone: { label: "Smartphone", icon: Smartphone },
  home: { label: "Casa", icon: Home },
  sparkles: { label: "Destaques / Beleza", icon: Sparkles },
  shirt: { label: "Moda", icon: Shirt },
  laptop: { label: "Informática", icon: Laptop },
  watch: { label: "Acessórios", icon: Watch },
};

interface CategoryFormState {
  label: string;
  description: string;
  iconName: AdminCategoryRecord["iconName"];
  active: boolean;
}

const INITIAL_NEW_CATEGORY: CategoryFormState = {
  label: "",
  description: "",
  iconName: "sparkles",
  active: true,
};

export function CategoriesSettingsSection({
  categories,
  activeOffersByCategory,
  canonicalProductsByCategory,
  canManage,
  busyKey,
  onPersistCategory,
  onFeedback,
}: CategoriesSettingsSectionProps) {
  const [search, setSearch] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newCategory, setNewCategory] = useState<CategoryFormState>(INITIAL_NEW_CATEGORY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<CategoryFormState | null>(null);
  const [confirmDeactivateId, setConfirmDeactivateId] = useState<string | null>(null);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((cat) =>
      [cat.label, cat.slug, cat.description].join(" ").toLowerCase().includes(q),
    );
  }, [categories, search]);

  async function handleCreateCategory(event: React.FormEvent) {
    event.preventDefault();
    if (!canManage) return;
    onFeedback(null);

    const trimmedLabel = newCategory.label.trim();
    if (!trimmedLabel) {
      onFeedback({ kind: "error", message: "Informe o nome da categoria." });
      return;
    }
    const slug = buildSlugFromTitle(trimmedLabel);
    if (!slug) {
      onFeedback({
        kind: "error",
        message: "Não foi possível gerar o identificador da categoria.",
      });
      return;
    }

    const ok = await onPersistCategory(
      {
        id: slug,
        slug,
        label: trimmedLabel,
        description: newCategory.description.trim(),
        iconName: newCategory.iconName,
        active: newCategory.active,
      },
      `Categoria "${trimmedLabel}" adicionada com sucesso.`,
    );
    if (ok) {
      setNewCategory(INITIAL_NEW_CATEGORY);
      setShowCreateForm(false);
    }
  }

  async function handleSaveEdit(category: AdminCategoryRecord, event: React.FormEvent) {
    event.preventDefault();
    if (!canManage || !editForm) return;
    onFeedback(null);

    const trimmedLabel = editForm.label.trim();
    if (!trimmedLabel) {
      onFeedback({ kind: "error", message: "Informe o nome da categoria." });
      return;
    }

    const ok = await onPersistCategory(
      {
        ...category,
        label: trimmedLabel,
        description: editForm.description.trim(),
        iconName: editForm.iconName,
        active: editForm.active,
      },
      `Categoria "${trimmedLabel}" atualizada.`,
    );
    if (ok) {
      setEditingId(null);
      setEditForm(null);
    }
  }

  function handleToggleCategoryActive(category: AdminCategoryRecord) {
    if (!canManage) return;
    const linkedOffers = activeOffersByCategory.get(category.id) ?? 0;
    if (category.active && linkedOffers > 0 && confirmDeactivateId !== category.id) {
      setConfirmDeactivateId(category.id);
      return;
    }
    setConfirmDeactivateId(null);
    void onPersistCategory(
      { ...category, active: !category.active },
      !category.active
        ? `Categoria "${category.label}" reativada.`
        : `Categoria "${category.label}" desativada.`,
    );
  }

  return (
    <section
      aria-labelledby="heading-categories"
      className="rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2
            id="heading-categories"
            className="flex items-center gap-2 text-base font-semibold text-foreground"
          >
            <Tag className="size-4 text-[var(--sol-strong)]" aria-hidden />
            Categorias do catálogo ({categories.length})
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Taxonomia oficial exibida na vitrine pública, nos produtos base e no fluxo de
            classificação.
          </p>
        </div>

        {canManage ? (
          <button
            type="button"
            onClick={() => {
              setShowCreateForm((v) => !v);
              setEditingId(null);
            }}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-95"
          >
            <Plus className="size-3.5" strokeWidth={2.5} aria-hidden />
            {showCreateForm ? "Fechar formulário" : "Adicionar categoria"}
          </button>
        ) : null}
      </div>

      <div className="mt-4 max-w-md">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Filtrar categorias por nome ou descrição"
            placeholder="Buscar categoria…"
            className="min-h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground"
          />
        </div>
      </div>

      {canManage && showCreateForm ? (
        <CategoryForm
          idPrefix="new-cat"
          value={newCategory}
          onChange={setNewCategory}
          busy={busyKey !== null}
          submitLabel="Salvar categoria"
          onCancel={() => setShowCreateForm(false)}
          onSubmit={(e) => void handleCreateCategory(e)}
        />
      ) : null}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {filteredCategories.map((cat) => {
          const Icon = CATEGORY_ICONS[cat.iconName]?.icon ?? Sparkles;
          const activeOfferCount = activeOffersByCategory.get(cat.id) ?? 0;
          const productCount = canonicalProductsByCategory.get(cat.id) ?? 0;
          const isBusy = busyKey === `cat:${cat.id}`;
          const confirmingDeactivate = confirmDeactivateId === cat.id;
          const isEditing = editingId === cat.id && editForm !== null;

          return (
            <div key={cat.id} className="rounded-lg border border-border bg-background p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--sol-soft)] text-[var(--sol-strong)]">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
                        {cat.label}
                      </h3>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[0.65rem] font-semibold",
                          cat.active
                            ? "bg-saving/12 text-saving"
                            : "bg-secondary text-muted-foreground",
                        )}
                      >
                        {cat.active ? "Ativa" : "Inativa"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {cat.description || `/${cat.slug}`}
                    </p>
                    <p className="mt-1 text-[0.7rem] font-semibold tabular-nums text-muted-foreground">
                      {activeOfferCount}{" "}
                      {activeOfferCount === 1 ? "oferta ativa" : "ofertas ativas"} · {productCount}{" "}
                      {productCount === 1 ? "produto base" : "produtos base"}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {canManage ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      aria-label={`Editar categoria ${cat.label}`}
                      onClick={() => {
                        if (isEditing) {
                          setEditingId(null);
                          setEditForm(null);
                        } else {
                          setEditingId(cat.id);
                          setEditForm({
                            label: cat.label,
                            description: cat.description,
                            iconName: cat.iconName,
                            active: cat.active,
                          });
                          setShowCreateForm(false);
                        }
                      }}
                      className="grid size-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground hover:bg-secondary/70 hover:text-foreground disabled:opacity-60"
                    >
                      <Edit3 className="size-3.5" aria-hidden />
                    </button>
                  ) : null}

                  <button
                    type="button"
                    disabled={!canManage || isBusy}
                    onClick={() => handleToggleCategoryActive(cat)}
                    aria-pressed={cat.active}
                    className={cn(
                      "inline-flex min-h-8 shrink-0 items-center rounded-lg border px-2.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                      cat.active
                        ? "border-border bg-card text-foreground hover:border-destructive/50"
                        : "border-primary bg-primary text-primary-foreground",
                    )}
                  >
                    {cat.active ? "Desativar" : "Reativar"}
                  </button>
                </div>
              </div>

              {isEditing && editForm ? (
                <CategoryForm
                  idPrefix={`edit-cat-${cat.id}`}
                  value={editForm}
                  onChange={setEditForm}
                  busy={isBusy}
                  submitLabel="Salvar"
                  onCancel={() => {
                    setEditingId(null);
                    setEditForm(null);
                  }}
                  onSubmit={(e) => void handleSaveEdit(cat, e)}
                />
              ) : null}

              {confirmingDeactivate ? (
                <div
                  role="alert"
                  className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber/50 bg-amber/10 p-2.5 text-xs"
                >
                  <span className="font-semibold text-foreground">
                    {activeOfferCount} oferta(s) ativa(s) serão ocultadas da vitrine.
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmDeactivateId(null)}
                      className="rounded-md border border-border bg-card px-2 py-1 font-semibold"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleCategoryActive(cat)}
                      className="rounded-md bg-destructive px-2 py-1 font-semibold text-destructive-foreground"
                    >
                      Confirmar
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function CategoryForm({
  idPrefix,
  value,
  onChange,
  busy,
  submitLabel,
  onCancel,
  onSubmit,
}: {
  readonly idPrefix: string;
  readonly value: CategoryFormState;
  readonly onChange: (next: CategoryFormState) => void;
  readonly busy: boolean;
  readonly submitLabel: string;
  readonly onCancel: () => void;
  readonly onSubmit: (event: React.FormEvent) => void;
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="mt-4 space-y-3 rounded-lg border border-primary/30 bg-card p-4"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label
            htmlFor={`${idPrefix}-label`}
            className="block text-xs font-semibold text-foreground"
          >
            Nome da categoria *
          </label>
          <input
            id={`${idPrefix}-label`}
            type="text"
            value={value.label}
            onChange={(e) => onChange({ ...value, label: e.target.value })}
            placeholder="Ex.: Áudio e Fones"
            className="mt-1 min-h-9 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-icon`}
            className="block text-xs font-semibold text-foreground"
          >
            Ícone
          </label>
          <select
            id={`${idPrefix}-icon`}
            value={value.iconName}
            onChange={(e) =>
              onChange({
                ...value,
                iconName: e.target.value as AdminCategoryRecord["iconName"],
              })
            }
            className="mt-1 min-h-9 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground"
          >
            {(Object.keys(CATEGORY_ICONS) as AdminCategoryRecord["iconName"][]).map((key) => (
              <option key={key} value={key}>
                {CATEGORY_ICONS[key].label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-desc`}
            className="block text-xs font-semibold text-foreground"
          >
            Descrição curta
          </label>
          <input
            id={`${idPrefix}-desc`}
            type="text"
            value={value.description}
            onChange={(e) => onChange({ ...value, description: e.target.value })}
            placeholder="Ex.: Fones Bluetooth, caixas de som e acessórios."
            className="mt-1 min-h-9 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-foreground">
          <input
            type="checkbox"
            checked={value.active}
            onChange={(e) => onChange({ ...value, active: e.target.checked })}
            className="size-4 accent-primary"
          />
          Categoria ativa
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-semibold text-foreground"
          >
            <X className="size-3.5" aria-hidden />
            Cancelar
          </button>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:opacity-95 disabled:opacity-60"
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
