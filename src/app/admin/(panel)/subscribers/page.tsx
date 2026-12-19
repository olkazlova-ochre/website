import { adminRpc as rpc } from "@/lib/server/admin";
import { H1, fmtDate } from "@/components/admin";

type Sub = { id: string; email: string; language: string; status: string; source: string; created_at: string };

export default async function Subscribers() {
  const subs = await rpc<Sub[]>("admin_list", { p_table: "newsletter_subscribers", p_limit: 1000 });
  const active = subs.filter((s) => s.status === "subscribed").length;
  return (
    <>
      <H1>Newsletter subscribers</H1>
      <p className="text-sm text-muted mb-4">{active} active · Only people who explicitly opted in appear here. Each email includes an unsubscribe link.</p>
      <div className="bg-white border border-line overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs uppercase tracking-wider text-muted border-b border-line"><tr>{["Email", "Language", "Status", "Source", "Since"].map((h) => <th key={h} className="text-start p-3 font-normal">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {subs.map((s) => <tr key={s.id}><td className="p-3">{s.email}</td><td className="p-3">{s.language.toUpperCase()}</td><td className="p-3">{s.status}</td><td className="p-3">{s.source}</td><td className="p-3">{fmtDate(s.created_at)}</td></tr>)}
            {!subs.length && <tr><td colSpan={5} className="p-6 text-center text-muted">No subscribers yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
