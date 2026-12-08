import {
  hasAffiliateTracking,
  isAffiliateProductUrl,
  parseAffiliateUrl,
} from "@/domain/admin/affiliates";
import {
  listMercadoAffiliateTargets,
  type MercadoAffiliateUpdate,
} from "@/domain/admin/affiliate-updates";
import { matchesStoreUrl } from "@/domain/catalog-links";
import { AdminAuthError, requireAdminOperator } from "./admin-auth.server";
import {
  appendAuditEvent,
  applyDraftUpdateInState,
  createDraftInState,
  mutateOperationsState,
} from "./admin-store.server";
import {
  affiliateValidationMessage,
  assertAffiliateProof,
  requireActiveMercadoConfig,
  sealAffiliateLink,
} from "./affiliate-engine.server";
import { AffiliateFailure, affiliateProviderRegistry } from "./affiliate-providers.server";

export async function prepareMercadoAffiliateUpdatesOp(input: MercadoAffiliateUpdate) {
  try {
    const operator = await requireAdminOperator("owner");
    const config = await requireActiveMercadoConfig();
    if (config.id !== input.expectedConfigurationId)
      throw new AffiliateFailure("configuration_changed");
    const ids = input.scope === "selected" ? new Set(input.ids) : null;
    const generatedAt = new Date().toISOString();
    const result = await mutateOperationsState(async (state) => {
      const targets = listMercadoAffiliateTargets(state).filter(
        (target) => !ids || ids.has(target.key),
      );
      const stores = new Map(state.stores.map((store) => [store.id, store]));
      let skipped = (ids?.size ?? targets.length) - targets.length;
      let unchanged = 0;
      let prepared = 0;
      for (const target of targets) {
        const current = target.draft?.payload ?? target.offer?.payload;
        if (!current) continue;
        const direct = parseAffiliateUrl(current.destinationUrl);
        if (
          !direct ||
          !isAffiliateProductUrl("mercadolivre", direct) ||
          hasAffiliateTracking("mercadolivre", direct) ||
          !matchesStoreUrl(direct.href, stores.get(current.storeId)?.domains ?? []) ||
          (target.draft &&
            target.offer &&
            target.draft.basePublicVersion !== target.offer.publicVersion)
        ) {
          skipped++;
          continue;
        }
        const affiliateUrl = affiliateProviderRegistry.mercadolivre.generate(direct, config);
        if (
          current.affiliateMode === "automatic" &&
          current.affiliateUrl === affiliateUrl &&
          current.affiliateGeneration?.configurationId === config.id
        ) {
          try {
            await assertAffiliateProof(current);
            unchanged++;
            continue;
          } catch (error) {
            if (!(error instanceof AffiliateFailure)) throw error;
          }
        }
        const affiliate = await sealAffiliateLink(
          current,
          "mercadolivre",
          affiliateUrl,
          config.id,
          generatedAt,
        );
        const payload = { ...affiliate, affiliateMode: "automatic" as const };
        if (target.draft) {
          const changed = applyDraftUpdateInState(state, operator, {
            id: target.draft.id,
            expectedVersion: target.draft.version,
            payload,
          });
          if (changed.kind !== "ok") {
            skipped++;
            continue;
          }
        } else if (target.offer) {
          createDraftInState(state, operator, {
            initialPayload: { ...current, ...payload },
            publicId: target.offer.id,
            basePublicVersion: target.offer.publicVersion,
            catalogProductId: target.offer.catalogProductId,
          });
        }
        prepared++;
      }
      if ((await requireActiveMercadoConfig()).id !== config.id)
        throw new AffiliateFailure("configuration_changed");
      if (prepared)
        appendAuditEvent(state, operator, {
          entityType: "settings",
          entityId: "mercadolivre",
          action: "affiliate_bulk_prepared",
          reason: "Atualização de afiliação preparada em rascunhos para revisão",
          diff: { prepared, skipped, unchanged, scope: input.scope },
        });
      return { prepared, skipped, unchanged };
    });
    return { ok: true as const, ...result };
  } catch (error) {
    const message =
      error instanceof AdminAuthError
        ? "Seu perfil não pode atualizar ofertas em lote."
        : (affiliateValidationMessage(error) ??
          "Não foi possível preparar a atualização de afiliação.");
    return { ok: false as const, message };
  }
}
