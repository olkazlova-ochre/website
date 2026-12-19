import { NextResponse } from "next/server";
import { dbConfigured, logAutomation, rpc } from "@/lib/server/db";
import { esc, notifyStudio } from "@/lib/server/notify";
import { siteUrl } from "@/lib/i18n";

/**
 * Workflow D (lead nurture), run daily by Vercel Cron.
 * It does not message leads automatically: it prepares a follow-up list for the studio,
 * marks who has marketing consent, and records the activity.
 */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ ok: false }, { status: 401 });
  if (!dbConfigured()) return NextResponse.json({ ok: false, reason: "db_not_configured" });
  try {
    const settings = await rpc<Record<string, { follow_up_days?: number }>>("admin_settings", {});
    const days = settings.automation?.follow_up_days ?? 7;
    const stale = await rpc<{ id: string; name: string; email: string; status: string; score: number; marketing_consent: boolean }[]>("stale_leads", { p_days: days });
    for (const l of stale) {
      await rpc("admin_add_activity", { p_id: l.id, p_type: "follow_up_suggested", p_message: `No activity for ${days}+ days. Suggested: personal follow-up${l.marketing_consent ? " (marketing consent given)" : " (no marketing consent: personal reply only)"}` });
    }
    if (stale.length) {
      const lines = stale.slice(0, 20).map((l) => `• ${esc(l.name || l.email)} — ${l.status}, score ${l.score}\n  ${siteUrl()}/admin/leads/${l.id}`);
      const sent = await notifyStudio(`<b>🔁 Follow-ups due (${stale.length})</b>\n${lines.join("\n")}`).catch(() => "error");
      await logAutomation("D_nurture", "digest", sent === "sent" ? "success" : sent === "skipped" ? "skipped" : "error", null, `${stale.length} leads need follow-up`);
    } else {
      await logAutomation("D_nurture", "digest", "success", null, "No stale leads");
    }
    return NextResponse.json({ ok: true, stale: stale.length });
  } catch (e) {
    await logAutomation("D_nurture", "run", "error", null, String((e as Error).message));
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
