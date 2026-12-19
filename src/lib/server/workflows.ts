import "server-only";
import { getDictionary, fmt } from "@/lib/dictionaries";
import { hasLocale, siteUrl, type Locale } from "@/lib/i18n";
import { logAutomation, rpc } from "./db";
import { emailConfigured, esc, notifyStudio, sendEmail } from "./notify";
import { renderEmail } from "./email-template";
import { resourceToken } from "./tokens";

export type LeadResult = { lead_id: string; is_new: boolean; duplicate: boolean; score: number; priority: string };

const ORIGIN_LABEL: Record<string, string> = { inquiry: "📝 New project inquiry", consultation: "📅 Consultation request", lead_magnet: "📘 Resource download", audit: "📊 Digital audit result", telegram: "✈️ Telegram inquiry", partnership: "🤝 Partnership inquiry" };

/**
 * Workflow A (new lead), B (high priority) and C (consultation).
 * Saving, scoring and status NEW happen inside the database; this handles notifications and logs.
 * Every step is logged; a failing step never blocks the visitor's confirmation.
 */
export async function runLeadWorkflows(origin: string, p: Record<string, unknown>, r: LeadResult): Promise<{ emailSent: boolean }> {
  const wf = origin === "consultation" ? "C_consultation" : "A_new_lead";
  const lang: Locale = hasLocale(String(p.preferred_language || p.locale)) ? (String(p.preferred_language || p.locale) as Locale) : "en";
  const d = getDictionary(lang);
  const name = String(p.name || "").trim() || (lang === "ru" ? "друг" : lang === "ar" ? "صديقنا" : "there");
  let emailSent = false;

  await logAutomation(wf, "saved_and_scored", "success", r.lead_id, `origin=${origin} new=${r.is_new} score=${r.score} priority=${r.priority} source=${p.source || "direct"} lang=${lang}`);

  // Confirmation email to the visitor (only transactional, never marketing without consent).
  const email = String(p.email || "");
  if (email) {
    let subject = d.emails.inquirySubject;
    let body = fmt(d.emails.inquiryBody, { name });
    let extra: { link?: string; linkLabel?: string } = {};
    if (origin === "consultation") { subject = d.emails.consultationSubject; body = fmt(d.emails.consultationBody, { name }); }
    if (origin === "lead_magnet") {
      const res = d.resources.items.find((x) => x.slug === p.resource);
      if (res) {
        const link = `${siteUrl()}/${lang}/resources/${res.slug}?access=${resourceToken(res.slug)}`;
        subject = fmt(d.emails.resourceSubject, { title: res.title });
        body = fmt(d.emails.resourceBody, { name, title: res.title, link: "" }).trim();
        extra = { link, linkLabel: res.title };
      }
    }
    if (origin === "audit") {
      const audit = p.audit as { overall?: number; scores?: Record<string, number> } | undefined;
      const details = d.audit.categories.map((c) => `${c.name}: ${audit?.scores?.[c.id] ?? "–"}`).join("\n");
      subject = d.emails.auditSubject;
      body = fmt(d.emails.auditBody, { name, score: audit?.overall ?? "–", details });
    }
    if (!emailConfigured()) {
      await logAutomation(wf, "confirmation_email", "skipped", r.lead_id, "Email provider not configured (RESEND_API_KEY / EMAIL_FROM)");
    } else {
      try {
        const { html, text } = renderEmail(lang, body, d.emails.signoff, extra);
        await sendEmail({ to: email, subject, html, text });
        emailSent = true;
        await logAutomation(wf, "confirmation_email", "success", r.lead_id, `sent (${lang})`);
      } catch (e) {
        await logAutomation(wf, "confirmation_email", "error", r.lead_id, String((e as Error).message));
      }
    }
  }

  // Internal studio alert on Telegram.
  if (!r.duplicate) {
    const lines = [
      `<b>${ORIGIN_LABEL[origin] || origin}</b>${r.priority === "high" ? "  🔥 HIGH PRIORITY" : ""}`,
      `${esc(p.name || "—")}${p.company ? ` · ${esc(p.company)}` : ""}${p.country ? ` · ${esc(p.country)}` : ""}`,
      p.email ? `✉️ ${esc(p.email)}` : "",
      p.phone ? `📱 ${esc(p.phone)}` : "",
      p.telegram_username ? `✈️ ${esc(p.telegram_username)}` : "",
      Array.isArray(p.services) && p.services.length ? `Services: ${esc((p.services as string[]).join(", "))}` : "",
      p.budget_range ? `Budget: ${esc(p.budget_range)}` : "",
      p.timeline ? `Timeline: ${esc(p.timeline)}` : "",
      p.resource ? `Resource: ${esc(p.resource)}` : "",
      `Score: <b>${r.score}</b>/100 (${r.priority}) · Source: ${esc(p.source || "direct")} · Lang: ${lang.toUpperCase()}`,
      p.description ? `\n${esc(String(p.description).slice(0, 600))}` : "",
      `\n${siteUrl()}/admin/leads/${r.lead_id}`,
    ].filter(Boolean);
    try {
      const st = await notifyStudio(lines.join("\n"));
      await logAutomation(wf, "studio_telegram", st === "sent" ? "success" : "skipped", r.lead_id, st === "sent" ? "sent" : "Telegram not configured (TELEGRAM_BOT_TOKEN / TELEGRAM_STUDIO_CHAT_ID)");
    } catch (e) {
      await logAutomation(wf, "studio_telegram", "error", r.lead_id, String((e as Error).message));
    }
  }

  // Workflow B: high-priority lead gets a follow-up reminder.
  if (r.priority === "high" && r.is_new && !r.duplicate) {
    try {
      const due = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      await rpc("admin_update_lead", { p_id: r.lead_id, p: { next_follow_up_at: due } });
      await logAutomation("B_high_priority", "follow_up_reminder", "success", r.lead_id, `Follow-up due ${due}`);
    } catch (e) {
      await logAutomation("B_high_priority", "follow_up_reminder", "error", r.lead_id, String((e as Error).message));
    }
  }
  return { emailSent };
}
