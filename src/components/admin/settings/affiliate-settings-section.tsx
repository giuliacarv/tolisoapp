import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  affiliateErrors,
  affiliateProviderIds,
  affiliateProviders,
  affiliateSettingsSchema,
  providerForStore,
  type AffiliateLinkResult,
  type AffiliateProviderId,
  type AffiliateSettingsInput,
} from "@/domain/admin/affiliates";
import type { AdminStoreRecord } from "@/domain/admin/types";
import {
  generateAffiliateLink,
  getAffiliateSettings,
  saveAffiliateSettings,
} from "@/services/admin-service";
import {
  affiliateSettingsQueryKey,
  affiliateStatusLabels,
  useAffiliateSettings,
} from "@/hooks/use-affiliate-settings";
import { MercadoAffiliateUpdates } from "./mercado-affiliate-updates";
import { AffiliateLinkActions, affiliateActionClass } from "../affiliate-link-actions";

type Settings = NonNullable<
  Extract<Awaited<ReturnType<typeof getAffiliateSettings>>, { ok: true }>["settings"]
>;

export function AffiliateSettingsSection({
  stores,
  canManage,
  onPersistStore,
  mercadoTargets,
  onRefresh,
}: {
  stores: readonly AdminStoreRecord[];
  canManage: boolean;
  mercadoTargets: readonly { key: string; name: string }[];
  onRefresh: () => Promise<unknown>;
  onPersistStore: (store: AdminStoreRecord, message: string) => Promise<boolean>;
}) {
  const query = useAffiliateSettings();
  if (query.isPending) return <p role="status">Carregando integração…</p>;
  if (!query.data?.ok) {
    return (
      <div className="space-y-3">
        <p role="alert">{query.data?.message ?? "Não foi possível carregar as integrações."}</p>
        <button type="button" className={affiliateActionClass} onClick={() => void query.refetch()}>
          Tentar novamente
        </button>
      </div>
    );
  }
  const { providers, settings } = query.data;
  return (
    <div className="space-y-4">
      {affiliateProviderIds.map((provider) => {
        const info = providers[provider];
        return (
          <section
            key={provider}
            className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5"
          >
            <div className="space-y-1">
              <h2 className="font-semibold">{affiliateProviders[provider].label}</h2>
              <p className="text-sm text-muted-foreground">
                {provider === "shopee" ? "Affiliate Open API" : "Parametrização da URL"}
                {" · "}
                {affiliateStatusLabels[info.status]}
              </p>
              <p className="text-xs text-muted-foreground">
                Última geração{" "}
                {info.health?.lastGenerated
                  ? displayDate(info.health.lastGenerated)
                  : "sem registro"}
                {provider === "shopee" && info.health?.lastTestAttempt
                  ? ` · Último teste ${displayDate(info.health.lastTestAttempt)}`
                  : null}
                {provider === "shopee"
                  ? ` · Último teste bem-sucedido ${info.health?.lastTest ? displayDate(info.health.lastTest) : "sem registro"}`
                  : null}
              </p>
              {info.health?.lastError ? (
                <p role="status" className="text-sm text-destructive">
                  {affiliateErrors[info.health.lastError]}
                </p>
              ) : null}
            </div>
            {settings && canManage ? (
              <ProviderSettings
                provider={provider}
                settings={settings}
                stores={stores}
                onPersistStore={onPersistStore}
                active={info.status === "active"}
                mercadoTargets={mercadoTargets}
                onRefresh={onRefresh}
              />
            ) : null}
          </section>
        );
      })}
    </div>
  );
}

function displayDate(date: string) {
  return new Date(date).toLocaleString("pt-BR");
}

