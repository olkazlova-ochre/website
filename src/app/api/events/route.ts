import { NextResponse } from "next/server";
import { z } from "zod";
import { dbConfigured, rpc } from "@/lib/server/db";

const ALLOWED = new Set(["page_view", "service_view", "portfolio_view", "cta_click", "language_select", "form_start", "form_step", "form_complete", "whatsapp_click", "telegram_click", "consultation_request", "lead_magnet_download", "audit_start", "audit_complete", "audit_email", "newsletter_subscribe", "service_selector"]);
const Schema = z.object({
  name: z.string().max(60),
  path: z.string().max(300).optional(),
  lang: z.string().max(5).optional(),
  session_id: z.string().max(64).optional(),
  source: z.string().max(40).optional(),
  props: z.record(z.string(), z.union([z.string().max(200), z.number(), z.boolean()])).optional(),
});

export async function POST(req: Request) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !ALLOWED.has(parsed.data.name)) return new NextResponse(null, { status: 204 });
  if (/bot|crawl|spider|preview/i.test(req.headers.get("user-agent") || "")) return new NextResponse(null, { status: 204 });
  if (dbConfigured()) {
    try {
      await rpc("track_event", { p: parsed.data });
    } catch (e) {
      console.error("track_event failed", (e as Error).message);
    }
  }
  return new NextResponse(null, { status: 204 });
}
