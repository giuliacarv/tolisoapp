import { randomUUID } from "node:crypto";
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
  type AffiliateErrorCode,
  type AffiliateLinkResult,
  type AffiliateProviderId,
  type AffiliateRequest,
  type AffiliateSettingsInput,
} from "@/domain/admin/affiliates";
import { matchesStoreUrl } from "@/domain/catalog-links";
import type { AdminStoreRecord, OfferDraftPayload } from "@/domain/admin/types";
import { AdminAuthError, requireAdminOperator } from "./admin-auth.server";
import { getLocalAiSecretsKeyPath, hashPayload, readOperationsState } from "./admin-store.server";
import {
  decryptAiSecret as decryptSecret,
  encryptAiSecret as encryptSecret,
} from "./extraction/ai-secrets.server";
import {
  AffiliateFailure,
  affiliateProviderRegistry,
  resolveAffiliateProductUrl,
} from "./affiliate-providers.server";
import {
  readAffiliateRuntime,
  updateAffiliateRuntime,
  type AffiliateRuntime,
} from "./affiliate-runtime.server";

const defaultMercadoLivre = {
  id: "mercadolivre-initial",
  enabled: true,
  approved: false,
  profile: "giuliajca",
  mattWord: "giuliajca",
  mattTool: "13730542",
  effectiveSince: null,
  officialReference: "",
  evidence: "",
};
const defaultShopee = {
  id: "shopee-initial",
  enabled: false,
  appId: "",
  secret: null,
  subIds: ["toliso", "webapp"],
};

function configuration(state: AffiliateRuntime) {
  return {
    shopee: state.shopee ?? defaultShopee,
    mercadolivre: { ...defaultMercadoLivre, ...state.mercadolivre },
  };
}

function mercadoApproved(config: { approved: boolean }) {
  return (
    config.approved &&
    (process.env.PESCAOFERTA_MERCADOLIVRE_AUTO_APPROVED ??
      process.env.TOLISO_MERCADOLIVRE_AUTO_APPROVED) === "true"
  );
}

function capability(
  state: AffiliateRuntime,
  provider: AffiliateProviderId,
): "active" | "pending_validation" | "disabled" | "not_configured" {
  const config = configuration(state);
  if (provider === "shopee") {
    if (!config.shopee.appId || !config.shopee.secret) return "not_configured";
    if (!config.shopee.enabled) return "disabled";
    return state.health?.shopee?.lastTest ? "active" : "pending_validation";
  }
  if (!config.mercadolivre.enabled) return "disabled";
  return mercadoApproved(config.mercadolivre) ? "active" : "pending_validation";
}

function statusView(state: AffiliateRuntime) {
  const config = configuration(state);
  return {
    shopee: { status: capability(state, "shopee"), health: state.health?.shopee },
    mercadolivre: {
      status: capability(state, "mercadolivre"),
      health: state.health?.mercadolivre,
      effectiveSince: configuration(state).mercadolivre.effectiveSince,
    },
  };
}

export async function getAffiliateSettingsOp() {
  try {
    const operator = await requireAdminOperator("editor");
    const state = await readAffiliateRuntime();
    const config = configuration(state);
    return {
      ok: true as const,
      providers: statusView(state),
      settings: operator.canManageSettings
        ? {
            shopee: {
              enabled: config.shopee.enabled,
              appId: config.shopee.appId,
              hasSecret: Boolean(config.shopee.secret),
              subIds: config.shopee.subIds,
            },
            mercadolivre: config.mercadolivre,
            mercadoServerApproval:
              (process.env.PESCAOFERTA_MERCADOLIVRE_AUTO_APPROVED ??
                process.env.TOLISO_MERCADOLIVRE_AUTO_APPROVED) === "true",
          }
        : null,
    };
  } catch (error) {
    return { ok: false as const, message: affiliateErrors[errorCode(error)] };
  }
}

function errorCode(error: unknown): AffiliateErrorCode {
  if (error instanceof AffiliateFailure) return error.code;
  if (error instanceof AdminAuthError) return "unauthorized";
  return "storage";
}

