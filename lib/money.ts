import { region } from "./region";

export function formatMoney(cents: number): string {
  const value = cents / 100;
  return new Intl.NumberFormat(region.locale, {
    style: "currency",
    currency: region.currency,
    maximumFractionDigits: 0,
  }).format(value);
}