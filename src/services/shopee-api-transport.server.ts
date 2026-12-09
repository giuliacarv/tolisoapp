export const requestShopeeApi: typeof fetch = (input, init) => {
  if (
    (process.env.PESCAOFERTA_PLAYWRIGHT_ISOLATED ?? process.env.TOLISO_PLAYWRIGHT_ISOLATED) ===
    "true"
  ) {
    throw new Error("Live Shopee transport is unavailable in the isolated browser runner.");
  }
  return fetch(input, init);
};
