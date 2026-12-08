import { useEffect, useRef, useState } from "react";
import {
  affiliateErrors,
  affiliateProviders,
  detectAffiliateProvider,
  getAffiliateOriginalUrl,
  hasAffiliateTracking,
  isAffiliateProductUrl,
  isAffiliateShortUrl,
  parseAffiliateUrl,
  providerForStore,
  type AffiliateLinkResult,
} from "@/domain/admin/affiliates";
import { matchesStoreUrl } from "@/domain/catalog-links";
import type { AdminStoreRecord, OfferDraftPayload } from "@/domain/admin/types";
import { generateAffiliateLink } from "@/services/admin-service";
import { affiliateStatusLabels, useAffiliateSettings } from "@/hooks/use-affiliate-settings";
import { Input } from "@/components/ui/input";
import { AffiliateLinkActions, affiliateActionClass } from "./affiliate-link-actions";

export function AffiliateOfferFields({
  form,
  createdAt,
  store,
  paused,
  onChange,
  onGenerate,
  onBusy,
}: {
  form: OfferDraftPayload;
  createdAt: string | null;
  store: AdminStoreRecord | undefined;
  paused: boolean;
  onChange: (patch: Partial<OfferDraftPayload>) => void;
  onGenerate: (origin: string, storeId: string, url: string) => void;
  onBusy: (busy: boolean) => void;
}) {
  const provider = providerForStore(store);
  const settings = useAffiliateSettings(Boolean(provider));
  const info = provider && settings.data?.ok ? settings.data.providers[provider] : undefined;
  const cutoff = settings.data?.ok ? settings.data.providers.mercadolivre.effectiveSince : null;
  const allowDefault = provider === "shopee" || Boolean(createdAt && cutoff && createdAt >= cutoff);
  const mode = form.affiliateMode ?? "manual";
  const originalUrl = getAffiliateOriginalUrl(form);
  const original = parseAffiliateUrl(originalUrl);
  const mismatch = Boolean(original && provider && detectAffiliateProvider(original) !== provider);
  const tracked = Boolean(original && provider && hasAffiliateTracking(provider, original));
  const product = Boolean(
    original &&
    provider &&
    (isAffiliateShortUrl(provider, original) || isAffiliateProductUrl(provider, original)),
  );
  const key = JSON.stringify([form.storeId, originalUrl, mode]);
  const [preview, setPreview] = useState<{ key: string; result: AffiliateLinkResult } | null>(null);
  const latest = useRef({ key, onGenerate, onBusy });
  const busy = useRef(false);
  const attempted = useRef("");
  const [pending, setPending] = useState(false);
  const result = preview?.key === key ? preview.result : undefined;

  useEffect(() => {
    if (attempted.current !== key) attempted.current = "";
    latest.current = { key, onGenerate, onBusy };
    return () => {
      latest.current.key = "";
    };
  }, [key, onGenerate, onBusy]);

  useEffect(() => {
    if (
      allowDefault &&
      !paused &&
      !form.affiliateMode &&
      !form.affiliateUrl &&
      info?.status === "active"
    ) {
      onChange({ affiliateMode: "automatic" });
    }
  }, [allowDefault, paused, form.affiliateMode, form.affiliateUrl, info?.status, onChange]);

  async function run(purpose: "offer" | "preview", refresh: boolean) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    latest.current.onBusy(true);
    if (purpose === "offer") attempted.current = key;
    try {
      const response = await generateAffiliateLink({
        data: { storeId: form.storeId, originalUrl: originalUrl, purpose, refresh },
      });
      if (latest.current.key !== key) return;
      setPreview({ key, result: response });
      if (response.success && response.generationStatus === "generated") {
        latest.current.onGenerate(originalUrl, form.storeId, response.affiliateUrl);
      }
    } catch {
      if (latest.current.key === key)
        setPreview({ key, result: { success: false, errorCode: "storage" } });
    } finally {
      busy.current = false;
      setPending(false);
      latest.current.onBusy(false);
    }
  }

  useEffect(() => {
    if (
      paused ||
      pending ||
      mode !== "automatic" ||
      info?.status !== "active" ||
      !product ||
      tracked ||
      form.affiliateUrl ||
      attempted.current === key
    )
      return;
    const timer = setTimeout(() => void run("offer", false), 650);
    return () => clearTimeout(timer);
    // The input key covers the destination, the store and the selected mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, pending, mode, info?.status, product, tracked, form.affiliateUrl, key]);

  const isPreview = provider === "mercadolivre" && info?.status === "pending_validation";
  const previewUrl =
    result?.success && result.generationStatus === "experimental" ? result.affiliateUrl : "";
  const message = mismatch
    ? affiliateErrors.wrong_marketplace
    : tracked
      ? affiliateErrors.tracked_source
      : original && provider && !product
        ? affiliateErrors.not_product
        : originalUrl && !original
          ? affiliateErrors.invalid_url
          : null;
  const linkedUrl = previewUrl || form.affiliateUrl;
  const verifiedLink =
    previewUrl ||
    matchesStoreUrl(linkedUrl, [...(store?.domains ?? []), ...(store?.affiliateDomains ?? [])])
      ? parseAffiliateUrl(linkedUrl)
      : null;

  return (
    <div className="space-y-3 rounded-xl border border-border bg-secondary/30 p-4 sm:col-span-2">
      <h3 className="text-sm font-semibold">
        {provider ? affiliateProviders[provider].label : "Monetização"}
      </h3>
      {provider ? (
        <p role="status" className="text-xs text-muted-foreground">
          {provider === "shopee" ? "API oficial Shopee" : "Parametrização da URL"}
          {" · "}
          {info
            ? affiliateStatusLabels[info.status]
            : settings.isPending
              ? "Consultando integração…"
              : "Configuração indisponível"}
        </p>
      ) : null}
      <label className="block text-xs font-semibold" htmlFor="offer-affiliate-mode">
        Modalidade
      </label>
      <select
        id="offer-affiliate-mode"
        className="min-h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        value={mode}
        onChange={(event) => {
          const next = event.target.value as OfferDraftPayload["affiliateMode"];
          attempted.current = "";
          setPreview(null);
          onChange({ affiliateMode: next, affiliateUrl: "", affiliateGeneration: null });
        }}
      >
        <option value="manual">Inserir link oficial manualmente</option>
        {info?.status === "active" || mode === "automatic" ? (
          <option value="automatic">Gerar automaticamente</option>
        ) : null}
        <option value="none">Cadastrar sem monetização</option>
      </select>
      {message ? (
        <p role="status" className="text-xs text-destructive">
          {message}
        </p>
      ) : null}
      {mode !== "none" ? (
        <div className="space-y-1">
          <label htmlFor="offer-affiliate-url" className="text-xs font-semibold">
            URL afiliada
          </label>
          <Input
            id="offer-affiliate-url"
            type="url"
            value={form.affiliateUrl}
            readOnly={mode === "automatic"}
            onChange={(event) =>
              onChange({ affiliateMode: "manual", affiliateUrl: event.target.value })
            }
          />
        </div>
      ) : null}
      {previewUrl ? (
        <div className="space-y-1">
          <label htmlFor="offer-affiliate-preview" className="text-xs font-semibold">
            URL parametrizada para teste
          </label>
          <Input id="offer-affiliate-preview" value={previewUrl} readOnly />
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {mode === "automatic" || isPreview ? (
          <button
            type="button"
            className={affiliateActionClass}
            disabled={
              paused ||
              pending ||
              !product ||
              mismatch ||
              (!isPreview && (tracked || info?.status !== "active"))
            }
            onClick={() =>
              void run(
                isPreview ? "preview" : "offer",
                Boolean(result?.success || form.affiliateUrl),
              )
            }
          >
            {pending
              ? "Gerando…"
              : isPreview
                ? "Gerar URL para teste"
                : form.affiliateUrl
                  ? "Gerar novamente"
                  : "Gerar link de afiliado"}
          </button>
        ) : null}
        {verifiedLink ? <AffiliateLinkActions href={verifiedLink.href} /> : null}
      </div>
      {result ? (
        <p
          role="status"
          className={result.success ? "text-xs text-muted-foreground" : "text-xs text-destructive"}
        >
          {result.success
            ? result.generationStatus === "experimental"
              ? "Parametrização concluída. Elegibilidade e comissão aguardam validação."
              : "Link gerado. Confira o destino na revisão da oferta."
            : affiliateErrors[result.errorCode]}
        </p>
      ) : null}
    </div>
  );
}
