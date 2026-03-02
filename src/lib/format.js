import { CURRENCY, CURRENCY_LOCALE } from "./constants.js";

export function formatMoney(amount) {
  const n = Number(amount || 0);
  return new Intl.NumberFormat(CURRENCY_LOCALE, {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 0,
  }).format(n);
}

export function toISODate(d = new Date()) {
  // yyyy-mm-dd
  return new Date(d).toISOString().slice(0, 10);
}

export function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(CURRENCY_LOCALE, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}
