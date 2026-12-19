import Link from "next/link";
import { adminRpc as rpc } from "@/lib/server/admin";
import { Bars, H1, Stat, PriorityBadge, fmtDate } from "@/components/admin";

type Overview = { total: number; new: number; last7: number; qualified: number; high_priority: number; won: number; lost: number; won_value: number; pipeline_value: number; follow_ups_due: number; subscribers: number; by_status: Record<string, number>; by_source: Record<string, number>; by_origin: Record<string, number>; by_language: Record<string, number>; events_30d: Record<string, number>; errors_7d: number };
type Lead = { id: string; name: string; email: string; company: string; score: number; priority: string; status: string; created_at: string; next_follow_up_at: string | null };

export default async function Overview() {
  const [o, priority] = await Promise.all([
    rpc<Overview>("admin_overview"),
    rpc<Lead[]>("admin_list_leads", { f: { sort: "score" } }),
  ]);
  const closed = o.won + o.lost;
  const winRate = closed ? Math.round((o.won / closed) * 100) : null;
  const starts = o.events_30d.form_start || 0;
  const completes = o.events_30d.form_complete || 0;
  const hot = priority.filter((l) => l.priority === "high" && !["WON", "LOST"].includes(l.status)).slice(0, 8);
  const due = priority.filter((l) => l.next_follow_up_at && new Date(l.next_follow_up_at) <= new Date() && !["WON", "LOST"].includes(l.status));
  const money = (n: number) => (n ? `$${Number(n).toLocaleString("en-US")}` : "—");
  return (
    <>
      <H1>Overview</H1>
      {o.errors_7d > 0 && <p className="mb-6 border-s-4 border-red-800 bg-white p-4 text-sm">{o.errors_7d} automation error(s) in the last 7 days. <Link className="underline" href="/admin/logs">See logs</Link></p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total leads" value={o.total} hint={`${o.last7} in the last 7 days`} />
        <Stat label="New (not yet contacted)" value={o.new} />
        <Stat label="Active opportunities" value={o.qualified} hint="Qualified → negotiation" />
        <Stat label="High priority, open" value={o.high_priority} />
        <Stat label="Won projects" value={o.won} hint={winRate !== null ? `${winRate}% win rate` : undefined} />
        <Stat label="Lost" value={o.lost} />
        <Stat label="Pipeline value" value={money(o.pipeline_value)} hint="Only where a value was entered" />
        <Stat label="Won value" value={money(o.won_value)} />
        <Stat label="Form conversion (30d)" value={starts ? `${Math.round((completes / starts) * 100)}%` : "—"} hint={`${completes} of ${starts} started inquiries`} />
        <Stat label="Follow-ups due" value={o.follow_ups_due} />
        <Stat label="Newsletter subscribers" value={o.subscribers} />
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <section className="bg-white border border-line p-6">
          <h2 className="font-semibold mb-4">Priority leads</h2>
          {hot.length ? (
            <ul className="divide-y divide-line">
              {hot.map((l) => <li key={l.id} className="py-3 flex justify-between gap-4 text-sm"><Link href={`/admin/leads/${l.id}`} className="underline">{l.name || l.email}</Link><span>{l.score} · {l.status}</span></li>)}
            </ul>
          ) : <p className="text-sm text-muted">No open high-priority leads.</p>}
          {due.length > 0 && (
            <>
              <h3 className="font-semibold mt-6 mb-2">Follow-ups due</h3>
              <ul className="divide-y divide-line">{due.map((l) => <li key={l.id} className="py-2 text-sm flex justify-between"><Link href={`/admin/leads/${l.id}`} className="underline">{l.name || l.email}</Link><span className="text-muted">{fmtDate(l.next_follow_up_at)}</span></li>)}</ul>
            </>
          )}
        </section>
        <section className="bg-white border border-line p-6"><h2 className="font-semibold mb-4">Pipeline by status</h2><Bars data={o.by_status} /></section>
        <section className="bg-white border border-line p-6"><h2 className="font-semibold mb-4">Lead sources</h2><Bars data={o.by_source} /></section>
        <section className="bg-white border border-line p-6"><h2 className="font-semibold mb-4">Capture channel</h2><Bars data={o.by_origin} /><h2 className="font-semibold mt-6 mb-4">Language</h2><Bars data={o.by_language} /></section>
      </div>
      <p className="mt-8 text-xs text-muted">Lead scores are internal prioritisation indicators, not objective assessments of a person&apos;s value. Legend: <PriorityBadge p="high" /> 80–100 · <PriorityBadge p="qualified" /> 60–79 · <PriorityBadge p="potential" /> 40–59 · <PriorityBadge p="low" /> 0–39 (thresholds editable in settings).</p>
    </>
  );
}
