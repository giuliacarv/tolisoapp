import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Eye, Loader2, RotateCcw, Save, Send } from "lucide-react";

import { generateDistributionPack } from "@/domain/admin/distribution-templates";
import { createEmptyOfferDraftPayload } from "@/domain/admin/offer-validation";
import { createDefaultWorkspaceSettings, parseHashtagsInput } from "@/domain/admin/settings";
import type { AdminDistributionSettings, AdminWorkspaceSettings } from "@/domain/admin/types";
import { cn } from "@/lib/utils";

interface DistributionSettingsSectionProps {
  readonly settings: AdminWorkspaceSettings;
  readonly canManage: boolean;
  readonly busy: boolean;
  readonly onSave: (next: AdminWorkspaceSettings, message: string) => Promise<boolean>;
}

const PREVIEW_SAMPLE_PAYLOAD = createEmptyOfferDraftPayload({
  name: "Fone Bluetooth Over-Ear ANC",
  slug: "fone-bluetooth-over-ear-anc",
  description: "Cancelamento ativo de ruído, bateria de até 40h e conexão multiponto.",
  originalPrice: 399.9,
  currentPrice: 249.9,
  freeShipping: true,
  installmentsInfo: "até 6x sem juros",
  couponRequired: false,
  couponCodeHint: "SOM15",
  destinationUrl: "https://www.amazon.com.br/dp/EXEMPLO123",
  expiresAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
  available: true,
});

