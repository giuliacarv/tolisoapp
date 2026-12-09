import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  Inbox,
  Loader2,
  RotateCcw,
  Save,
  ShieldCheck,
} from "lucide-react";

import { createDefaultWorkspaceSettings } from "@/domain/admin/settings";
import type {
  AdminCaptureSettings,
  AdminStoreRecord,
  AdminWorkspaceSettings,
  CaptureQueueDefaultFilter,
} from "@/domain/admin/types";
import { buildCaptureBookmarkletHref } from "@/lib/admin-bookmarklet";

interface CaptureSettingsSectionProps {
  readonly settings: AdminWorkspaceSettings;
  readonly stores: readonly AdminStoreRecord[];
  readonly aiEnabled: boolean;
  readonly aiProviderLabel: string;
  readonly canManage: boolean;
  readonly busy: boolean;
  readonly onSave: (next: AdminWorkspaceSettings, message: string) => Promise<boolean>;
}

const QUEUE_FILTER_OPTIONS: readonly {
  readonly value: CaptureQueueDefaultFilter;
  readonly label: string;
}[] = [
  { value: "pending", label: "Pendentes (padrão)" },
  { value: "ready", label: "Prontas para revisão" },
  { value: "attention", label: "Incompletas ou com falha" },
  { value: "duplicate", label: "Possíveis duplicidades" },
  { value: "promoted", label: "Já promovidas para rascunho" },
  { value: "all", label: "Todas (exceto descartadas)" },
];

