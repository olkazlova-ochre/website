import Link from "next/link";
import { notFound } from "next/navigation";
import { adminRpc as rpc } from "@/lib/server/admin";
import { addNote, deleteLead, updateLead } from "../../../actions";
import { H1, PriorityBadge, STATUSES, statusLabel, fmtDate } from "@/components/admin";
import { whatsappLink, telegramLink } from "@/lib/contact";

type Detail = {
  lead: Record<string, unknown> & { id: string; name: string; email: string; status: string; score: number; priority: string; score_adjustment: number; score_breakdown: { key: string; points: number; max: number; note: string }[]; services: string[]; project_value: number | null; next_follow_up_at: string | null; notes: string | null; phone: string | null; telegram_username: string | null; created_at: string; project_completed_at: string | null };
  activities: { id: number; created_at: string; type: string; message: string; actor: string; data: { checklist?: string[] } }[];
  bookings: { id: string; preferred_date: string | null; preferred_time: string; timezone: string; channel: string; topic: string; status: string }[];
  downloads: { resource: string; created_at: string }[];
  audits: { overall: number; scores: Record<string, number>; created_at: string }[];
};

const LABELS: Record<string, string> = { budget: "Budget suitability", clarity: "Project clarity", timeline: "Timeline readiness", service: "Service alignment", business: "Business information", contact: "Contact completeness" };
const FIELDS: [string, string][] = [["email", "Email"], ["phone", "Phone / WhatsApp"], ["telegram_username", "Telegram"], ["preferred_channel", "Preferred channel"], ["preferred_language", "Language"], ["company", "Company"], ["website", "Website"], ["country", "Country"], ["industry", "Industry"], ["budget_range", "Budget"], ["timeline", "Timeline"], ["origin", "Captured via"], ["source", "Source"], ["utm_campaign", "Campaign"], ["utm_source", "UTM source"], ["utm_medium", "UTM medium"], ["referrer", "Referrer"], ["landing_page", "Landing page"], ["marketing_consent", "Marketing consent"], ["privacy_consent_at", "Privacy consent"]];