export function DistributionSettingsSection({
  settings,
  canManage,
  busy,
  onSave,
}: DistributionSettingsSectionProps) {
  const [draft, setDraft] = useState<AdminDistributionSettings>(settings.distribution);
  const [hashtagsText, setHashtagsText] = useState(settings.distribution.defaultHashtags.join(" "));
  const [previewTab, setPreviewTab] = useState<"whatsapp" | "telegram" | "instagram" | "seo">(
    "whatsapp",
  );

  useEffect(() => {
    setDraft(settings.distribution);
    setHashtagsText(settings.distribution.defaultHashtags.join(" "));
  }, [settings.distribution]);

  const effectiveDraft = useMemo<AdminDistributionSettings>(
    () => ({
      ...draft,
      defaultHashtags: parseHashtagsInput(hashtagsText),
    }),
    [draft, hashtagsText],
  );

  const isDirty = useMemo(
    () => JSON.stringify(effectiveDraft) !== JSON.stringify(settings.distribution),
    [effectiveDraft, settings.distribution],
  );

  const livePreview = useMemo(
    () =>
      generateDistributionPack({
        payload: PREVIEW_SAMPLE_PAYLOAD,
        storeName: "Amazon Brasil",
        categoryLabel: "Eletrônicos",
        status: "published",
        verifiedAt: new Date().toISOString(),
        settings: effectiveDraft,
      }),
    [effectiveDraft],
  );

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canManage || busy) return;
    await onSave(
      { ...settings, distribution: effectiveDraft },
      "Padrões de distribuição e canais salvos com sucesso.",
    );
  }

  function handleRestoreDefaults() {
    const def = createDefaultWorkspaceSettings().distribution;
    setDraft(def);
    setHashtagsText(def.defaultHashtags.join(" "));
  }

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="heading-distribution-settings"
        className="rounded-xl border border-border bg-card p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2
              id="heading-distribution-settings"
              className="flex items-center gap-2 text-base font-semibold text-foreground"
            >
              <Send className="size-4 text-[var(--sol-strong)]" aria-hidden />
              Padrões de distribuição e canais
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Personaliza os modelos determinísticos usados em{" "}
              <code className="font-mono">/admin/distribuicao</code> e no painel de distribuição do
              editor de ofertas. Nenhum envio automático externo é disparado.
            </p>
          </div>

          <div className="flex items-center gap-2">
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
            <Link
              to="/admin/distribuicao"
              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary/70"
            >
              Abrir distribuição
              <ArrowUpRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settings-dist-site-url"
                className="block text-xs font-semibold text-foreground"
              >
                URL pública base para links da vitrine (opcional)
              </label>
              <input
                id="settings-dist-site-url"
                type="url"
                disabled={!canManage || busy}
                value={draft.publicSiteBaseUrl}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, publicSiteBaseUrl: e.target.value }))
                }
                placeholder="https://economizai-i6yg.netlify.app"
                className="mt-1.5 min-h-10 w-full rounded-lg border border-input bg-background px-3 font-mono text-xs text-foreground disabled:opacity-60"
              />
              <p className="mt-1 text-[0.7rem] text-muted-foreground">
                Quando preenchida, monta links <code className="font-mono">/ofertas/slug</code> nos
                textos gerados. Se vazia, usa <code className="font-mono">VITE_SITE_URL</code> ou o
                link da loja.
              </p>
            </div>

            <div>
              <label
                htmlFor="settings-dist-seo-brand"
                className="block text-xs font-semibold text-foreground"
              >
                Sufixo de marca para Title Tag e SEO *
              </label>
              <input
                id="settings-dist-seo-brand"
                type="text"
                maxLength={40}
                disabled={!canManage || busy}
                value={draft.seoBrandSuffix}
                onChange={(e) => setDraft((prev) => ({ ...prev, seoBrandSuffix: e.target.value }))}
                placeholder="EconomizAI"
                className="mt-1.5 min-h-10 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground disabled:opacity-60"
              />
              <p className="mt-1 text-[0.7rem] text-muted-foreground">
                Usado no final do Title Tag (limite de 62 caracteres) e na meta description.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="settings-dist-hashtags"
                className="block text-xs font-semibold text-foreground"
              >
                Hashtags fixas para Instagram (até 8, separadas por espaço ou vírgula)
              </label>
              <input
                id="settings-dist-hashtags"
                type="text"
                disabled={!canManage || busy}
                value={hashtagsText}
                onChange={(e) => setHashtagsText(e.target.value)}
                placeholder="#ToLisoApp #EconomizAI #OfertasVerificadas"
                className="mt-1.5 min-h-10 w-full rounded-lg border border-input bg-background px-3 font-mono text-xs text-foreground disabled:opacity-60"
              />
              {effectiveDraft.defaultHashtags.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {effectiveDraft.defaultHashtags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-secondary px-2 py-0.5 font-mono text-[0.6875rem] font-semibold text-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="settings-dist-wa-footer"
                className="block text-xs font-semibold text-foreground"
              >
                Rodapé de aviso no WhatsApp
              </label>
              <input
                id="settings-dist-wa-footer"
                type="text"
                maxLength={240}
                disabled={!canManage || busy}
                value={draft.whatsappFooterNote}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, whatsappFooterNote: e.target.value }))
                }
                placeholder="_Preço e disponibilidade sujeitos à alteração na loja._"
                className="mt-1.5 min-h-10 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="settings-dist-ig-cta"
                className="block text-xs font-semibold text-foreground"
              >
                Chamada final no Instagram (use <code className="font-mono">{"{link}"}</code>)
              </label>
              <input
                id="settings-dist-ig-cta"
                type="text"
                maxLength={240}
                disabled={!canManage || busy}
                value={draft.instagramCtaLine}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, instagramCtaLine: e.target.value }))
                }
                placeholder="Confira todos os detalhes e condições pelo link da bio ou em {link}"
                className="mt-1.5 min-h-10 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground disabled:opacity-60"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-xs text-muted-foreground">
              {isDirty
                ? "Alterações refletidas na prévia abaixo. Salve para aplicar em todo o painel."
                : "Os canais de distribuição estão usando estes padrões."}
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
                Salvar padrões de distribuição
              </button>
            ) : null}
          </div>
        </form>
      </section>

      {/* Prévia determinística ao vivo */}
      <section
        aria-labelledby="heading-distribution-preview"
        className="rounded-xl border border-border bg-card p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h3
              id="heading-distribution-preview"
              className="flex items-center gap-2 text-sm font-semibold text-foreground"
            >
              <Eye className="size-4 text-[var(--sol-strong)]" aria-hidden />
              Prévia ao vivo com exemplo ilustrativo
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Mostra exatamente como o gerador determinístico formatará as ofertas com suas regras.
            </p>
          </div>

          <div className="flex flex-wrap gap-1" role="tablist" aria-label="Canal de prévia">
            {(
              [
                { id: "whatsapp", label: "WhatsApp" },
                { id: "telegram", label: "Telegram" },
                { id: "instagram", label: "Instagram" },
                { id: "seo", label: "SEO" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={previewTab === tab.id}
                onClick={() => setPreviewTab(tab.id)}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
                  previewTab === tab.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 rounded-lg border border-border bg-background p-4">
          {previewTab === "seo" ? (
            <div className="space-y-2 text-xs">
              <div>
                <p className="font-semibold uppercase tracking-wider text-muted-foreground">
                  Title Tag ({livePreview.seo.title.length}/62)
                </p>
                <p className="mt-0.5 text-sm font-semibold text-foreground">
                  {livePreview.seo.title}
                </p>
              </div>
              <div>
                <p className="font-semibold uppercase tracking-wider text-muted-foreground">
                  Meta Description ({livePreview.seo.description.length}/155)
                </p>
                <p className="mt-0.5 text-foreground">{livePreview.seo.description}</p>
              </div>
            </div>
          ) : (
            <pre className="whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-foreground">
              {livePreview[previewTab]}
            </pre>
          )}
        </div>
      </section>
    </div>
  );
}
