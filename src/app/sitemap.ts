import type { MetadataRoute } from "next";
import { locales, siteUrl } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionaries";
import { postIndex } from "@/lib/blog/data";

export const revalidate = 600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const d = getDictionary("en");
  const base = siteUrl();
  const paths = [
    "", "/services", "/blog", "/studio", "/work", "/resources", "/audit", "/contact", "/start", "/consultation", "/faq", "/privacy",
    ...d.services.items.map((s) => `/services/${s.slug}`),
    ...d.resources.items.map((r) => `/resources/${r.slug}`),
  ];
  const priority = (path: string) => (path === "" ? 1 : path.startsWith("/services") || path === "/start" ? 0.9 : path === "/blog" ? 0.8 : 0.6);
  const pages: MetadataRoute.Sitemap = paths.flatMap((path) =>
    locales.map((l) => ({
      url: `${base}/${l}${path}`,
      changeFrequency: path === "/blog" ? ("daily" as const) : ("monthly" as const),
      priority: priority(path),
      alternates: { languages: { ...Object.fromEntries(locales.map((x) => [x, `${base}/${x}${path}`])), "x-default": `${base}/en${path}` } },
    })),
  );

  const posts = await postIndex();
  const groups = new Map<string, Record<string, string>>();
  for (const p of posts) groups.set(p.group_id, { ...(groups.get(p.group_id) || {}), [p.lang]: `${base}/${p.lang}/blog/${p.slug}` });
  const articles: MetadataRoute.Sitemap = posts.map((p) => {
    const langs = groups.get(p.group_id) || {};
    return {
      url: `${base}/${p.lang}/blog/${p.slug}`,
      lastModified: new Date(p.updated_at),
      changeFrequency: "monthly" as const,
      priority: 0.7,
      alternates: { languages: { ...langs, ...(langs.en ? { "x-default": langs.en } : {}) } },
    };
  });
  return [...pages, ...articles];
}
