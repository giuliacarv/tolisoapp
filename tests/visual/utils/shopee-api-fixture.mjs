// Vite resolves this module only for the isolated Playwright development server.
export function requestShopeeApi(input, init) {
  if (String(input) !== "https://open-api.affiliate.shopee.com.br/graphql") {
    throw new Error("Unexpected target in Shopee fixture");
  }
  const payload = JSON.parse(String(init?.body));
  const origin = payload.variables?.input?.originUrl;
  if (/^https:\/\/shopee\.com\.br\/product\/(7101|7201)\/9101$/.test(origin)) {
    return Promise.resolve(
      Response.json({
        data: { generateShortLink: { shortLink: "https://s.shopee.com.br/fixture9101" } },
      }),
    );
  }
  if (/^https:\/\/shopee\.com\.br\/product\/(7101|7201)\/9102$/.test(origin)) {
    return Promise.resolve(
      Response.json({ errors: [{ extensions: { code: 10020 }, message: "Fixture rejection" }] }),
    );
  }
  throw new Error("Unexpected product in Shopee fixture");
}
