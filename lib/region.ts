export const region = {
  id: "global",
  name: "Global",
  currency: "USD",
  locale: "en-US",
  sampleNotice: "Prices are sample data for demo shops, not live retailer quotes.",
} as const;

export type Region = typeof region;
