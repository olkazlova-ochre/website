import type { Locale } from "@/lib/i18n";

/**
 * Market-native formatting. Each language version uses the conventions its readers expect:
 * - English: international business English (British spelling), "19 December 2026".
 * - Russian: "19 декабря 2026 г.", thin-space thousands.
 * - Arabic: Gulf business convention, Arabic month names with Western digits (as used by
 *   most corporate and government sites in the UAE and Saudi Arabia), right-to-left layout.
 */
export const intlLocale: Record<Locale, string> = {
  en: "en-GB",
  ru: "ru-RU",
  ar: "ar-AE-u-nu-latn",
};

export function formatDate(locale: Locale, value: string | Date, style: "long" | "medium" = "long"): string {
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(intlLocale[locale], { dateStyle: style, timeZone: "UTC" }).format(d);
}

export function formatNumber(locale: Locale, n: number): string {
  return new Intl.NumberFormat(intlLocale[locale]).format(n);
}

/** "5 min read" / "5 минут чтения" / "5 دقائق للقراءة" with correct plural forms. */
export function readingTime(locale: Locale, minutes: number): string {
  const n = Math.max(1, Math.round(minutes));
  if (locale === "ru") {
    const rule = new Intl.PluralRules("ru-RU").select(n);
    const word = rule === "one" ? "минута" : rule === "few" ? "минуты" : "минут";
    return `${n}\u00A0${word} чтения`;
  }
  if (locale === "ar") {
    const rule = new Intl.PluralRules("ar").select(n);
    const word = rule === "one" ? "دقيقة" : rule === "two" ? "دقيقتان" : rule === "few" ? "دقائق" : "دقيقة";
    return rule === "two" ? `${word} للقراءة` : `${n} ${word} للقراءة`;
  }
  return `${n}\u00A0min read`;
}
