import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { alternates, hasLocale, ogLocale, siteUrl, type Locale } from "@/lib/i18n";
import { getDictionary, type Dictionary } from "@/lib/dictionaries";

export async function resolve(params: Promise<{ lang: string }>): Promise<{ locale: Locale; dict: Dictionary }> {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return { locale: lang, dict: getDictionary(lang) };
}

/** Page metadata with per-language title, description, canonical URL and hreflang alternates. */
export async function meta(
  params: Promise<{ lang: string }>,
  path: string,
  pick: (d: Dictionary) => { title: string; description?: string },
  opts: { rss?: boolean; absoluteTitle?: boolean } = {},
): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const d = getDictionary(lang);
  const m = pick(d);
  const description = m.description || d.meta.description;
  const alt = alternates(lang, path);
  return {
    title: opts.absoluteTitle ? { absolute: m.title } : m.title,
    description,
    alternates: opts.rss ? { ...alt, types: { "application/rss+xml": `${siteUrl()}/${lang}/blog/rss.xml` } } : alt,
    openGraph: { title: m.title, description, url: alt.canonical, locale: ogLocale[lang], siteName: "OCHRE", type: "website" },
  };
}
