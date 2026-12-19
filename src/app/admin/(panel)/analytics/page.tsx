import { adminRpc as rpc } from "@/lib/server/admin";
import { Bars, H1, Stat } from "@/components/admin";

type Ev = { name: string; path: string; lang: string; source: string; props: Record<string, string>; created_at: string; session_id: string };

export default async function Analytics() {
  const events = await rpc<Ev[]>("admin_list", { p_table: "website_events", p_limit: 1000 });
  const count = (fn: (e: Ev) => string | undefined) => events.reduce<Record<string, number>>((acc, e) => { const k = fn(e); if (k) acc[k] = (acc[k] || 0) + 1; return acc; }, {});
  const views = events.filter((e) => e.name === "page_view");
  const sessions = new Set(views.map((e) => e.session_id)).size;
  const n = (name: string) => events.filter((e) => e.name === name).length;
  return (
    <>
      <H1>Analytics</H1>
      <p className="text-sm text-muted mb-6">First-party, cookieless events (latest 1,000). Visitor-level traffic charts are also available in Vercel Web Analytics once enabled.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Page views" value={views.length} />
        <Stat label="Sessions" value={sessions} />
        <Stat label="Inquiry starts → completions" value={`${n("form_start")} → ${n("form_complete")}`} />
        <Stat label="WhatsApp / Telegram clicks" value={`${n("whatsapp_click")} / ${n("telegram_click")}`} />
        <Stat label="Consultation requests" value={n("consultation_request")} />
        <Stat label="Lead magnet downloads" value={n("lead_magnet_download")} />
        <Stat label="Audits completed" value={n("audit_complete")} />
        <Stat label="Newsletter sign-ups" value={n("newsletter_subscribe")} />
      </div>
      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <section className="bg-white border border-line p-6"><h2 className="font-semibold mb-4">Acquisition source (sessions)</h2><Bars data={count((e) => (e.name === "page_view" ? e.source : undefined))} /></section>
        <section className="bg-white border border-line p-6"><h2 className="font-semibold mb-4">Language</h2><Bars data={count((e) => (e.name === "page_view" ? e.lang?.toUpperCase() : undefined))} /></section>
        <section className="bg-white border border-line p-6"><h2 className="font-semibold mb-4">Most visited sections</h2><Bars data={count((e) => (e.name === "page_view" ? e.props?.section : undefined))} /></section>
        <section className="bg-white border border-line p-6"><h2 className="font-semibold mb-4">CTA clicks</h2><Bars data={count((e) => (e.name === "cta_click" ? `${e.props?.cta} @ ${e.props?.location}` : undefined))} /></section>
        <section className="bg-white border border-line p-6"><h2 className="font-semibold mb-4">Service pages</h2><Bars data={count((e) => (e.name === "service_view" ? e.props?.service : undefined))} /></section>
        <section className="bg-white border border-line p-6"><h2 className="font-semibold mb-4">All events</h2><Bars data={count((e) => e.name)} /></section>
      </div>
    </>
  );
}