export async function saveAffiliateSettingsOp(input: AffiliateSettingsInput) {
  try {
    const operator = await requireAdminOperator("owner");
    const { provider } = input;
    const secret =
      input.provider === "shopee" && input.secret && !input.removeCredentials
        ? await encryptSecret(input.secret, getLocalAiSecretsKeyPath())
        : undefined;
    const reference =
      input.provider === "mercadolivre" ? parseAffiliateUrl(input.officialReference) : null;
    if (
      input.provider === "mercadolivre" &&
      input.officialReference &&
      (!reference ||
        detectAffiliateProvider(reference) !== "mercadolivre" ||
        !(
          isAffiliateShortUrl("mercadolivre", reference) ||
          isAffiliateProductUrl("mercadolivre", reference)
        ))
    )
      return {
        ok: false as const,
        message: "Informe um link oficial de produto do Mercado Livre.",
      };
    const id = randomUUID();
    await updateAffiliateRuntime((state) => {
      const old = configuration(state);
      if (input.provider === "shopee") {
        state.shopee = {
          id,
          enabled: input.enabled && !input.removeCredentials,
          appId: input.removeCredentials ? "" : input.appId,
          secret:
            input.removeCredentials || input.appId !== old.shopee.appId
              ? (secret ?? null)
              : (secret ?? old.shopee.secret),
          subIds: input.subIds,
        };
        if (state.shopee.enabled && (!state.shopee.appId || !state.shopee.secret)) {
          throw new AffiliateFailure("not_configured");
        }
        const changed = Boolean(
          secret ||
          input.removeCredentials ||
          input.appId !== old.shopee.appId ||
          hashPayload(input.subIds) !== hashPayload(old.shopee.subIds),
        );
        if (changed && state.health?.shopee) state.health.shopee = {};
      } else {
        const changed =
          input.profile !== old.mercadolivre.profile ||
          input.mattWord !== old.mercadolivre.mattWord ||
          input.mattTool !== old.mercadolivre.mattTool;
        if (
          input.approved &&
          (changed ||
            !reference ||
            !input.evidence ||
            !mercadoApproved({ ...old.mercadolivre, approved: true }))
        ) {
          throw new AffiliateFailure("pending_validation");
        }
        state.mercadolivre = {
          id,
          enabled: input.enabled,
          profile: input.profile,
          mattWord: input.mattWord,
          mattTool: input.mattTool,
          effectiveSince:
            changed || !old.mercadolivre.effectiveSince
              ? new Date().toISOString()
              : old.mercadolivre.effectiveSince,
          officialReference: input.officialReference,
          evidence: input.evidence,
          approved: input.approved,
        };
        if (changed && state.health?.mercadolivre) state.health.mercadolivre = {};
      }
      state.audit = [
        ...(state.audit ?? []).slice(-199),
        {
          actor: operator.userId ?? "unknown",
          at: new Date().toISOString(),
          provider,
          action:
            input.provider === "shopee" && input.removeCredentials
              ? "credentials_removed"
              : "configuration_updated",
        },
      ];
    });
    return { ok: true as const };
  } catch (error) {
    return { ok: false as const, message: affiliateErrors[errorCode(error)] };
  }
}

function validateRequest(input: AffiliateRequest, stores: readonly AdminStoreRecord[]) {
  const original = parseAffiliateUrl(input.originalUrl);
  if (!original) throw new AffiliateFailure("invalid_url");
  const provider = detectAffiliateProvider(original);
  const store = stores.find((entry) => entry.id === input.storeId && entry.active);
  if (
    !provider ||
    ((input.purpose === "offer" || input.storeId) && providerForStore(store) !== provider)
  ) {
    throw new AffiliateFailure("wrong_marketplace");
  }
  if (input.purpose === "connection" && provider !== "shopee")
    throw new AffiliateFailure("wrong_marketplace");
  if (input.purpose === "preview" && provider !== "mercadolivre")
    throw new AffiliateFailure("wrong_marketplace");
  return { original, provider };
}

type Success = Extract<AffiliateLinkResult, { success: true }>;

function reserveQuota(state: AffiliateRuntime, provider: AffiliateProviderId) {
  const now = Date.now();
  state.quota ??= {};
  let quota = state.quota[provider];
  if (!quota || quota.until <= now) {
    quota = { until: now + 60_000, count: 0 };
    state.quota[provider] = quota;
  }
  if (quota.count >= 5) throw new AffiliateFailure("rate_limited");
  quota.count++;
}

