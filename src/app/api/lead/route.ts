import { NextResponse } from "next/server";
import { z } from "zod";
import { DbError, dbConfigured, rpc } from "@/lib/server/db";
import { ipHash, sameOrigin } from "@/lib/server/request";
import { verifyTurnstile } from "@/lib/server/notify";
import { runLeadWorkflows, type LeadResult } from "@/lib/server/workflows";
import { getDictionary } from "@/lib/dictionaries";
import { hasLocale } from "@/lib/i18n";

const str = (max: number) => z.string().trim().max(max).optional().default("");
const Schema = z.object({
  origin: z.enum(["inquiry", "consultation", "lead_magnet", "audit", "partnership"]),
  name: str(120),
  email: z.string().trim().toLowerCase().email().max(254),
  company: str(160),
  website: str(300),
  country: str(80),
  preferred_language: z.enum(["en", "ru", "ar"]).optional().default("en"),
  locale: z.enum(["en", "ru", "ar"]).optional(),
  services: z.array(z.string().max(60)).max(12).optional().default([]),
  description: str(5000),
  objective: str(1000),
  audience: str(1000),
  industry: str(120),
  outcome: str(1000),
  budget_range: str(40),
  timeline: z.enum(["", "immediately", "2_weeks", "1_month", "3_months", "flexible"]).optional().default(""),
  preferred_channel: z.enum(["email", "whatsapp", "telegram"]).optional().default("email"),
  phone: z.string().trim().max(25).regex(/^$|^\+?[\d\s()-]{7,20}$/).optional().default(""),
  telegram_username: z.string().trim().max(33).regex(/^$|^@?[A-Za-z0-9_]{4,32}$/).optional().default(""),
  preferred_date: z.string().regex(/^$|^\d{4}-\d{2}-\d{2}$/).optional().default(""),
  preferred_time: str(40),
  timezone: str(60),
  topic: str(1000),
  resource: str(80),
  audit: z.object({ overall: z.number().min(0).max(100), scores: z.record(z.string(), z.number().min(0).max(100)), answers: z.record(z.string(), z.number().min(0).max(4)) }).optional(),
  privacy_consent: z.literal(true),
  marketing_consent: z.boolean().optional().default(false),
  consent_text: str(1000),
  source: str(40),
  utm_source: str(120), utm_medium: str(120), utm_campaign: str(120), utm_term: str(120), utm_content: str(120),
  referrer: str(500),
  landing_page: str(500),
  page: str(300),
  website_hp: z.string().optional().default(""),
  elapsed_ms: z.number().optional().default(0),
  turnstile: z.string().max(4096).optional(),
});

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "spam" }, { status: 403 });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "invalid", fields: parsed.error.issues.map((i) => i.path.join(".")) }, { status: 400 });
  const p = parsed.data;

  // Spam protection: hidden honeypot field, minimum fill time, optional Turnstile.
  const ip = ipHash(req);
  if (p.website_hp) return NextResponse.json({ ok: true }); // silently accept bots
  const minMs = p.origin === "inquiry" ? 4000 : 1500;
  if (p.elapsed_ms > 0 && p.elapsed_ms < minMs) return NextResponse.json({ error: "spam" }, { status: 400 });
  if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !(await verifyTurnstile(p.turnstile, ip))) return NextResponse.json({ error: "spam" }, { status: 400 });

  if (!dbConfigured()) return NextResponse.json({ error: "unavailable" }, { status: 503 });

  const services = p.origin === "lead_magnet" || p.origin === "audit" ? [] : p.services;
  const payload = {
    ...p,
    services,
    telegram_username: p.telegram_username ? `@${p.telegram_username.replace(/^@/, "")}` : "",
    source: p.source || "direct",
    landing_page: p.landing_page || p.page,
    ip_hash: ip,
    activity: { page: p.page, preferred_time: p.preferred_time || undefined, resource: p.resource || undefined },
    description: p.origin === "consultation" && !p.description ? p.topic : p.description,
  } as Record<string, unknown>;
  delete payload.website_hp;
  delete payload.turnstile;
  delete payload.elapsed_ms;

  let result: LeadResult;
  try {
    result = await rpc<LeadResult>("submit_lead", { p: payload });
  } catch (e) {
    const code = e instanceof DbError ? e.code : "db_error";
    console.error("submit_lead failed", code, (e as Error).message);
    if (code === "rate_limited") return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    if (code === "invalid") return NextResponse.json({ error: "invalid" }, { status: 400 });
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }

  // The email is sent before responding so the confirmation screen can say so; Telegram etc. run after.
  const { emailSent } = await runLeadWorkflows(p.origin, payload, result).catch(() => ({ emailSent: false }));

  const out: Record<string, unknown> = { ok: true, emailSent, duplicate: result.duplicate };
  if (p.origin === "lead_magnet") {
    const lang = hasLocale(p.locale) ? p.locale : p.preferred_language;
    const r = getDictionary(lang).resources.items.find((x) => x.slug === p.resource);
    out.resource = r ? { sections: r.sections } : null;
  }
  return NextResponse.json(out);
}
