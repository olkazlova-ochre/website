import { adminRpc as rpc } from "@/lib/server/admin";
import { H1, fmtDate } from "@/components/admin";
import { setPostStatus } from "../../actions";

type P = { id: string; group_id: string; lang: string; slug: string; title: string; pillar: string; status: string; source: string; published_at: string };

export default async function BlogAdmin() {
  const posts = await rpc<P[]>("admin_posts", {});
  const groups = new Map<string, P[]>();
  for (const p of posts) groups.set(p.group_id, [...(groups.get(p.group_id) || []), p]);
  const list = [...groups.values()].sort((a, b) => b[0].published_at.localeCompare(a[0].published_at));
  return (
    <>
      <H1>Blog</H1>
      <p className="text-sm text-muted mb-4">
        {list.length} articles, each in English, Russian and Arabic. A new article is written and published automatically every morning.
        Hiding an article removes all three language versions from the website within about ten minutes.
      </p>
      <div className="bg-white border border-line overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs uppercase tracking-wider text-muted border-b border-line">
            <tr>{["Article", "Topic", "Published", "By", "Status", ""].map((h) => <th key={h} className="text-start p-3 font-normal">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.map((g) => {
              const en = g.find((p) => p.lang === "en") || g[0];
              return (
                <tr key={en.group_id}>
                  <td className="p-3">
                    <div className="font-medium">{en.title}</div>
                    <div className="mt-1 flex gap-3 text-xs">
                      {g.sort((a, b) => a.lang.localeCompare(b.lang)).map((p) => (
                        <a key={p.id} href={`/${p.lang}/blog/${p.slug}`} target="_blank" className="underline">{p.lang.toUpperCase()} ↗</a>
                      ))}
                    </div>
                  </td>
                  <td className="p-3">{en.pillar}</td>
                  <td className="p-3 whitespace-nowrap">{fmtDate(en.published_at)}</td>
                  <td className="p-3">{en.source === "bot" ? "Daily bot" : "Studio"}</td>
                  <td className="p-3">{en.status}</td>
                  <td className="p-3">
                    <form action={setPostStatus}>
                      <input type="hidden" name="group" value={en.group_id} />
                      <input type="hidden" name="status" value={en.status === "published" ? "hidden" : "published"} />
                      <button className="text-xs underline">{en.status === "published" ? "Hide" : "Publish"}</button>
                    </form>
                  </td>
                </tr>
              );
            })}
            {!list.length && <tr><td colSpan={6} className="p-6 text-center text-muted">No articles yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