async function generate(
  input: AffiliateRequest,
  stores: readonly AdminStoreRecord[],
): Promise<Success> {
  const { original, provider } = validateRequest(input, stores);
  const snapshot = await readAffiliateRuntime();
  const configs = configuration(snapshot);
  const config = configs[provider];
  const status = capability(snapshot, provider);
  if (status === "not_configured") throw new AffiliateFailure(status);
  if (input.purpose === "offer" && status !== "active") throw new AffiliateFailure(status);
  if (input.purpose === "preview" && status === "disabled") throw new AffiliateFailure(status);

  const cachePurpose = provider === "shopee" ? "shopee_link" : input.purpose;
  const key = hashPayload([provider, config.id, cachePurpose, original.href]);
  const lease = randomUUID();
  const reservation = await updateAffiliateRuntime((state) => {
    if (configuration(state)[provider].id !== config.id)
      throw new AffiliateFailure("configuration_changed");
    const now = Date.now();
    state.cache ??= {};
    for (const [id, entry] of Object.entries(state.cache)) {
      if (entry.expires <= now) delete state.cache[id];
    }
    const previous = state.cache[key];
    if (previous && !previous.result) throw new AffiliateFailure("in_progress");
    if (previous?.result && !input.refresh) return previous.result;
    reserveQuota(state, provider);
    state.cache[key] = { lease, expires: now + 30_000 };
    return null;
  });
  if (reservation) return reservation;

  let outcome: AffiliateLinkResult;
  try {
    const resolved = await resolveAffiliateProductUrl(provider, original);
    if (hasAffiliateTracking(provider, resolved) && input.purpose !== "preview") {
      throw new AffiliateFailure("tracked_source");
    }
    let affiliateUrl: string;
    if (provider === "shopee") {
      const secret = await decryptSecret(configs.shopee.secret, getLocalAiSecretsKeyPath());
      if (!secret) throw new AffiliateFailure("not_configured");
      affiliateUrl = await affiliateProviderRegistry.shopee.generate(resolved, {
        ...configs.shopee,
        secret,
      });
    } else {
      affiliateUrl = affiliateProviderRegistry.mercadolivre.generate(
        resolved,
        configs.mercadolivre,
      );
    }
    outcome = {
      success: true,
      provider,
      originalUrl: input.originalUrl,
      resolvedUrl: resolved.href,
      affiliateUrl,
      generatedAt: new Date().toISOString(),
      configurationId: config.id,
      generationMethod: affiliateProviders[provider].method,
      generationStatus: input.purpose === "preview" ? "experimental" : "generated",
      validationStatus:
        provider === "shopee"
          ? "provider_response"
          : input.purpose === "preview"
            ? "syntax_only"
            : "commercially_reviewed",
    };
  } catch (error) {
    outcome = { success: false, errorCode: errorCode(error) };
  }
  const result = outcome;
  await updateAffiliateRuntime((state) => {
    if (configuration(state)[provider].id !== config.id || state.cache?.[key]?.lease !== lease) {
      throw new AffiliateFailure("configuration_changed");
    }
    const cache = state.cache!;
    if (result.success) {
      cache[key] = { lease, expires: Date.now() + 86_400_000, result };
      const completed = Object.keys(cache).filter((id) => cache[id].result);
      for (const id of completed.slice(0, Math.max(0, completed.length - 100))) delete cache[id];
    } else {
      delete cache[key];
    }
    state.health ??= {};
    const health = (state.health[provider] ??= {});
    if (input.purpose === "connection") health.lastTestAttempt = new Date().toISOString();
    if (result.success) {
      delete health.lastError;
      health.lastGenerated = result.generatedAt;
      if (input.purpose === "connection") health.lastTest = result.generatedAt;
    } else {
      health.lastError = result.errorCode;
    }
  });
  if (!result.success) throw new AffiliateFailure(result.errorCode);
  return result;
}

export async function generateAffiliateLinkOp(
  input: AffiliateRequest,
): Promise<AffiliateLinkResult> {
  try {
    const storeScoped = Boolean(input.storeId) && input.purpose !== "connection";
    await requireAdminOperator(input.purpose === "offer" || storeScoped ? "editor" : "owner");
    const stores =
      storeScoped || input.purpose === "offer" ? (await readOperationsState()).stores : [];
    return await generate(input, stores);
  } catch (error) {
    return { success: false, errorCode: errorCode(error) };
  }
}

