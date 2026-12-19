import "server-only";

export function telegramConfigured() {
  return !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_STUDIO_CHAT_ID);
}
export function emailConfigured() {
  return !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function telegramSend(chatId: string | number, text: string, extra: Record<string, unknown> = {}): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("telegram_not_configured");
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true, ...extra }),
  });
  if (!res.ok) throw new Error(`telegram ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

/** Internal alert to the studio's Telegram chat. */
export async function notifyStudio(text: string): Promise<"sent" | "skipped"> {
  if (!telegramConfigured()) return "skipped";
  await telegramSend(process.env.TELEGRAM_STUDIO_CHAT_ID!, text);
  return "sent";
}

export async function sendEmail(opts: { to: string; subject: string; html: string; text: string; headers?: Record<string, string> }): Promise<"sent" | "skipped"> {
  if (!emailConfigured()) return "skipped";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [opts.to],
      reply_to: process.env.EMAIL_REPLY_TO || undefined,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
      headers: opts.headers,
    }),
  });
  if (!res.ok) throw new Error(`email ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return "sent";
}

export function esc(s: unknown): string {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Optional Cloudflare Turnstile check. If no secret is configured, the honeypot and timing checks still apply. */
export async function verifyTurnstile(token: string | undefined, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token, remoteip: ip }),
  });
  const data = (await res.json().catch(() => ({}))) as { success?: boolean };
  return !!data.success;
}
