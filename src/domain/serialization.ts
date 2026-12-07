/** Stable JSON for editorial snapshots and operation identity across JSONB/key ordering. */
export function stableStringify(input: unknown): string {
  return JSON.stringify(input, (_key: string, value: unknown) => {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)));
    }
    return value;
  });
}