function binding(
  payload: OfferDraftPayload,
  provider: AffiliateProviderId,
  configurationId: string,
  generatedAt: string,
) {
  return hashPayload([
    payload.storeId,
    payload.destinationUrl,
    getAffiliateOriginalUrl(payload),
    payload.affiliateUrl,
    provider,
    configurationId,
    generatedAt,
  ]);
}

export async function assertAffiliateProof(payload: OfferDraftPayload) {
  const info = payload.affiliateGeneration;
  if (
    !info?.proof ||
    !payload.affiliateUrl ||
    (await decryptSecret(info.proof, getLocalAiSecretsKeyPath())) !==
      binding(payload, info.provider, info.configurationId, info.generatedAt)
  ) {
    throw new AffiliateFailure("configuration_changed");
  }
  return info;
}

export async function sealAffiliateLink(
  payload: OfferDraftPayload,
  provider: AffiliateProviderId,
  affiliateUrl: string,
  configurationId: string,
  generatedAt: string,
): Promise<Partial<OfferDraftPayload>> {
  const proof = await encryptSecret(
    binding({ ...payload, affiliateUrl }, provider, configurationId, generatedAt),
    getLocalAiSecretsKeyPath(),
  );
  return { affiliateUrl, affiliateGeneration: { provider, configurationId, generatedAt, proof } };
}

export async function requireActiveMercadoConfig() {
  const state = await readAffiliateRuntime();
  if (capability(state, "mercadolivre") !== "active") {
    throw new AffiliateFailure("pending_validation");
  }
  return configuration(state).mercadolivre;
}

export async function verifyAffiliatePublication(payload: OfferDraftPayload) {
  if (payload.affiliateMode !== "automatic") return;
  const info = await assertAffiliateProof(payload);
  const state = await readAffiliateRuntime();
  if (
    (info.provider === "shopee" && configuration(state).shopee.id !== info.configurationId) ||
    capability(state, info.provider) !== "active"
  ) {
    throw new AffiliateFailure("configuration_changed");
  }
}