export function CaptureSettingsSection({
  settings,
  stores,
  aiEnabled,
  aiProviderLabel,
  canManage,
  busy,
  onSave,
}: CaptureSettingsSectionProps) {
  const [draft, setDraft] = useState<AdminCaptureSettings>(settings.capture);
  const [copied, setCopied] = useState(false);
  const bookmarkletLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    setDraft(settings.capture);
  }, [settings.capture]);

  const originForBookmarklet =
    typeof window !== "undefined" ? window.location.origin : "http://127.0.0.1:8080";
  const bookmarkletHref = useMemo(
    () => buildCaptureBookmarkletHref(originForBookmarklet),
    [originForBookmarklet],
  );

  useEffect(() => {
    if (bookmarkletLinkRef.current) {
      bookmarkletLinkRef.current.setAttribute("href", bookmarkletHref);
    }
  }, [bookmarkletHref]);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(settings.capture),
    [draft, settings.capture],
  );

  const allowedStores = useMemo(
    () => stores.filter((s) => s.active && s.extractionAllowed),
    [stores],
  );

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canManage || busy) return;
    await onSave(
      { ...settings, capture: draft },
      "Preferências da Central de captura atualizadas.",
    );
  }

  async function handleCopyBookmarklet() {
    try {
      await navigator.clipboard.writeText(bookmarkletHref);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Preferências da Central de captura */}
      <section
        aria-labelledby="heading-capture-prefs"
        className="rounded-xl border border-border bg-card p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2
              id="heading-capture-prefs"
              className="flex items-center gap-2 text-base font-semibold text-foreground"
            >
              <Inbox className="size-4 text-[var(--sol-strong)]" aria-hidden />
              Preferências da Central de captura
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Controla o filtro inicial e o comportamento padrão ao abrir{" "}
              <code className="font-mono">/admin/captura</code>.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {canManage ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => setDraft(createDefaultWorkspaceSettings().capture)}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-muted-foreground hover:text-foreground disabled:opacity-60"
              >
                <RotateCcw className="size-3.5" aria-hidden />
                Padrão
              </button>
            ) : null}
            <Link
              to="/admin/captura"
              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary/70"
            >
              Abrir captura
              <ArrowUpRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settings-capture-filter"
                className="block text-xs font-semibold text-foreground"
              >
                Filtro inicial da fila persistente
              </label>
              <select
                id="settings-capture-filter"
                disabled={!canManage || busy}
                value={draft.defaultQueueFilter}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    defaultQueueFilter: e.target.value as CaptureQueueDefaultFilter,
                  }))
                }
                className="mt-1.5 min-h-10 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground disabled:opacity-60"
              >
                {QUEUE_FILTER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center rounded-lg border border-border bg-background p-3.5">
              <label className="flex cursor-pointer items-start gap-2.5 text-xs">
                <input
                  type="checkbox"
                  disabled={!canManage || busy}
                  checked={draft.preferAiOnCapture}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, preferAiOnCapture: e.target.checked }))
                  }
                  className="mt-0.5 size-4 accent-primary"
                />
                <span>
                  <strong className="block font-semibold text-foreground">
                    Marcar enriquecimento por IA por padrão na captura
                  </strong>
                  <span className="mt-0.5 block text-[0.7rem] text-muted-foreground">
                    {aiEnabled
                      ? `Provedor ativo: ${aiProviderLabel}. Aplica-se apenas quando a IA está ligada no servidor.`
                      : "A IA está desativada no servidor; esta preferência passa a valer somente se um provedor for habilitado."}
                  </span>
                </span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-xs text-muted-foreground">
              Limites fixos do servidor: até <strong>20 oportunidades por lote</strong> e{" "}
              <strong>30 oportunidades por minuto</strong> por operador.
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
                Salvar preferências de captura
              </button>
            ) : null}
          </div>
        </form>
      </section>

      {/* Bookmarklet 1-clique */}
      <section
        aria-labelledby="heading-capture-bookmarklet"
        className="rounded-xl border border-border bg-card p-5"
      >
        <div className="border-b border-border pb-4">
          <h2
            id="heading-capture-bookmarklet"
            className="flex items-center gap-2 text-base font-semibold text-foreground"
          >
            <Bookmark className="size-4 text-[var(--sol-strong)]" aria-hidden />
            Bookmarklet 1-clique do navegador
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Executa localmente na aba aberta do navegador (sem scraping em servidor e sem contorno
            de CAPTCHA) e envia título, preços e imagens para{" "}
            <code className="font-mono">{originForBookmarklet}/admin/captura#clip=...</code>.
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background p-4">
          <div className="max-w-xl text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">Como instalar</p>
            <p className="mt-1 leading-relaxed">
              Arraste o botão ao lado para a barra de favoritos do seu navegador ou copie o código
              para criar um favorito manualmente. Ao visitar uma página de produto, clique no
              favorito para abrir a captura já preenchida.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              ref={bookmarkletLinkRef}
              onClick={(e) => e.preventDefault()}
              title="Arraste este botão para a barra de favoritos"
              className="inline-flex min-h-9 cursor-grab items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-sm active:cursor-grabbing"
            >
              <Bookmark className="size-3.5" aria-hidden />
              Capturar no pescaoferta.com
            </a>
            <button
              type="button"
              onClick={() => void handleCopyBookmarklet()}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary/70"
            >
              {copied ? (
                <>
                  <Check className="size-3.5 text-saving" aria-hidden />
                  Código copiado
                </>
              ) : (
                <>
                  <Copy className="size-3.5" aria-hidden />
                  Copiar código
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Escudo determinístico */}
      <section
        aria-labelledby="heading-capture-shield"
        className="rounded-xl border border-border bg-card p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <div>
            <h2
              id="heading-capture-shield"
              className="flex items-center gap-2 text-base font-semibold text-foreground"
            >
              <ShieldCheck className="size-4 text-saving" aria-hidden />
              Escudo de extração determinística
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Travas de segurança aplicadas no servidor antes de qualquer leitura de URL.
            </p>
          </div>
          <span className="rounded-full bg-saving/12 px-2.5 py-1 text-xs font-semibold text-saving">
            Ativo · {allowedStores.length} loja(s) autorizada(s)
          </span>
        </div>

        <ul className="mt-4 grid gap-2.5 text-xs text-muted-foreground sm:grid-cols-2">
          {[
            "Somente URLs HTTPS públicas (sem credenciais embutidas ou portas não padrão).",
            "Proteção anti-SSRF e anti-DNS rebinding (bloqueio de IPs privados e loopback).",
            "Limite de resposta de 1,5 MiB e timeout máximo de 8 segundos por requisição.",
            "Zero contorno de CAPTCHA, paywall ou proteção anti-bot; extração só ocorre em lojas com permissão registrada.",
          ].map((rule) => (
            <li
              key={rule}
              className="flex items-start gap-2 rounded-lg border border-border bg-background p-3"
            >
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-saving" aria-hidden />
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