export default async function LeadDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const d = await rpc<Detail | null>("admin_get_lead", { p_id: id });
  if (!d) notFound();
  const l = d.lead;
  const wa = whatsappLink(l.phone || "", "");
  const tg = telegramLink(l.telegram_username || "");
  const input = "border border-ink/30 bg-white px-3 py-2 text-sm w-full";
  const followVal = l.next_follow_up_at ? new Date(l.next_follow_up_at).toISOString().slice(0, 16) : "";
  return (
    <>
      <Link href="/admin/leads" className="text-sm underline">← All leads</Link>
      <div className="mt-4 flex flex-wrap items-center gap-4"><H1>{l.name || l.email || "Lead"}</H1></div>
      <p className="-mt-6 mb-8 text-sm text-muted">Received {fmtDate(l.created_at)} · Status <b>{statusLabel(l.status)}</b> · Score <b>{l.score}</b> <PriorityBadge p={l.priority} /></p>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-8">
          <section className="bg-white border border-line p-6">
            <h2 className="font-semibold mb-4">Project</h2>
            <p className="text-sm"><b>Services:</b> {l.services.join(", ") || "—"}</p>
            {["description", "objective", "audience", "outcome"].map((k) => l[k] ? <div key={k} className="mt-3 text-sm"><b className="capitalize">{k}:</b> <p className="whitespace-pre-wrap">{String(l[k])}</p></div> : null)}
          </section>
          <section className="bg-white border border-line p-6">
            <h2 className="font-semibold mb-4">Details</h2>
            <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
              {FIELDS.map(([k, label]) => <div key={k} className="flex gap-2"><dt className="text-muted min-w-[130px]">{label}</dt><dd className="break-all">{l[k] === null || l[k] === undefined || l[k] === "" ? "—" : k.endsWith("_at") ? fmtDate(String(l[k])) : String(l[k])}</dd></div>)}
            </dl>
            <div className="mt-4 flex gap-4 text-sm">
              {l.email && <a className="underline" href={`mailto:${l.email}`}>Email</a>}
              {wa && <a className="underline" href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
              {tg && <a className="underline" href={tg} target="_blank" rel="noopener noreferrer">Telegram</a>}
            </div>
          </section>
          {(d.bookings.length > 0 || d.downloads.length > 0 || d.audits.length > 0) && (
            <section className="bg-white border border-line p-6 text-sm space-y-3">
              {d.bookings.map((b) => <p key={b.id}><b>Consultation:</b> {b.preferred_date || "any date"} · {b.preferred_time} · {b.timezone} · via {b.channel} · {b.status}{b.topic ? ` — ${b.topic}` : ""}</p>)}
              {d.downloads.map((x) => <p key={x.created_at}><b>Resource:</b> {x.resource} ({fmtDate(x.created_at)})</p>)}
              {d.audits.map((a) => <p key={a.created_at}><b>Digital audit:</b> {a.overall}/100 — {Object.entries(a.scores || {}).map(([k, v]) => `${k} ${v}`).join(", ")}</p>)}
            </section>
          )}
          <section className="bg-white border border-line p-6">
            <h2 className="font-semibold mb-4">Activity</h2>
            <form action={addNote} className="flex flex-wrap gap-2 mb-6">
              <input type="hidden" name="id" value={l.id} />
              <select name="type" className="border border-ink/30 bg-white px-2 text-sm"><option value="note">Note</option><option value="call">Call</option><option value="email">Email</option><option value="meeting">Meeting</option><option value="proposal">Proposal</option></select>
              <input name="note" placeholder="Add a note or log a contact…" className="flex-1 min-w-[200px] border border-ink/30 bg-white px-3 py-2 text-sm" />
              <button className="bg-ink text-paper px-4 text-sm">Add</button>
            </form>
            <ul className="space-y-4">
              {d.activities.map((a) => (
                <li key={a.id} className="text-sm border-s-2 border-sand ps-4">
                  <p className="text-xs text-muted">{fmtDate(a.created_at)} · {a.type} · {a.actor}</p>
                  <p>{a.message}</p>
                  {a.data?.checklist && <ul className="mt-2 list-disc ps-5">{a.data.checklist.map((c) => <li key={c}>{c}</li>)}</ul>}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="space-y-8">
          <section className="bg-white border border-line p-6">
            <h2 className="font-semibold mb-4">Update</h2>
            <form action={updateLead} className="space-y-4 text-sm">
              <input type="hidden" name="id" value={l.id} />
              <label className="block">Status<select name="status" defaultValue={l.status} className={input}>{STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</select></label>
              <label className="block">Project value (USD)<input name="project_value" type="number" min="0" step="100" defaultValue={l.project_value ?? ""} className={input} /></label>
              <label className="block">Next follow-up<input name="next_follow_up_at" type="datetime-local" defaultValue={followVal} className={input} /></label>
              <label className="block">Manual score adjustment (−30…+30)<input name="score_adjustment" type="number" min="-30" max="30" defaultValue={l.score_adjustment} className={input} /></label>
              <label className="block">Internal notes<textarea name="notes" rows={3} defaultValue={l.notes ?? ""} className={input} /></label>
              {l.status === "WON" && !l.project_completed_at && <label className="flex gap-2 items-center"><input type="checkbox" name="project_completed" /> Mark project as completed</label>}
              <button className="bg-ink text-paper px-4 py-2 w-full">Save</button>
            </form>
          </section>
          <section className="bg-white border border-line p-6">
            <h2 className="font-semibold mb-1">Score: {l.score}/100</h2>
            <p className="text-xs text-muted mb-4">Why this score (internal prioritisation only)</p>
            <ul className="space-y-3 text-sm">
              {l.score_breakdown.map((b) => (
                <li key={b.key}>
                  <div className="flex justify-between"><span>{LABELS[b.key] || b.key}</span><span>{b.points}/{b.max}</span></div>
                  <div className="h-1.5 bg-paper-deep mt-1"><div className="h-1.5 bg-ochre" style={{ width: `${(b.points / b.max) * 100}%` }} /></div>
                  <p className="text-xs text-muted mt-1">{b.note}</p>
                </li>
              ))}
              {l.score_adjustment !== 0 && <li className="text-sm">Manual adjustment: {l.score_adjustment > 0 ? "+" : ""}{l.score_adjustment}</li>}
            </ul>
          </section>
          <section className="bg-white border border-red-200 p-6 text-sm">
            <h2 className="font-semibold mb-2">Personal data request</h2>
            <p className="text-muted mb-3">Permanently deletes this lead, its activity, bookings and newsletter subscription. Type DELETE to confirm.</p>
            <form action={deleteLead} className="flex gap-2">
              <input type="hidden" name="id" value={l.id} />
              <input name="confirm" placeholder="DELETE" className="border border-ink/30 px-2 py-1 w-28" />
              <button className="bg-red-800 text-white px-3">Delete</button>
            </form>
          </section>
        </div>
      </div>
    </>
  );
}
