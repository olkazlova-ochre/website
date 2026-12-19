import type { Locale } from "@/lib/i18n";
import { polishDeep } from "@/lib/native/typography";
import en, { type Dictionary } from "./en";
import ru from "./ru";
import ar from "./ar";

// Every dictionary passes through the native typography engine once, at load time.
const dictionaries: Record<Locale, Dictionary> = {
  en: polishDeep(en, "en"),
  ru: polishDeep(ru as Dictionary, "ru"),
  ar: polishDeep(ar as Dictionary, "ar"),
};

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}

export type { Dictionary };
