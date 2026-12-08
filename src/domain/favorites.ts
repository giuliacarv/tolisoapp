export interface FavoriteStorageInput {
  authenticated: boolean;
  symbolicFallback: boolean;
}

export function mergeFavoriteIds(
  accountIds: readonly string[],
  localIds: readonly string[],
): string[] {
  return [...new Set([...localIds, ...accountIds])];
}

export function shouldStoreFavoriteLocally({
  authenticated,
  symbolicFallback,
}: FavoriteStorageInput): boolean {
  return !authenticated || symbolicFallback;
}
