import { hasLocale, siteUrl } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionaries";
import { listPosts } from "@/lib/blog/data";

export const revalidate = 600;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET(_req: Request, ctx: { params: Promise<{ lang: string }> }) {
  const { lang } = await ctx.params;
  if (!hasLocale(lang)) return new Response("Not found", { status: 404 });
  const d = getDictionary(lang);
  const base = `${siteUrl()}/${lang}`;
  const posts = await listPosts(lang, 50);
  const items = posts
    .map((p) => `    <item>
      <title>${esc(p.title)}</title>
      <link>${base}/blog/${p.slug}</link>
      <guid isPermaLink="true">${base}/blog/${p.slug}</guid>
      <pubDate>${new Date(p.published_at).toUTCString()}</pubDate>
      <category>${esc(d.blog.pillars[p.pillar] || p.pillar)}</category>
      <description>${esc(p.description)}</description>
    </item>`)
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(`OCHRE — ${d.blog.title}`)}</title>
    <link>${base}/blog</link>
    <description>${esc(d.blog.lead)}</description>
    <language>${lang}</language>
    <atom:link href="${base}/blog/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
