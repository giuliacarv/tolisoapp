import { useEffect, useMemo, useState } from "react";
import { FileSliders, Loader2, RotateCcw, Save } from "lucide-react";

import { createDefaultWorkspaceSettings } from "@/domain/admin/settings";
import type {
  AdminCategoryRecord,
  AdminEditorialSettings,
  AdminStoreRecord,
  AdminWorkspaceSettings,
  ProductType,
} from "@/domain/admin/types";

interface EditorialSettingsSectionProps {
  readonly settings: AdminWorkspaceSettings;
  readonly stores: readonly AdminStoreRecord[];
  readonly categories: readonly AdminCategoryRecord[];
  readonly canManage: boolean;
  readonly busy: boolean;
  readonly onSave: (next: AdminWorkspaceSettings, message: string) => Promise<boolean>;
}

const PRODUCT_TYPE_OPTIONS: readonly { readonly value: ProductType; readonly label: string }[] = [
  { value: "physical", label: "Físico (entrega / frete)" },
  { value: "digital", label: "Digital / Curso / Software" },
  { value: "subscription", label: "Assinatura / Serviço" },
  { value: "free", label: "Gratuito (R$ 0,00)" },
];

export function EditorialSettingsSection({
  settings,
  stores,
  categories,
  canManage,
  busy,
  onSave,
}: EditorialSettingsSectionProps) {
  const [draft, setDraft] = useState<AdminEditorialSettings>(settings.editorial);

  useEffect(() => {
    setDraft(settings.editorial);
  }, [settings.editorial]);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(settings.editorial),
    [draft, settings.editorial],
  );

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canManage || busy) return;
    await onSave(
      { ...settings, editorial: draft },
      "Padrões de curadoria e publicação atualizados com sucesso.",
    );
  }

  function handleRestoreDefaults() {
    setDraft(createDefaultWorkspaceSettings().editorial);
  }

  return (
    <section
      aria-labelledby="heading-editorial-settings"
      className="rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2
            id="heading-editorial-settings"
            className="flex items-center gap-2 text-base font-semibold text-foreground"
          >
            <FileSliders className="size-4 text-[var(--sol-strong)]" aria-hidden />
            Padrões de curadoria e publicação
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Aplicados automaticamente ao criar novos rascunhos manuais, calcular janelas de revisão
            e sugerir validades no editor de ofertas.
          </p>
        </div>

        {canManage ? (
          <button
            type="button"
            disabled={busy}
            onClick={handleRestoreDefaults}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-muted-foreground hover:text-foreground disabled:opacity-60"
          >
            <RotateCcw className="size-3.5" aria-hidden />
            Restaurar padrão
          </button>
        ) : null}
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="settings-default-product-type"
              className="block text-xs font-semibold text-foreground"
            >
              Tipo de produto padrão em novos rascunhos
            </label>
            <select
              id="settings-default-product-type"
              disabled={!canManage || busy}
              value={draft.defaultProductType}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  defaultProductType: e.target.value as ProductType,
                }))
              }
              className="mt-1.5 min-h-10 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground disabled:opacity-60"
            >
              {PRODUCT_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[0.7rem] text-muted-foreground">
              Adapta os campos iniciais do editor inteligente ao abrir um cadastro manual.
            </p>
          </div>

          <div>
            <label
              htmlFor="settings-default-review-window"
              className="block text-xs font-semibold text-foreground"
            >
              Janela padrão de revisão comercial (1–7 dias)
            </label>
            <select
              id="settings-default-review-window"
              disabled={!canManage || busy}
              value={draft.defaultReviewWindowDays}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  defaultReviewWindowDays: Math.min(
                    7,
                    Math.max(1, Number.parseInt(e.target.value, 10) || 7),
                  ),
                }))
              }
              className="mt-1.5 min-h-10 w-full rounded-lg border border-input bg-background px-3 text-xs tabular-nums text-foreground disabled:opacity-60"
            >
              {[1, 2, 3, 4, 5, 6, 7].map((days) => (
                <option key={days} value={days}>
                  {days} {days === 1 ? "dia" : "dias"}
                  {days === 7 ? " (teto estrutural)" : ""}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[0.7rem] text-muted-foreground">
              Fallback global quando a loja não definir uma janela específica. Nunca ultrapassa o
              teto de 7 dias do banco.
            </p>
          </div>

          <div>
            <label
              htmlFor="settings-default-expiry-days"
              className="block text-xs font-semibold text-foreground"
            >
              Atalho de validade padrão no editor (1–30 dias)
            </label>
            <input
              id="settings-default-expiry-days"
              type="number"
              min={1}
              max={30}
              disabled={!canManage || busy}
              value={draft.defaultOfferExpiryDays}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  defaultOfferExpiryDays: Math.min(
                    30,
                    Math.max(1, Number.parseInt(e.target.value, 10) || 1),
                  ),
                }))
              }
              className="mt-1.5 min-h-10 w-full rounded-lg border border-input bg-background px-3 text-xs tabular-nums text-foreground disabled:opacity-60"
            />
            <p className="mt-1 text-[0.7rem] text-muted-foreground">
              Exibido como botão rápido no editor de oferta para preencher a expiração sem renovar
              datas automaticamente.
            </p>
          </div>

          <div>
            <label
              htmlFor="settings-default-store"
              className="block text-xs font-semibold text-foreground"
            >
              Loja pré-selecionada (opcional)
            </label>
            <select
              id="settings-default-store"
              disabled={!canManage || busy}
              value={draft.defaultStoreId}
              onChange={(e) => setDraft((prev) => ({ ...prev, defaultStoreId: e.target.value }))}
              className="mt-1.5 min-h-10 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground disabled:opacity-60"
            >
              <option value="">Nenhuma (escolher em cada oferta)</option>
              {stores.map((store) => (
                <option key={store.id} value={store.id} disabled={!store.active}>
                  {store.name}
                  {!store.active ? " (inativa)" : ""}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[0.7rem] text-muted-foreground">
              Quando definida e ativa, aplica também afiliação e frete padrão da loja em rascunhos
              manuais.
            </p>
          </div>

          <div>
            <label
              htmlFor="settings-default-category"
              className="block text-xs font-semibold text-foreground"
            >
              Categoria pré-selecionada (opcional)
            </label>
            <select
              id="settings-default-category"
              disabled={!canManage || busy}
              value={draft.defaultCategoryId}
              onChange={(e) => setDraft((prev) => ({ ...prev, defaultCategoryId: e.target.value }))}
              className="mt-1.5 min-h-10 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground disabled:opacity-60"
            >
              <option value="">Nenhuma (escolher em cada oferta)</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id} disabled={!cat.active}>
                  {cat.label}
                  {!cat.active ? " (inativa)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center rounded-lg border border-border bg-background p-3.5">
            <label className="flex cursor-pointer items-start gap-2.5 text-xs">
              <input
                type="checkbox"
                disabled={!canManage || busy}
                checked={draft.autoNormalizeSlugs}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, autoNormalizeSlugs: e.target.checked }))
                }
                className="mt-0.5 size-4 accent-primary"
              />
              <span>
                <strong className="block font-semibold text-foreground">
                  Gerar slug automaticamente quando vazio
                </strong>
                <span className="mt-0.5 block text-[0.7rem] text-muted-foreground">
                  Slugs já publicados permanecem imutáveis para preservar links e favoritos.
                </span>
              </span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-xs text-muted-foreground">
            {isDirty
              ? "Há alterações não salvas nesta seção."
              : "Todos os padrões de curadoria estão sincronizados."}
          </p>
          {canManage ? (
            <button
              type="submit"
              disabled={busy || !isDirty}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
              ) : (
                <Save className="size-3.5" aria-hidden />
              )}
              Salvar padrões editoriais
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
