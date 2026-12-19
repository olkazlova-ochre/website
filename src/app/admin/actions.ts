"use server";

import { redirect } from "next/navigation";
import { revalidatePath, revalidateTag } from "next/cache";
import { headers } from "next/headers";
import { createHash } from "node:crypto";
import { checkPassword, createSession, destroySession, hashPassword, requireAdmin } from "@/lib/server/session";
import { logAutomation, rpc } from "@/lib/server/db";
import { notifyStudio, esc } from "@/lib/server/notify";
import { siteUrl } from "@/lib/i18n";

export async function login(_: unknown, form: FormData): Promise<{ error?: string }> {
  const email = String(form.get("email") || "").trim().toLowerCase();
  const password = String(form.get("password") || "");
  const ip = ((await headers()).get("x-forwarded-for") || "").split(",")[0];
  const key = "login:" + createHash("sha256").update(ip).digest("hex").slice(0, 24);
  try {
    const allowed = await rpc<boolean>("rate_check", { p_key: key, p_max: 8, p_seconds: 900 });
    if (!allowed) return { error: "Too many attempts. Try again in 15 minutes." };
    const [storedEmail, hash] = await Promise.all([rpc<string | null>("admin_config", { p_key: "admin_email" }), rpc<string | null>("admin_config", { p_key: "admin_password_hash" })]);
    const ok = !!storedEmail && storedEmail.toLowerCase() === email && (await checkPassword(password, hash));
    if (!ok) return { error: "Incorrect email or password." };
  } catch {
    return { error: "Login is unavailable: the database connection is not configured." };
  }
  await createSession(email);
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

export async function changePassword(_: unknown, form: FormData): Promise<{ error?: string; ok?: boolean }> {
  await requireAdmin();
  const current = String(form.get("current") || "");
  const next = String(form.get("next") || "");
  if (next.length < 12) return { error: "Use at least 12 characters." };
  if (next !== String(form.get("confirm") || "")) return { error: "The new passwords do not match." };
  const hash = await rpc<string | null>("admin_config", { p_key: "admin_password_hash" });
  if (!(await checkPassword(current, hash))) return { error: "Current password is incorrect." };
  await rpc("admin_config", { p_key: "admin_password_hash", p_value: await hashPassword(next) });
  return { ok: true };
}

export async function updateLead(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id"));
  const patch: Record<string, unknown> = {};
  for (const k of ["status", "score_adjustment", "project_value", "next_follow_up_at", "notes"]) {
    if (form.has(k)) patch[k] = String(form.get(k) ?? "");
  }
  if (patch.score_adjustment === "") delete patch.score_adjustment;
  if (patch.next_follow_up_at) patch.next_follow_up_at = new Date(String(patch.next_follow_up_at)).toISOString();
  if (form.get("project_completed") === "on") patch.project_completed = true;
  const r = await rpc<{ old_status: string; status: string; completed: boolean }>("admin_update_lead", { p_id: id, p: patch });

  // Workflow E: project won.
  if (r.status === "WON" && r.old_status !== "WON") {
    const sent = await notifyStudio(`<b>🎉 Project won</b>\n${siteUrl()}/admin/leads/${id}`).catch(() => "error");
    await logAutomation("E_project_won", "notify_studio", sent === "sent" ? "success" : sent === "skipped" ? "skipped" : "error", id, "Onboarding checklist created; welcome message ready to send personally");
  }
  // Workflow F: project completed.
  if (r.completed) {
    await rpc("admin_add_activity", { p_id: id, p_type: "feedback_request", p_message: "Prepare: feedback request, testimonial only with explicit permission, offer future collaboration." });
    await logAutomation("F_project_completed", "prepare_feedback", "success", id, "Feedback request prepared for personal sending");
  }
  revalidatePath(`/admin/leads/${id}`);
  revalidatePath("/admin");
}

export async function addNote(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id"));
  const text = String(form.get("note") || "").trim();
  const type = String(form.get("type") || "note");
  if (text) await rpc("admin_add_activity", { p_id: id, p_type: ["note", "call", "email", "meeting", "proposal"].includes(type) ? type : "note", p_message: text });
  revalidatePath(`/admin/leads/${id}`);
}

export async function deleteLead(form: FormData) {
  await requireAdmin();
  if (form.get("confirm") !== "DELETE") return;
  await rpc("admin_delete_lead", { p_id: String(form.get("id")) });
  redirect("/admin/leads");
}

export async function saveSetting(form: FormData) {
  await requireAdmin();
  const key = String(form.get("key"));
  let value: unknown;
  if (key === "contact") {
    value = {
      whatsapp_number: String(form.get("whatsapp_number") || "").replace(/[^\d+]/g, ""),
      telegram_username: String(form.get("telegram_username") || "").replace(/^@/, "").trim(),
      telegram_bot_username: String(form.get("telegram_bot_username") || "").replace(/^@/, "").trim(),
      email: String(form.get("email") || "").trim(),
      booking_url: String(form.get("booking_url") || "").trim(),
    };
  } else if (key === "budget_ranges") {
    const ids = form.getAll("b_id").map(String);
    value = ids
      .map((id, i) => ({ id: id.trim().replace(/[^a-z0-9_]/gi, "_"), label: String(form.getAll("b_label")[i] || "").trim(), label_ru: String(form.getAll("b_label_ru")[i] || "").trim() || undefined, label_ar: String(form.getAll("b_label_ar")[i] || "").trim() || undefined, points: Math.max(0, Math.min(30, Number(form.getAll("b_points")[i] || 0))) }))
      .filter((b) => b.id && b.label);
  } else if (key === "scoring") {
    const current = (await rpc<Record<string, Record<string, unknown>>>("admin_settings", {})).scoring || {};
    value = {
      ...current,
      thresholds: { high: Number(form.get("high")), qualified: Number(form.get("qualified")), potential: Number(form.get("potential")) },
      timeline_points: Object.fromEntries(["immediately", "2_weeks", "1_month", "3_months", "flexible"].map((k) => [k, Math.max(0, Math.min(15, Number(form.get(`tl_${k}`) || 0)))])),
    };
  } else if (key === "automation") {
    value = { follow_up_days: Math.max(1, Number(form.get("follow_up_days") || 7)), high_priority_follow_up_hours: 24, send_confirmation_email: true, notify_telegram: true };
  } else return;
  await rpc("admin_settings", { p_key: key, p_value: value });
  revalidateTag("settings", { expire: 0 });
  revalidatePath("/admin/settings");
}

export async function exportLead(id: string) {
  await requireAdmin();
  return rpc("admin_get_lead", { p_id: id });
}

export async function testTelegram() {
  await requireAdmin();
  const r = await notifyStudio(`✅ OCHRE test notification — ${esc(new Date().toISOString())}`).catch((e) => `error: ${(e as Error).message}`);
  await logAutomation("integrations", "telegram_test", r === "sent" ? "success" : r === "skipped" ? "skipped" : "error", null, String(r));
  revalidatePath("/admin/integrations");
  revalidatePath("/admin/logs");
}

export async function setPostStatus(form: FormData) {
  await requireAdmin();
  const group = String(form.get("group") || "");
  const status = String(form.get("status") || "");
  if (!/^[0-9a-f-]{36}$/.test(group) || !["published", "hidden"].includes(status)) return;
  await rpc("admin_set_post_status", { p_group: group, p_status: status });
  await logAutomation("blog", "status", "success", null, `Article ${group} set to ${status} by admin`);
  revalidateTag("blog", { expire: 0 });
  revalidatePath("/admin/blog");
}
