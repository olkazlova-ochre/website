import { NextResponse } from "next/server";
import { z } from "zod";
import { DbError, dbConfigured, logAutomation, rpc } from "@/lib/server/db";
import { ipHash, sameOrigin } from "@/lib/server/request";
import { emailConfigured, sendEmail } from "@/lib/server/notify";
import { renderEmail } from "@/lib/server/email-template";
import { getDictionary } from "@/lib/dictionaries";
import { siteUrl } from "@/lib/i18n";

const Schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  language: z.enum(["en", "ru", "ar"]).default("en"),
  source: z.string().max(40).optional(),
  consent_text: z.string().max(1000).optional(),
  website_hp: z.string().optional(),
});

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "spam" }, { status: 403 });
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const p = parsed.data;
  if (p.website_hp) return NextResponse.json({ ok: true });
  if (!dbConfigured()) return NextResponse.json({ error: "unavailable" }, { status: 503 });
  try {
    const r = await rpc<{ token: string; already: boolean }>("subscribe_newsletter", { p: { ...p, ip_hash: ipHash(req) } });
    if (!r.already) {
      if (emailConfigured()) {
        const d = getDictionary(p.language);
        const unsub = `${siteUrl()}/${p.language}/unsubscribe?token=${r.token}`;
        const { html, text } = renderEmail(p.language, d.emails.newsletterBody, d.emails.signoff, { footer: `<a href="${unsub}" style="color:#6b6157">${d.emails.unsubscribe}</a>` });
        try {
          await sendEmail({ to: p.email, subject: d.emails.newsletterSubject, html, text: `${text}\n\n${d.emails.unsubscribe}: ${unsub}`, headers: { "List-Unsubscribe": `<${unsub}>` } });
          await logAutomation("newsletter", "welcome_email", "success", null, p.language);
        } catch (e) {
          await logAutomation("newsletter", "welcome_email", "error", null, String((e as Error).message));
        }
      } else {
        await logAutomation("newsletter", "welcome_email", "skipped", null, "Email provider not configured");
      }
    }
    return NextResponse.json({ ok: true, already: r.already });
  } catch (e) {
    const code = e instanceof DbError ? e.code : "db_error";
    return NextResponse.json({ error: code === "rate_limited" ? "rate_limited" : code === "invalid" ? "invalid" : "unavailable" }, { status: code === "rate_limited" ? 429 : 503 });
  }
}
