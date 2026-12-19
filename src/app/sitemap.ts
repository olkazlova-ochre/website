import type { MetadataRoute } from "next";
import { locales, siteUrl } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionaries";

export default function sitemap(): MetadataRoute.Sitemap {
  const d = getDictionary("en");
  const paths = [
    "", "/studio", "/services", "/work", "/insights", "/resources", "/audit", "/contact", "/start", "/consultation", "/faq", "/privacy",
    ...d.services.items.map((s) => `/services/${s.slug}`),
    ...d.insights.articles.map((a) => `/insights/${a.slug}`),
    ...d.resources.items.map((r) => `/resources/${r.slug}`),
  ];
  const base = siteUrl();
  return paths.flatMap((path) =>
    locales.map((l) => ({
      url: `${base}/${l}${path}`,
      changeFrequency: "monthly" as const,
      priority: path === "" ? 1 : path === "/start" || path.startsWith("/services") ? 0.8 : 0.6,
      alternates: { languages: { ...Object.fromEntries(locales.map((x) => [x, `${base}/${x}${path}`])), "x-default": `${base}/en${path}` } },
    })),
  );
}
