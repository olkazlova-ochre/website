import { siteUrl } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionaries";
import { listPosts } from "@/lib/blog/data";

export const revalidate = 3600;

/** A plain-text summary of the studio for AI assistants and answer engines (llmstxt.org). */
export async function GET() {
  const d = getDictionary("en");
  const base = siteUrl();
  const posts = await listPosts("en", 30);
  const lines = [
    "# OCHRE",
    "",
    `> ${d.meta.description}`,
    "",
    "OCHRE works in English, Russian and Arabic (native right-to-left design) with corporate teams, investors and funds, founders, NGOs and UN agencies.",
    "",
    "## Services",
    ...d.services.items.map((s) => `- [${s.name}](${base}/en/services/${s.slug}): ${s.short}`),
    "",
    "## Key pages",
    `- [About the studio](${base}/en/studio)`,
    `- [Start a project](${base}/en/start)`,
    `- [Book a consultation](${base}/en/consultation)`,
    `- [FAQ](${base}/en/faq)`,
    `- [Blog](${base}/en/blog)`,
    `- Russian version: ${base}/ru · Arabic version: ${base}/ar`,
    "",
    "## Recent articles",
    ...posts.map((p) => `- [${p.title}](${base}/en/blog/${p.slug}): ${p.description}`),
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
