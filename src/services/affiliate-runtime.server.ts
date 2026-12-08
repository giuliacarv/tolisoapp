import { accountConfiguration } from "./account.server";
import { adminDatabaseClient } from "./admin-repository.server";
import {
  getLocalAdminRuntimePath,
  readOperationsState,
  mutateOperationsState,
} from "./admin-store.server";
import type {
  AffiliateErrorCode,
  AffiliateLinkResult,
  AffiliateProviderId,
} from "@/domain/admin/affiliates";

export interface AffiliateHealth {
  lastTest?: string;
  lastTestAttempt?: string;
  lastGenerated?: string;
  lastError?: AffiliateErrorCode;
}

export interface AffiliateRuntime {
  shopee?: {
    id: string;
    enabled: boolean;
    appId: string;
    secret: string | null;
    subIds: string[];
  };
  mercadolivre?: {
    id: string;
    enabled: boolean;
    profile: string;
    mattWord: string;
    mattTool: string;
    effectiveSince?: string | null;
    officialReference: string;
    evidence: string;
    approved: boolean;
  };
  audit?: { actor: string; at: string; provider: AffiliateProviderId; action: string }[];
  health?: Partial<Record<AffiliateProviderId, AffiliateHealth>>;
  quota?: Partial<Record<AffiliateProviderId, { until: number; count: number }>>;
  cache?: Record<
    string,
    {
      expires: number;
      lease: string;
      result?: Extract<AffiliateLinkResult, { success: true }>;
    }
  >;
}

function isRemoteAffiliateRuntime() {
  return getLocalAdminRuntimePath() === null && accountConfiguration().kind !== "missing";
}

async function loadRemote() {
  const query = await adminDatabaseClient()
    .from("admin_affiliate_runtime")
    .select("revision, data")
    .eq("singleton", true)
    .single();
  if (query.error) throw new Error("Affiliate storage unavailable");
  return { revision: Number(query.data.revision), data: query.data.data as AffiliateRuntime };
}

export async function readAffiliateRuntime(): Promise<AffiliateRuntime> {
  if (isRemoteAffiliateRuntime()) return (await loadRemote()).data;
  return (await readOperationsState()).affiliateRuntime ?? {};
}

export async function updateAffiliateRuntime<T>(
  mutate: (state: AffiliateRuntime) => T,
): Promise<T> {
  if (!isRemoteAffiliateRuntime()) {
    return mutateOperationsState((state) => mutate((state.affiliateRuntime ??= {})));
  }
  for (let attempt = 0; attempt < 8; attempt++) {
    const { revision, data } = await loadRemote();
    const result = mutate(data);
    const update = await adminDatabaseClient()
      .from("admin_affiliate_runtime")
      .update({ data, revision: revision + 1 })
      .eq("singleton", true)
      .eq("revision", revision)
      .select("revision")
      .maybeSingle();
    if (update.error) throw new Error("Affiliate storage unavailable");
    if (update.data) return result;
  }
  throw new Error("Affiliate storage contention");
}