function ProviderSettings({
  provider,
  settings,
  stores,
  onPersistStore,
  active,
  mercadoTargets,
  onRefresh,
}: {
  provider: AffiliateProviderId;
  settings: Settings;
  active: boolean;
  mercadoTargets: readonly { key: string; name: string }[];
  onRefresh: () => Promise<unknown>;
  stores: readonly AdminStoreRecord[];
  onPersistStore: (store: AdminStoreRecord, message: string) => Promise<boolean>;
}) {
  const queryClient = useQueryClient();
  const [shopee, setShopee] = useState({
    ...settings.shopee,
    secret: "",
    subIdsText: settings.shopee.subIds.join(", "),
  });
  const [mercado, setMercado] = useState(settings.mercadolivre);
  const [originalUrl, setOriginalUrl] = useState("");
  const [result, setResult] = useState<AffiliateLinkResult | null>(null);
  const [feedback, setFeedback] = useState<{ error: boolean; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const store = stores.find((item) => providerForStore(item) === provider);
  const hosts = affiliateProviders[provider].hosts;
  const shorts = affiliateProviders[provider].shorts;
  const omitted = shorts.filter(
    (host) => !store?.domains.includes(host) && !store?.affiliateDomains?.includes(host),
  );

  async function save(input: AffiliateSettingsInput) {
    const validated = affiliateSettingsSchema.safeParse(input);
    if (!validated.success) {
      setFeedback({
        error: true,
        message:
          input.provider === "shopee"
            ? "Confira o App ID numérico e informe até cinco Sub IDs, com até 64 caracteres por identificador."
            : "Confira o perfil, os identificadores e o tamanho dos campos de referência.",
      });
      return;
    }
    setBusy(true);
    setResult(null);
    setFeedback(null);
    try {
      const response = await saveAffiliateSettings({ data: validated.data });
      if (response.ok) {
        const fresh = await queryClient.fetchQuery({
          queryKey: affiliateSettingsQueryKey,
          queryFn: () => getAffiliateSettings(),
          staleTime: 0,
        });
        if (fresh.ok && fresh.settings) {
          setShopee({
            ...fresh.settings.shopee,
            secret: "",
            subIdsText: fresh.settings.shopee.subIds.join(", "),
          });
          setMercado(fresh.settings.mercadolivre);
        } else {
          setShopee((current) => ({ ...current, secret: "" }));
        }
      }
      setFeedback(
        response.ok
          ? { error: false, message: "Configuração salva." }
          : { error: true, message: response.message },
      );
    } catch {
      setFeedback({
        error: true,
        message: "Não foi possível confirmar o salvamento. Tente novamente.",
      });
    } finally {
      setBusy(false);
    }
  }

  function saveShopee(removeCredentials = false) {
    void save({
      provider: "shopee",
      enabled: shopee.enabled,
      appId: shopee.appId,
      secret: shopee.secret || undefined,
      removeCredentials,
      subIds: shopee.subIdsText
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean),
    });
  }

  async function test() {
    setBusy(true);
    setFeedback(null);
    setResult(null);
    try {
      const response = await generateAffiliateLink({
        data: {
          storeId: "",
          originalUrl,
          purpose: provider === "shopee" ? "connection" : "preview",
          refresh: true,
        },
      });
      setResult(response);
      await queryClient.invalidateQueries({ queryKey: affiliateSettingsQueryKey });
    } catch {
      setFeedback({ error: true, message: "Não foi possível concluir o teste." });
    } finally {
      setBusy(false);
    }
  }

  async function configureStore() {
    setBusy(true);
    setFeedback(null);
    const record: AdminStoreRecord = store ?? {
      id: provider === "shopee" ? "str_shopee" : "str_mercado_livre",
      slug: provider === "shopee" ? "shopee" : "mercado-livre",
      name: provider === "shopee" ? "Shopee" : "Mercado Livre",
      domains: [...hosts],
      logoUrl: "/favicon.png",
      externalUrl: "https://" + hosts[0],
      active: true,
      extractionAllowed: false,
      defaultAffiliateProgram: affiliateProviders[provider].label,
      defaultReviewWindowDays: 7,
      defaultShippingPreset: "",
    };
    try {
      const ok = await onPersistStore(
        {
          ...record,
          affiliateDomains: [...new Set([...(record.affiliateDomains ?? []), ...omitted])],
        },
        "Loja atualizada para links oficiais de afiliados.",
      );
      setFeedback({
        error: !ok,
        message: ok
          ? "Loja atualizada."
          : "A loja não pôde ser atualizada. Confira as configurações de lojas.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <fieldset disabled={busy} className="space-y-4 disabled:opacity-70">
      {provider === "shopee" ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="App ID"
              value={shopee.appId}
              onChange={(appId) => setShopee({ ...shopee, appId })}
            />
            <Field
              label="App Secret"
              type="password"
              value={shopee.secret}
              placeholder={
                shopee.hasSecret ? "•••••••• (credencial armazenada)" : "Insira o App Secret"
              }
              onChange={(secret) => setShopee({ ...shopee, secret })}
            />
            <Field
              label="Sub IDs padrão, separados por vírgulas"
              value={shopee.subIdsText}
              onChange={(subIdsText) => setShopee({ ...shopee, subIdsText })}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Switch
              aria-label="Habilitar geração após teste de conexão"
              checked={shopee.enabled}
              onCheckedChange={(enabled) => setShopee({ ...shopee, enabled: enabled === true })}
            />
            Habilitar geração após teste de conexão
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="min-h-9 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-95 disabled:opacity-50"
              onClick={() => saveShopee()}
            >
              Salvar configuração Shopee
            </button>
            {shopee.hasSecret ? (
              <button
                type="button"
                className={affiliateActionClass}
                onClick={() => saveShopee(true)}
              >
                Remover credenciais Shopee
              </button>
            ) : null}
          </div>
        </>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Perfil social"
              value={mercado.profile}
              onChange={(profile) => setMercado({ ...mercado, profile, approved: false })}
            />
            <Field
              label="Matt Word"
              value={mercado.mattWord}
              onChange={(mattWord) => setMercado({ ...mercado, mattWord, approved: false })}
            />
            <Field
              label="Matt Tool"
              value={mercado.mattTool}
              onChange={(mattTool) => setMercado({ ...mercado, mattTool, approved: false })}
            />
            <Field
              label="Link oficial de produto para comparação"
              type="url"
              value={mercado.officialReference}
              onChange={(officialReference) =>
                setMercado({ ...mercado, officialReference, approved: false })
              }
            />
            <Field
              label="Referência da evidência comercial e da autorização"
              value={mercado.evidence}
              onChange={(evidence) => setMercado({ ...mercado, evidence, approved: false })}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Switch
              aria-label="Habilitar integração Mercado Livre"
              checked={mercado.enabled}
              onCheckedChange={(enabled) => setMercado({ ...mercado, enabled: enabled === true })}
            />
            Habilitar integração Mercado Livre
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Switch
              aria-label="Habilitar geração automática após homologação"
              checked={mercado.approved}
              disabled={!settings.mercadoServerApproval}
              onCheckedChange={(approved) =>
                setMercado({ ...mercado, approved: approved === true })
              }
            />
            Habilitar geração automática após homologação
          </label>
          {!settings.mercadoServerApproval ? (
            <p className="text-xs text-muted-foreground">
              A ativação comercial aguarda autorização no servidor.
            </p>
          ) : null}
          <button
            type="button"
            className="min-h-9 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-95 disabled:opacity-50"
            onClick={() => void save({ ...mercado, provider: "mercadolivre" })}
          >
            Salvar configuração Mercado Livre
          </button>
        </>
      )}
      {!store || omitted.length > 0 ? (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            {store
              ? "Autorize os domínios de links oficiais para usar a afiliação desta loja na publicação."
              : "Cadastre a loja para disponibilizá-la no editor de ofertas."}
          </p>
          <button
            type="button"
            className={affiliateActionClass}
            onClick={() => void configureStore()}
          >
            {store ? "Configurar domínios de afiliação da loja" : "Cadastrar loja no catálogo"}
          </button>
        </div>
      ) : null}
      <div className="space-y-2 border-t border-border pt-4">
        <Field
          label={
            provider === "shopee"
              ? "URL original para testar Shopee"
              : "URL original para testar Mercado Livre"
          }
          type="url"
          value={originalUrl}
          onChange={(url) => {
            setOriginalUrl(url);
            setResult(null);
          }}
        />
        <button
          type="button"
          className={affiliateActionClass}
          disabled={!originalUrl}
          onClick={() => void test()}
        >
          {provider === "shopee" ? "Testar conexão" : "Testar conversão"}
        </button>
        {result?.success ? (
          <div className="space-y-2">
            <p role="status" className="text-sm">
              {provider === "shopee"
                ? "A API da Shopee retornou um link oficial."
                : "Parametrização concluída. Atribuição comercial pendente de evidência."}
            </p>
            <Field label="Link resultante" value={result.affiliateUrl} />
            <div className="flex flex-wrap gap-2">
              <AffiliateLinkActions href={result.affiliateUrl} />
            </div>
          </div>
        ) : result ? (
          <p role="alert" className="text-sm text-destructive">
            {affiliateErrors[result.errorCode]}
          </p>
        ) : null}
      </div>
      {provider === "mercadolivre" ? (
        <MercadoAffiliateUpdates
          active={active}
          hasUnsavedIds={
            mercado.mattWord !== settings.mercadolivre.mattWord ||
            mercado.mattTool !== settings.mercadolivre.mattTool ||
            mercado.profile !== settings.mercadolivre.profile
          }
          configurationId={settings.mercadolivre.id}
          targets={mercadoTargets}
          onRefresh={onRefresh}
        />
      ) : null}
      {busy ? (
        <p role="status" className="text-sm">
          Processando…
        </p>
      ) : null}
      {feedback ? (
        <p
          role={feedback.error ? "alert" : "status"}
          className={feedback.error ? "text-sm text-destructive" : "text-sm"}
        >
          {feedback.message}
        </p>
      ) : null}
    </fieldset>
  );
}

function Field({
  label,
  value,
  type = "text",
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  type?: string;
  placeholder?: string;
  onChange?: (value: string) => void;
}) {
  return (
    <label className="block space-y-1 text-xs font-semibold">
      <span>{label}</span>
      <Input
        type={type}
        autoComplete={type === "password" ? "new-password" : undefined}
        value={value}
        readOnly={!onChange}
        placeholder={placeholder}
        onChange={(event) => onChange?.(event.target.value)}
      />
    </label>
  );
}
