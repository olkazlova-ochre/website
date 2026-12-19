import "server-only";

/**
 * Thin client for the Supabase database functions.
 * Every function checks SERVER_RPC_SECRET inside the database, so the public key alone can read nothing.
 */
export class DbError extends Error {
  constructor(public code: string, message?: string) {
    super(message || code);
  }
}

export function dbConfigured(): boolean {
  return !!(process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY && process.env.SERVER_RPC_SECRET);
}

export async function rpc<T = unknown>(fn: string, args: Record<string, unknown> = {}, opts: { secret?: boolean } = { secret: true }): Promise<T> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new DbError("db_not_configured");
  const body = opts.secret === false ? args : { p_secret: process.env.SERVER_RPC_SECRET, ...args };
  const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const text = await res.text();
  if (!res.ok) {
    let msg = text;
    try {
      msg = JSON.parse(text).message || text;
    } catch {}
    const code = /rate_limited/.test(msg) ? "rate_limited" : /email_invalid|email_required/.test(msg) ? "invalid" : /unauthorized/.test(msg) ? "unauthorized" : "db_error";
    throw new DbError(code, msg);
  }
  return (text ? JSON.parse(text) : null) as T;
}

export async function logAutomation(workflow: string, step: string, status: "success" | "skipped" | "error", leadId: string | null, detail: string) {
  try {
    await rpc("log_automation", { p_workflow: workflow, p_step: step, p_status: status, p_lead: leadId, p_detail: detail });
  } catch (e) {
    console.error("automation log failed", workflow, step, e);
  }
}

export type PublicSettings = {
  budget_ranges?: { id: string; label: string; points: number }[];
  contact?: { whatsapp_number?: string; telegram_username?: string; telegram_bot_username?: string; email?: string; booking_url?: string };
};

export async function getPublicSettings(): Promise<PublicSettings> {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_PUBLISHABLE_KEY) return {};
  try {
    const url = process.env.SUPABASE_URL.replace(/\/$/, "");
    const res = await fetch(`${url}/rest/v1/rpc/public_settings`, {
      method: "POST",
      headers: { apikey: process.env.SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${process.env.SUPABASE_PUBLISHABLE_KEY}`, "Content-Type": "application/json" },
      body: "{}",
      next: { revalidate: 60, tags: ["settings"] },
    });
    if (!res.ok) return {};
    return (await res.json()) as PublicSettings;
  } catch {
    return {};
  }
}

const DEFAULT_BUDGETS = ["under_1k", "1k_3k", "3k_5k", "5k_10k", "10k_25k", "25k_plus", "unsure"];

/** Budget ranges are editable in the admin panel; known ids get translated labels. */
export function localizedBudgets(settings: PublicSettings, labels: Record<string, string>, locale: string): { id: string; label: string }[] {
  const list = settings.budget_ranges?.length ? settings.budget_ranges : DEFAULT_BUDGETS.map((id) => ({ id, label: labels[id], points: 0 }));
  return list.map((b) => {
    const custom = (b as unknown as Record<string, string>)[`label_${locale}`];
    return { id: b.id, label: custom || (locale !== "en" && labels[b.id]) || b.label || labels[b.id] || b.id };
  });
}
