import { useQuery } from "@tanstack/react-query";
import { adminKeys } from "@/hooks/use-admin-operations";
import { getAffiliateSettings } from "@/services/admin-service";

export const affiliateSettingsQueryKey = [...adminKeys.all, "affiliate-settings"] as const;

export const affiliateStatusLabels = {
  active: "Automação habilitada",
  pending_validation: "Homologação pendente",
  disabled: "Integração desabilitada",
  not_configured: "Integração sem configuração",
};

export function useAffiliateSettings(enabled = true) {
  return useQuery({
    queryKey: affiliateSettingsQueryKey,
    queryFn: () => getAffiliateSettings(),
    enabled,
  });
}
