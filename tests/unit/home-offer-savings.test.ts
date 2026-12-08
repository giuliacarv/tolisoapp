import { describe, expect, it } from "vitest";

import { getHomeOfferSavings } from "@/domain/products/price-label";

const offer = {
  originalPrice: 389.9,
  currentPrice: 289.9,
  discountPercentage: 26,
  verified: true,
};

describe("homepage offer savings", () => {
  it("shows consistent savings in reais and rounded percentage", () => {
    expect(getHomeOfferSavings(offer)).toEqual({ amount: 100, percentage: 26 });
  });

  it("does not advertise unverified or symbolic savings", () => {
    expect(getHomeOfferSavings({ ...offer, verified: false })).toBeNull();
    expect(getHomeOfferSavings({ ...offer, symbolicFallback: true })).toBeNull();
  });

  it("omits invalid reference prices and inconsistent discounts", () => {
    expect(getHomeOfferSavings({ ...offer, originalPrice: 289.9 })).toBeNull();
    expect(getHomeOfferSavings({ ...offer, originalPrice: NaN })).toBeNull();
    expect(getHomeOfferSavings({ ...offer, currentPrice: 0 })).toBeNull();
    expect(getHomeOfferSavings({ ...offer, discountPercentage: 40 })).toBeNull();
    expect(getHomeOfferSavings({ ...offer, priceMode: "free" })).toBeNull();
  });
});
