import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { alternates, hasLocale, type Locale } from "@/lib/i18n";
import { getDictionary, type Dictionary } from "@/lib/dictionaries";

export async function resolve(params: Promise<{ lang: string }>): Promise<{ locale: Locale; dict: Dictionary }> {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return { locale: lang, dict: getDictionary(lang) };
}

export async function meta(params: Promise<{ lang: string }>, path: string, pick: (d: Dictionary) => { title: string; description?: string }): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const d = getDictionary(lang);
  const m = pick(d);
  return { title: m.title, description: m.description || d.meta.description, alternates: alternates(lang, path), openGraph: { title: m.title, description: m.description || d.meta.description } };
}
