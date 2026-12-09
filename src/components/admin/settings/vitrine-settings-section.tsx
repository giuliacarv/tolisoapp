import { useEffect, useState } from "react";
import { Megaphone, Save } from "lucide-react";

import type { AdminVitrineSettings, AdminWorkspaceSettings } from "@/domain/admin/types";
import { cn } from "@/lib/utils";

interface VitrineSettingsSectionProps {
  readonly settings: AdminWorkspaceSettings;
  readonly canManage: boolean;
  readonly busy: boolean;
  readonly onSave: (next: AdminWorkspaceSettings, message: string) => Promise<boolean>;
}

const MODES: { id: AdminVitrineSettings["tickerMode"]; label: string; hint: string }[] = [
  {
    id: "recent",
    label: "Produtos recentes (padrão)",
    hint: "A faixa mostra os últimos produtos publicados, com o desconto de cada um.",
  },
  {
    id: "custom",
    label: "Frase personalizada",
    hint: "Use | para separar trechos. Ex.: Frete grátis hoje | Cupons conferidos",
  },
];

/** Faixa animada da home: escolhe entre produtos recentes e uma frase do time. */
export function VitrineSettingsSection({
  settings,
  canManage,
  busy,
  onSave,
}: VitrineSettingsSectionProps) {
  const [draft, setDraft] = useState<AdminVitrineSettings>(settings.vitrine);
  useEffect(() => setDraft(settings.vitrine), [settings.vitrine]);

  const missingText = draft.tickerMode === "custom" && !draft.tickerText.trim();
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings.vitrine);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canManage || busy || missingText) return;
    await onSave({ ...settings, vitrine: draft }, "Faixa da home salva.");
  }

  return (
    <section
      aria-labelledby="heading-vitrine-settings"
      className="rounded-xl border border-border bg-card p-5"
    >
      <div className="border-b border-border pb-4">
        <h2
          id="heading-vitrine-settings"
          className="flex items-center gap-2 text-base font-semibold text-foreground"
        >
          <Megaphone className="size-4 text-[var(--sol-strong)]" aria-hidden />
          Faixa da home
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Texto que rola na faixa escura logo abaixo do topo da home.
        </p>
      </div>

      <form onSubmit={(event) => void handleSubmit(event)} className="mt-5 space-y-4">
        <fieldset className="grid gap-3 sm:grid-cols-2" disabled={!canManage || busy}>
          <legend className="sr-only">Conteúdo da faixa</legend>
          {MODES.map((mode) => (
            <label
              key={mode.id}
              className={cn(
                "flex cursor-pointer gap-3 rounded-lg border p-3 text-sm",
                draft.tickerMode === mode.id ? "border-primary bg-primary/5" : "border-border",
              )}
            >
              <input
                type="radio"
                name="ticker-mode"
                value={mode.id}
                checked={draft.tickerMode === mode.id}
                onChange={() => setDraft((prev) => ({ ...prev, tickerMode: mode.id }))}
                className="mt-1"
              />
              <span>
                <span className="block font-semibold text-foreground">{mode.label}</span>
                <span className="text-xs text-muted-foreground">{mode.hint}</span>
              </span>
            </label>
          ))}
        </fieldset>

        {draft.tickerMode === "custom" ? (
          <div>
            <label htmlFor="settings-ticker-text" className="block text-xs font-semibold">
              Frase da faixa
            </label>
            <input
              id="settings-ticker-text"
              type="text"
              maxLength={160}
              disabled={!canManage || busy}
              value={draft.tickerText}
              aria-invalid={missingText || undefined}
              aria-describedby="settings-ticker-text-hint"
              onChange={(event) =>
                setDraft((prev) => ({ ...prev, tickerText: event.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
            <p id="settings-ticker-text-hint" className="mt-1 text-xs text-muted-foreground">
              {missingText
                ? "Escreva a frase ou volte para os produtos recentes."
                : `${draft.tickerText.length}/160 caracteres.`}
            </p>
          </div>
        ) : null}

        {canManage ? (
          <button
            type="submit"
            disabled={busy || !dirty || missingText}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            <Save className="size-4" aria-hidden />
            Salvar faixa
          </button>
        ) : null}
      </form>
    </section>
  );
}
