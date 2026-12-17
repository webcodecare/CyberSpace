import type { Locale } from "./i18n";

const INTL: Record<Locale, string> = { az: "az-AZ", en: "en-US", ru: "ru-RU" };

/**
 * The one price formatter for the whole app: always two decimals, e.g. "$1,499.99", "$250.00".
 * Accepts the decimal strings the API returns. Returns null when there is no price, so callers
 * decide what to show instead ("Price on Request") and a missing price never renders as 0.
 */
export function formatPrice(
  value: number | string | null | undefined,
  currency: string | null | undefined,
  lang: Locale = "en",
): string | null {
  if (value === null || value === undefined || (typeof value === "string" && !value.trim()))
    return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  const digits = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  if (currency) {
    try {
      return new Intl.NumberFormat(INTL[lang], {
        ...digits,
        style: "currency",
        currency,
        currencyDisplay: "narrowSymbol",
      }).format(n);
    } catch {
      // Not a valid ISO 4217 code: fall through and print it after the number.
    }
  }
  const num = new Intl.NumberFormat(INTL[lang], digits).format(n);
  return currency ? `${num} ${currency}` : num;
}

export function formatDate(iso: string, lang: Locale) {
  return new Intl.DateTimeFormat(INTL[lang], { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(iso),
  );
}

export function formatDay(iso: string, lang: Locale) {
  return new Intl.DateTimeFormat(INTL[lang], { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(iso),
  );
}

export function stripTags(html: string) {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
