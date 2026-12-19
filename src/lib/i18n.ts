export const locales = ["en", "ru", "ar"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";
export const LOCALE_COOKIE = "OCHRE_LOCALE";

export const localeNames: Record<Locale, string> = { en: "English", ru: "Русский", ar: "العربية" };
export const localeShort: Record<Locale, string> = { en: "EN", ru: "RU", ar: "AR" };
export const ogLocale: Record<Locale, string> = { en: "en_US", ru: "ru_RU", ar: "ar_AE" };

export function hasLocale(value: string | undefined | null): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}

export function dirOf(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

/** Replace the locale prefix of a path: /en/services -> /ru/services */
export function swapLocale(pathname: string, target: Locale): string {
  const parts = pathname.split("/");
  if (hasLocale(parts[1])) parts[1] = target;
  else parts.splice(1, 0, target);
  const out = parts.join("/");
  return out === `/${target}/` ? `/${target}` : out;
}

export function siteUrl(): string {
  const env = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  return (env || "https://ochre.it.com").replace(/\/$/, "");
}

/** hreflang alternates for a locale-less path such as "/services". */
export function alternates(locale: Locale, path: string) {
  const clean = path === "/" ? "" : path;
  const languages: Record<string, string> = {};
  for (const l of locales) languages[l] = `${siteUrl()}/${l}${clean}`;
  languages["x-default"] = `${siteUrl()}/${defaultLocale}${clean}`;
  return { canonical: `${siteUrl()}/${locale}${clean}`, languages };
}
