/**
 * PAINEL DE DISTRIBUIÇÃO INTELIGENTE (WHATSAPP, TELEGRAM, INSTAGRAM E SEO)
 * ---------------------------------------------------------------------------
 * Gera peças editáveis a partir de uma única fonte verificada (zero custo IA).
 * Permite editar, restaurar o template e copiar com feedback persistente.
 */

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, Copy, RotateCcw, Search, Send } from "lucide-react";

import { generateDistributionPack } from "@/domain/admin/distribution-templates";
import type {
  AdminDistributionSettings,
  OfferDraftPayload,
  PublicOfferStatus,
} from "@/domain/admin/types";
import { SITE_URL } from "@/config/site";
import { cn } from "@/lib/utils";

type ChannelKey = "whatsapp" | "telegram" | "instagram" | "seo";

interface DistributionPanelProps {
  readonly payload: OfferDraftPayload;
  readonly storeName: string;
  readonly categoryLabel: string;
  readonly status: PublicOfferStatus | "draft";
  readonly verifiedAt: string | null;
  readonly siteBaseUrl?: string;
  readonly distributionSettings?: AdminDistributionSettings;
}

const CHANNELS: { readonly key: ChannelKey; readonly label: string; readonly helper: string }[] = [
  {
    key: "whatsapp",
    label: "WhatsApp",
    helper: "Mensagem promocional pronta para grupos e listas",
  },
  { key: "telegram", label: "Telegram", helper: "Post estruturado para canal ou comunidade" },
  { key: "instagram", label: "Instagram", helper: "Legenda de divulgação com hashtags relevantes" },
  { key: "seo", label: "SEO", helper: "Title tag, meta description e resumo estruturado" },
];

export function DistributionPanel({
  payload,
  storeName,
  categoryLabel,
  status,
  verifiedAt,
  siteBaseUrl,
  distributionSettings,
}: DistributionPanelProps) {
  const pack = useMemo(
    () =>
      generateDistributionPack({
        payload,
        storeName,
        categoryLabel,
        status,
        verifiedAt,
        siteBaseUrl: siteBaseUrl || SITE_URL,
        settings: distributionSettings,
      }),
    [payload, storeName, categoryLabel, status, verifiedAt, siteBaseUrl, distributionSettings],
  );

  const [activeChannel, setActiveChannel] = useState<ChannelKey>("whatsapp");
  const [edited, setEdited] = useState<Record<"whatsapp" | "telegram" | "instagram", string>>({
    whatsapp: pack.whatsapp,
    telegram: pack.telegram,
    instagram: pack.instagram,
  });
  const [copiedChannel, setCopiedChannel] = useState<string | null>(null);

  useEffect(() => {
    setEdited({
      whatsapp: pack.whatsapp,
      telegram: pack.telegram,
      instagram: pack.instagram,
    });
  }, [pack.whatsapp, pack.telegram, pack.instagram]);

  async function handleCopy(label: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      const time = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
      setCopiedChannel(`${label} copiado às ${time}`);
    } catch {
      setCopiedChannel(
        "Não foi possível acessar a área de transferência. Selecione e copie manualmente.",
      );
    }
  }

  return (
    <div className="rounded-lg border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <Send className="size-4 text-[var(--sol-strong)]" aria-hidden />
            Distribuição inteligente
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Conteúdo gerado deterministicamente a partir da oferta cadastrada. Edite e copie —
            nenhum envio externo é disparado automaticamente.
          </p>
        </div>
        {copiedChannel ? (
          <span
            role="status"
            className="inline-flex items-center gap-1.5 rounded-full bg-saving/12 px-3 py-1 text-xs font-semibold text-saving"
          >
            <Check className="size-3.5" aria-hidden />
            {copiedChannel}
          </span>
        ) : null}
      </div>

      {pack.warnings.length > 0 ? (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-amber/40 bg-amber/10 p-3 text-xs text-foreground"
        >
          <p className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="size-4 shrink-0 text-[var(--sol-strong)]" aria-hidden />
            Atenção antes de divulgar
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted-foreground">
            {pack.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div
        role="tablist"
        aria-label="Canais de distribuição"
        className="mt-4 flex flex-wrap gap-1.5 border-b border-border pb-3"
      >
        {CHANNELS.map((ch) => (
          <button
            key={ch.key}
            type="button"
            role="tab"
            aria-selected={activeChannel === ch.key}
            onClick={() => setActiveChannel(ch.key)}
            className={cn(
              "rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors",
              activeChannel === ch.key
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-foreground hover:bg-secondary/80",
            )}
          >
            {ch.label}
          </button>
        ))}
      </div>

      {activeChannel !== "seo" ? (
        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              {CHANNELS.find((c) => c.key === activeChannel)?.helper}
            </p>
            <button
              type="button"
              onClick={() =>
                setEdited((prev) => ({
                  ...prev,
                  [activeChannel]: pack[activeChannel],
                }))
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="size-3.5" aria-hidden />
              Restaurar modelo
            </button>
          </div>
          <textarea
            aria-label={`Texto editável para ${activeChannel}`}
            rows={8}
            value={edited[activeChannel]}
            onChange={(e) => setEdited((prev) => ({ ...prev, [activeChannel]: e.target.value }))}
            className="w-full rounded-lg border border-input bg-background px-3.5 py-3 font-sans text-sm leading-relaxed text-foreground focus-visible:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs tabular-nums text-muted-foreground">
              {edited[activeChannel].length} caracteres
            </span>
            <button
              type="button"
              onClick={() =>
                void handleCopy(
                  CHANNELS.find((c) => c.key === activeChannel)?.label ?? activeChannel,
                  edited[activeChannel],
                )
              }
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-95"
            >
              <Copy className="size-3.5" aria-hidden />
              Copiar texto
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-3 text-sm">
          <div className="rounded-lg border border-border bg-background p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Search className="size-3.5" aria-hidden />
                Title Tag ({pack.seo.title.length} chars)
              </span>
              <button
                type="button"
                onClick={() => void handleCopy("Title SEO", pack.seo.title)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <Copy className="size-3" aria-hidden />
                Copiar
              </button>
            </div>
            <p className="mt-1 font-semibold text-foreground">{pack.seo.title}</p>
          </div>

          <div className="rounded-lg border border-border bg-background p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Meta Description ({pack.seo.description.length} chars)
              </span>
              <button
                type="button"
                onClick={() => void handleCopy("Meta Description", pack.seo.description)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <Copy className="size-3" aria-hidden />
                Copiar
              </button>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-foreground">{pack.seo.description}</p>
          </div>

          <div className="rounded-lg border border-border bg-background p-3.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Slug e resumo editorial
            </span>
            <p className="mt-1 font-mono text-xs text-foreground">
              /ofertas/{pack.seo.slug || "pendente"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{pack.seo.summary}</p>
          </div>
        </div>
      )}
    </div>
  );
}
