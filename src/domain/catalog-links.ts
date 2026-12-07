export function isSafeHttpsUrl(value: string): boolean {
  for (const character of value) {
    const code = character.charCodeAt(0);
    if (code <= 32 || (code >= 127 && code <= 159)) return false;
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port;
  } catch {
    return false;
  }
}

export function matchesStoreUrl(value: string, domains: readonly string[]): boolean {
  if (!isSafeHttpsUrl(value)) return false;
  const host = new URL(value).hostname.toLowerCase();
  return domains.some(
    (domain) => host === domain.toLowerCase() || host.endsWith(`.${domain.toLowerCase()}`),
  );
}

export function validatePublicCatalogLinks(
  row: { source_url: string; destination_url: string; affiliate_url?: string | null },
  store: { external_url: string | null; allowed_domains?: string[]; affiliate_domains?: string[] },
) {
  const domains = store.allowed_domains?.length
    ? store.allowed_domains
    : store.external_url
      ? [new URL(store.external_url).hostname]
      : [];
  if (
    !matchesStoreUrl(row.source_url, domains) ||
    !matchesStoreUrl(row.destination_url, domains) ||
    (row.affiliate_url &&
      !matchesStoreUrl(row.affiliate_url, [...domains, ...(store.affiliate_domains ?? [])]))
  ) {
    throw new Error("O catálogo contém links incompatíveis com os domínios aprovados da loja.");
  }
}