export async function prepareAffiliateDraft(
  previous: OfferDraftPayload | undefined,
  next: OfferDraftPayload,
  stores: readonly AdminStoreRecord[],
  saveWithoutGeneration: boolean,
): Promise<Partial<OfferDraftPayload>> {
  const inputUrl = getAffiliateOriginalUrl(next);
  const mode =
    next.affiliateMode ??
    (next.affiliateUrl && next.affiliateUrl !== previous?.affiliateUrl ? "manual" : undefined);
  const originChanged = Boolean(
    previous &&
    (previous.storeId !== next.storeId ||
      previous.destinationUrl !== next.destinationUrl ||
      getAffiliateOriginalUrl(previous) !== inputUrl),
  );
  const store = stores.find((entry) => entry.id === next.storeId && entry.active);
  const provider = providerForStore(store);
  const original = parseAffiliateUrl(inputUrl);
  const fail = (code: AffiliateErrorCode) => {
    throw new AffiliateFailure(code);
  };

  if ((mode || originChanged) && inputUrl && !original) fail("invalid_url");
  if (
    (mode || originChanged) &&
    original &&
    store &&
    !matchesStoreUrl(original.href, store.domains) &&
    (!provider || detectAffiliateProvider(original) !== provider)
  ) {
    fail("wrong_marketplace");
  }
  // Existing capture/import and offers can predate explicit monetization modes.
  if (!mode) {
    if (previous?.affiliateMode) fail("configuration_changed");
    return {
      ...(originChanged && previous?.affiliateUrl ? { affiliateMode: "manual" as const } : {}),
      affiliateGeneration: null,
      affiliateOriginalUrl: null,
      affiliateUrl:
        originChanged && previous?.affiliateUrl === next.affiliateUrl ? "" : next.affiliateUrl,
    };
  }
  if (
    provider &&
    original &&
    !isAffiliateShortUrl(provider, original) &&
    !isAffiliateProductUrl(provider, original)
  ) {
    fail("not_product");
  }
  if (provider && original && hasAffiliateTracking(provider, original)) fail("tracked_source");
  const normalized: Partial<OfferDraftPayload> = { affiliateOriginalUrl: null };
  if (provider && original && isAffiliateShortUrl(provider, original) && mode !== "automatic") {
    const previousResolved =
      previous?.affiliateOriginalUrl === inputUrl && !originChanged
        ? parseAffiliateUrl(previous.destinationUrl)
        : null;
    if (
      previousResolved &&
      isAffiliateProductUrl(provider, previousResolved) &&
      !hasAffiliateTracking(provider, previousResolved)
    ) {
      normalized.destinationUrl = previousResolved.href;
    } else {
      await updateAffiliateRuntime((state) => reserveQuota(state, provider));
      const resolved = await resolveAffiliateProductUrl(provider, original);
      if (hasAffiliateTracking(provider, resolved)) fail("tracked_source");
      normalized.destinationUrl = resolved.href;
    }
    normalized.affiliateOriginalUrl = inputUrl;
    if (next.sourceUrl === inputUrl) normalized.sourceUrl = normalized.destinationUrl;
  }
  if (mode === "none") return { ...normalized, affiliateUrl: "", affiliateGeneration: null };
  if (mode === "manual") {
    const value =
      originChanged && previous?.affiliateUrl === next.affiliateUrl ? "" : next.affiliateUrl;
    if (!value)
      return { ...normalized, affiliateMode: mode, affiliateUrl: "", affiliateGeneration: null };
    const manual = parseAffiliateUrl(value);
    if (
      !manual ||
      !store ||
      !matchesStoreUrl(value, [...store.domains, ...(store.affiliateDomains ?? [])])
    ) {
      fail("wrong_marketplace");
    }
    if (
      provider &&
      manual &&
      !isAffiliateShortUrl(provider, manual) &&
      (!isAffiliateProductUrl(provider, manual) || !hasAffiliateTracking(provider, manual))
    ) {
      fail("not_product");
    }
    if (provider === "mercadolivre" && manual && isAffiliateProductUrl(provider, manual)) {
      const state = await readAffiliateRuntime();
      const settings = configuration(state).mercadolivre;
      const keys = [...manual.searchParams.keys()].map((key) => key.toLowerCase());
      if (
        !mercadoApproved(settings) &&
        manual.href !== parseAffiliateUrl(settings.officialReference)?.href &&
        keys.includes("matt_word") &&
        keys.includes("matt_tool")
      )
        fail("pending_validation");
    }
    return { ...normalized, affiliateMode: mode, affiliateUrl: value, affiliateGeneration: null };
  }
  if (saveWithoutGeneration) {
    if (previous?.affiliateUrl && !originChanged) {
      if (provider === "mercadolivre") await assertAffiliateProof(previous);
      else await verifyAffiliatePublication(previous);
      return {
        affiliateUrl: previous.affiliateUrl,
        affiliateGeneration: previous.affiliateGeneration,
      };
    }
    return { affiliateUrl: "", affiliateGeneration: null };
  }
  if (
    !originChanged &&
    previous?.affiliateMode === "automatic" &&
    previous.affiliateUrl &&
    next.affiliateUrl === previous.affiliateUrl &&
    next.affiliateGeneration?.proof === previous.affiliateGeneration?.proof
  ) {
    try {
      if (provider === "mercadolivre") await assertAffiliateProof(previous);
      else await verifyAffiliatePublication(previous);
      return {
        affiliateUrl: previous.affiliateUrl,
        affiliateGeneration: previous.affiliateGeneration,
      };
    } catch (error) {
      if (!(error instanceof AffiliateFailure)) throw error;
    }
  }
  const result = await generate(
    { storeId: next.storeId, originalUrl: inputUrl, purpose: "offer" },
    stores,
  );
  if (original && isAffiliateShortUrl(result.provider, original)) {
    normalized.destinationUrl = result.resolvedUrl;
    normalized.affiliateOriginalUrl = inputUrl;
    if (next.sourceUrl === inputUrl) normalized.sourceUrl = result.resolvedUrl;
  }
  return {
    ...normalized,
    ...(await sealAffiliateLink(
      { ...next, ...normalized },
      result.provider,
      result.affiliateUrl,
      result.configurationId,
      result.generatedAt,
    )),
  };
}

export function affiliateValidationMessage(error: unknown): string | null {
  return error instanceof AffiliateFailure ? affiliateErrors[error.code] : null;
}
