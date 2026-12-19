import type { Locale } from "@/lib/i18n";
import en, { type Dictionary } from "./en";
import ru from "./ru";
import ar from "./ar";

const dictionaries: Record<Locale, Dictionary> = { en, ru, ar };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}

export type { Dictionary };
