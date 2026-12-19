"use client";

/**
 * Privacy-conscious, cookieless analytics: a random per-tab session id, no personal data.
 * Attribution (UTM, referrer, landing page) is kept in this browser only and attached to lead forms.
 */
const ATTR_KEY = "ochre_attr";
const SESSION_KEY = "ochre_sid";

export type Attribution = {
  source: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  referrer?: string;
  landing_page?: string;
};

export function sessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return "anon";
  }
}

export function classifySource(utmSource: string | null, utmMedium: string | null, referrer: string): string {
  const s = (utmSource || "").toLowerCase();
  const m = (utmMedium || "").toLowerCase();
  if (s.includes("linkedin")) return "linkedin";
  if (s.includes("instagram") || s === "ig") return "instagram";
  if (s.includes("referral") || m === "referral") return "referral";
  if (s || m) return ["cpc", "paid", "ppc", "ads", "display"].some((x) => m.includes(x)) ? "advertising" : "campaign";
  if (!referrer) return "direct";
  let host = "";
  try {
    host = new URL(referrer).hostname.replace(/^www\./, "");
  } catch {
    return "other";
  }
  if (typeof location !== "undefined" && host === location.hostname.replace(/^www\./, "")) return "direct";
  if (/google\.|bing\.|yandex\.|duckduckgo\.|yahoo\.|baidu\./.test(host)) return "organic_search";
  if (/linkedin\.|lnkd\.in/.test(host)) return "linkedin";
  if (/instagram\./.test(host)) return "instagram";
  if (/facebook\.|t\.co$|twitter\.|x\.com|tiktok\.|t\.me|telegram\.|whatsapp\./.test(host)) return "social";
  return "referral";
}

/** First-touch attribution is kept; a new campaign link overrides it (last campaign wins). */
export function captureAttribution(): Attribution {
  const params = new URLSearchParams(location.search);
  const utm = {
    utm_source: params.get("utm_source") || undefined,
    utm_medium: params.get("utm_medium") || undefined,
    utm_campaign: params.get("utm_campaign") || undefined,
    utm_term: params.get("utm_term") || undefined,
    utm_content: params.get("utm_content") || undefined,
  };
  const ref = params.get("ref");
  let stored: Attribution | null = null;
  try {
    stored = JSON.parse(localStorage.getItem(ATTR_KEY) || "null");
  } catch {}
  const hasCampaign = !!(utm.utm_source || utm.utm_medium || utm.utm_campaign || ref);
  if (stored && !hasCampaign) return stored;
  const attr: Attribution = {
    source: ref ? "referral" : classifySource(utm.utm_source || null, utm.utm_medium || null, document.referrer),
    ...utm,
    ...(ref ? { utm_source: utm.utm_source || `ref:${ref.slice(0, 60)}` } : {}),
    referrer: document.referrer ? document.referrer.slice(0, 300) : undefined,
    landing_page: location.pathname,
  };
  try {
    localStorage.setItem(ATTR_KEY, JSON.stringify(attr));
  } catch {}
  return attr;
}

export function getAttribution(): Attribution {
  try {
    const a = JSON.parse(localStorage.getItem(ATTR_KEY) || "null");
    if (a) return a;
  } catch {}
  return { source: "direct" };
}

export function track(name: string, props: Record<string, string | number | boolean | undefined> = {}) {
  try {
    const lang = document.documentElement.lang;
    const body = JSON.stringify({ name, path: location.pathname, lang, session_id: sessionId(), source: getAttribution().source, props });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
    else fetch("/api/events", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } });
    // Vercel Web Analytics custom event, if enabled.
    (window as unknown as { va?: (e: string, p: unknown) => void }).va?.("event", { name, data: props });
  } catch {}
}
