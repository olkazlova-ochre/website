import Link from "next/link";
import { adminRpc as rpc } from "@/lib/server/admin";
import { H1, PriorityBadge, STATUSES, statusLabel, fmtDate } from "@/components/admin";

type Lead = { id: string; created_at: string; name: string; email: string; company: string; country: string; preferred_language: string; services: string[]; budget_range: string; source: string; origin: string; score: number; priority: string; status: string };

export default async function Leads({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const f = { q: sp.q || "", status: sp.status || "", priority: sp.priority || "", source: sp.source || "", origin: sp.origin || "", language: sp.language || "", sort: sp.sort || "created_at" };
  const leads = await rpc<Lead[]>("admin_list_leads", { f });
  const sel = "border border-ink/30 bg-white px-2 py-2 text-sm";
  return (
    <>
      <H1>Leads</H1>
      <form className="flex flex-wrap gap-2 mb-6" method="get">
        <input name="q" defaultValue={f.q} placeholder="Search name, email, company, text" className={`${sel} w-64`} />
        <select name="status" defaultValue={f.status} className={sel}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</select>
        <select name="priority" defaultValue={f.priority} className={sel}><option value="">All priorities</option><option value="high">High</option><option value="qualified">Qualified</option><option value="potential">Potential</option><option value="low">Low</option></select>
        <select name="source" defaultValue={f.source} className={sel}><option value="">All sources</option>{["organic_search", "direct", "linkedin", "instagram", "referral", "campaign", "advertising", "social", "telegram", "other"].map((s) => <option key={s}>{s}</option>)}</select>
        <select name="origin" defaultValue={f.origin} className={sel}><option value="">All channels</option>{["inquiry", "consultation", "lead_magnet", "audit", "telegram"].map((s) => <option key={s}>{s}</option>)}</select>
        <select name="language" defaultValue={f.language} className={sel}><option value="">All languages</option><option value="en">EN</option><option value="ru">RU</option><option value="ar">AR</option></select>
        <select name="sort" defaultValue={f.sort} className={sel}><option value="created_at">Newest</option><option value="score">Highest score</option><option value="last_activity_at">Recent activity</option><option value="name">Name</option></select>
        <button className="bg-ink text-paper px-4 text-sm">Apply</button>
        <Link href="/admin/leads" className="px-2 py-2 text-sm underline">Reset</Link>
      </form>
      <p className="text-sm text-muted mb-3">{leads.length} lead(s)</p>
      <div className="overflow-x-auto bg-white border border-line">
        <table className="w-full text-sm">
          <thead className="text-start text-xs uppercase tracking-wider text-muted border-b border-line">
            <tr>{["Received", "Name", "Company", "Services", "Budget", "Source", "Score", "Status"].map((h) => <th key={h} className="text-start p-3 font-normal">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {leads.map((l) => (
              <tr key={l.id} className="hover:bg-paper">
                <td className="p-3 whitespace-nowrap">{fmtDate(l.created_at)}</td>
                <td className="p-3"><Link href={`/admin/leads/${l.id}`} className="underline font-medium">{l.name || "—"}</Link><div className="text-xs text-muted">{l.email} · {l.preferred_language.toUpperCase()} · {l.origin}</div></td>
                <td className="p-3">{l.company || "—"}<div className="text-xs text-muted">{l.country}</div></td>
                <td className="p-3 text-xs">{l.services.join(", ") || "—"}</td>
                <td className="p-3 text-xs">{l.budget_range || "—"}</td>
                <td className="p-3 text-xs">{l.source}</td>
                <td className="p-3"><span className="font-semibold">{l.score}</span> <PriorityBadge p={l.priority} /></td>
                <td className="p-3 text-xs">{statusLabel(l.status)}</td>
              </tr>
            ))}
            {!leads.length && <tr><td colSpan={8} className="p-6 text-center text-muted">No leads match these filters.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
