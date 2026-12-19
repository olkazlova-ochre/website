import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { dbConfigured, logAutomation, rpc } from "@/lib/server/db";
import { telegramSend } from "@/lib/server/notify";
import { runLeadWorkflows, type LeadResult } from "@/lib/server/workflows";
import { getDictionary, fmt } from "@/lib/dictionaries";
import { hasLocale, siteUrl, type Locale } from "@/lib/i18n";

/**
 * Telegram bot webhook. Telegram sends the secret configured with setWebhook in the
 * X-Telegram-Bot-Api-Secret-Token header; requests without it are rejected.
 */
const SERVICE_IDS: string[][] = [["brand_identity"], ["website_design", "website_development", "ux_ui", "digital_product"], ["data_storytelling", "presentations"], ["motion_3d", "event_design", "ai_solutions"], []];

type Conv = { chat_id: number; language: string | null; state: string; data: Record<string, unknown>; lead_id: string | null };

function secretOk(req: Request) {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET || "";
  const got = req.headers.get("x-telegram-bot-api-secret-token") || "";
  if (!expected || expected.length !== got.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(got));
}

const kb = (rows: { text: string; data: string }[][]) => ({ reply_markup: { inline_keyboard: rows.map((r) => r.map((b) => ({ text: b.text, callback_data: b.data }))) } });

export async function POST(req: Request) {
  if (!secretOk(req)) return NextResponse.json({ ok: false }, { status: 401 });
  if (!process.env.TELEGRAM_BOT_TOKEN || !dbConfigured()) return NextResponse.json({ ok: true });
  const update = await req.json().catch(() => null);
  const msg = update?.message;
  const cb = update?.callback_query;
  const chatId: number | undefined = msg?.chat?.id ?? cb?.message?.chat?.id;
  if (!chatId || (msg && msg.chat?.type !== "private")) return NextResponse.json({ ok: true });
  const from = msg?.from ?? cb?.from;
  const text: string = (msg?.text || "").trim();

  try {
    let conv = await rpc<Conv>("telegram_conversation", { p_chat: chatId, p_patch: null });
    const guess = String(from?.language_code || "en").slice(0, 2);
    let lang: Locale = hasLocale(conv.language) ? conv.language : hasLocale(guess) ? guess : "en";
    let t = getDictionary(lang).telegram;
    const save = async (patch: Record<string, unknown>) => (conv = await rpc<Conv>("telegram_conversation", { p_chat: chatId, p_patch: patch }));
    const url = (path: string) => `${siteUrl()}/${lang}${path}`;
    const servicesKb = () => kb(t.services.map((s, i) => [{ text: `${i + 1}. ${s}`, data: `svc:${i}` }]));

    if (cb) {
      await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/answerCallbackQuery`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ callback_query_id: cb.id }) });
      const data: string = cb.data || "";
      if (data.startsWith("lang:") && hasLocale(data.slice(5))) {
        lang = data.slice(5) as Locale;
        t = getDictionary(lang).telegram;
        await save({ language: lang, state: "start" });
        await telegramSend(chatId, `${t.languageSet}\n\n${t.welcome}`, servicesKb());
      } else if (data.startsWith("svc:")) {
        const i = Number(data.slice(4));
        await save({ state: "ask_name", data: { service: i } });
        await telegramSend(chatId, t.askName);
      }
      return NextResponse.json({ ok: true });
    }

    const cmd = text.split(/[\s@]/)[0].toLowerCase();
    switch (cmd) {
      case "/start":
        await save({ state: "start", language: lang });
        await telegramSend(chatId, t.welcome, servicesKb());
        return NextResponse.json({ ok: true });
      case "/services": await telegramSend(chatId, fmt(t.servicesText, { url: url("/services") })); return NextResponse.json({ ok: true });
      case "/portfolio": await telegramSend(chatId, fmt(t.portfolioText, { url: url("/work") })); return NextResponse.json({ ok: true });
      case "/pricing": await telegramSend(chatId, fmt(t.pricingText, { url: url("/start") })); return NextResponse.json({ ok: true });
      case "/contact": await telegramSend(chatId, fmt(t.contactText, { url: url("/start") })); return NextResponse.json({ ok: true });
      case "/consultation": await telegramSend(chatId, fmt(t.consultationText, { url: url("/consultation") })); return NextResponse.json({ ok: true });
      case "/language":
        await telegramSend(chatId, t.languagePrompt, kb([[{ text: "English", data: "lang:en" }, { text: "Русский", data: "lang:ru" }, { text: "العربية", data: "lang:ar" }]]));
        return NextResponse.json({ ok: true });
      case "/help": await telegramSend(chatId, t.help); return NextResponse.json({ ok: true });
    }

    const d = (conv.data || {}) as Record<string, unknown>;
    if (conv.state === "ask_name" && text) {
      await save({ state: "ask_email", data: { ...d, name: text.slice(0, 120) } });
      await telegramSend(chatId, fmt(t.askEmail, { name: text.slice(0, 60) }));
    } else if (conv.state === "ask_email" && text) {
      if (text !== "/skip" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(text)) {
        await telegramSend(chatId, t.invalidEmail);
      } else {
        await save({ state: "ask_details", data: { ...d, email: text === "/skip" ? "" : text.toLowerCase() } });
        await telegramSend(chatId, t.askDetails);
      }
    } else if (conv.state === "ask_details" && text) {
      const svcIndex = Number(d.service ?? 4);
      const payload = {
        origin: "telegram",
        name: String(d.name || from?.first_name || ""),
        email: String(d.email || ""),
        telegram_chat_id: chatId,
        telegram_username: from?.username ? `@${from.username}` : "",
        preferred_channel: "telegram",
        preferred_language: lang,
        services: SERVICE_IDS[svcIndex] || [],
        description: text.slice(0, 5000),
        source: "telegram",
        privacy_consent: true,
        consent_text: "Provided via Telegram bot conversation",
        ip_hash: `tg:${chatId}`,
      };
      const r = await rpc<LeadResult>("submit_lead", { p: payload });
      await save({ state: "done", lead_id: r.lead_id, data: {} });
      await telegramSend(chatId, t.confirm);
      await runLeadWorkflows("telegram", payload, r);
    } else {
      await telegramSend(chatId, t.welcome, servicesKb());
    }
  } catch (e) {
    console.error("telegram webhook", (e as Error).message);
    await logAutomation("telegram_bot", "handle_update", "error", null, String((e as Error).message));
  }
  return NextResponse.json({ ok: true });
}
