import { H1 } from "@/components/admin";
import { dbConfigured } from "@/lib/server/db";
import { adminRpc as rpc } from "@/lib/server/admin";
import { emailConfigured, telegramConfigured } from "@/lib/server/notify";
import { testTelegram } from "../../actions";

export default async function Integrations() {
  const s = await rpc<{ contact?: Record<string, string> }>("admin_settings", {});
  const c = s.contact || {};
  const rows: [string, boolean, string][] = [
    ["Database (Supabase)", dbConfigured(), "Stores leads, settings and logs."],
    ["Email delivery (Resend)", emailConfigured(), "Confirmation, resource and newsletter emails. Needs RESEND_API_KEY and EMAIL_FROM on a verified domain."],
    ["Studio alerts (Telegram)", telegramConfigured(), "Instant alerts for new leads. Needs TELEGRAM_BOT_TOKEN and TELEGRAM_STUDIO_CHAT_ID."],
    ["Telegram bot (webhook)", !!process.env.TELEGRAM_WEBHOOK_SECRET && !!process.env.TELEGRAM_BOT_TOKEN, "Conversational bot for visitors. Needs TELEGRAM_WEBHOOK_SECRET and a registered webhook."],
    ["WhatsApp click-to-chat", !!c.whatsapp_number, "Basic integration: opens WhatsApp with a prepared message. No automated replies (that needs the WhatsApp Business API)."],
    ["Spam protection (Cloudflare Turnstile)", !!process.env.TURNSTILE_SECRET_KEY && !!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY, "Optional. Honeypot, timing and rate limits are always active."],
    ["Online booking (Cal.com / Calendly)", !!c.booking_url, "Optional. Without it, the consultation request form is used."],
    ["Daily follow-up check", !!process.env.CRON_SECRET, "Flags inactive leads every morning. Needs CRON_SECRET."],
  ];
  return (
    <>
      <H1>Integrations</H1>
      <div className="bg-white border border-line divide-y divide-line">
        {rows.map(([name, ok, desc]) => (
          <div key={name} className="p-5 flex gap-4 items-start">
            <span className={`mt-1 h-3 w-3 shrink-0 rounded-full ${ok ? "bg-green-700" : "bg-sand"}`} aria-hidden="true" />
            <div><p className="font-semibold">{name} <span className="text-xs font-normal text-muted">— {ok ? "configured" : "not configured"}</span></p><p className="text-sm text-muted">{desc}</p></div>
          </div>
        ))}
      </div>
      <form action={testTelegram} className="mt-6"><button className="bg-ink text-paper px-5 py-2 text-sm" disabled={!telegramConfigured()}>Send test Telegram alert</button></form>
    </>
  );
}
