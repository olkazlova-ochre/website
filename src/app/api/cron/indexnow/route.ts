import { NextResponse } from "next/server";
import { logAutomation } from "@/lib/server/db";
import { postIndex } from "@/lib/blog/data";
import { siteUrl } from "@/lib/i18n";

/**
 * Daily IndexNow ping (Bing, Yandex, Seznam, Naver and others share submissions).
 * Tells search engines about blog posts published or updated in the last 26 hours, plus the blog index pages.
 * The key file lives at /public/636a885ff89ea18f2a4784b00cbf17c2.txt, as the IndexNow protocol requires.
 */
const KEY = "636a885ff89ea18f2a4784b00cbf17c2";

export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ ok: false }, { status: 401 });
  const base = siteUrl();
  const host = new URL(base).host;
  const since = Date.now() - 26 * 3600 * 1000;
  const fresh = (await postIndex()).filter((p) => new Date(p.updated_at).getTime() >= since || new Date(p.published_at).getTime() >= since);
  if (!fresh.length) {
    await logAutomation("seo", "indexnow", "skipped", null, "No new or updated posts");
    return NextResponse.json({ ok: true, submitted: 0 });
  }
  const urls = [...fresh.map((p) => `${base}/${p.lang}/blog/${p.slug}`), `${base}/en/blog`, `${base}/ru/blog`, `${base}/ar/blog`];
  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key: KEY, keyLocation: `${base}/${KEY}.txt`, urlList: urls }),
    });
    await logAutomation("seo", "indexnow", res.ok ? "success" : "error", null, `HTTP ${res.status}, ${urls.length} URLs`);
    return NextResponse.json({ ok: res.ok, status: res.status, submitted: urls.length });
  } catch (e) {
    await logAutomation("seo", "indexnow", "error", null, String(e).slice(0, 300));
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
