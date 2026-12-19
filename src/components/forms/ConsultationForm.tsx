"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { Dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { track } from "@/lib/analytics";
import { useMountedAt, submitLead, inputCls, labelCls } from "./submit";
import { Turnstile, turnstileToken } from "./Turnstile";
import { Arrow } from "../CtaLink";

export function ConsultationForm({ locale, t, f, privacyHref }: { locale: Locale; t: Dictionary["consultation"]; f: Dictionary["form"]; privacyHref: string }) {
  const [d, setD] = useState({ name: "", email: "", company: "", preferred_date: "", preferred_time: "afternoon", timezone: "", preferred_channel: "email", phone: "", telegram_username: "", topic: "", privacy_consent: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [formError, setFormError] = useState("");
  const [hp, setHp] = useState("");
  const mountedAt = useMountedAt();
  const formRef = useRef<HTMLFormElement>(null);
  const tz = typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "";
  const set = (k: string, v: string | boolean) => { setD((x) => ({ ...x, [k]: v })); setErrors((e) => ({ ...e, [k]: "" })); };
  const today = new Date().toISOString().slice(0, 10);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!d.name.trim()) er.name = f.errors.required;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) er.email = f.errors.email;
    if (d.preferred_channel === "whatsapp" && !/^\+?[\d\s()-]{7,20}$/.test(d.phone)) er.phone = f.errors.phone;
    if (d.preferred_channel === "telegram" && !/^@?[A-Za-z0-9_]{4,32}$/.test(d.telegram_username)) er.telegram_username = f.errors.telegram;
    if (!d.privacy_consent) er.privacy_consent = f.errors.consent;
    setErrors(er);
    if (Object.keys(er).length || state === "sending") return;
    setState("sending");
    const res = await submitLead({ ...d, timezone: d.timezone || tz, origin: "consultation", preferred_language: locale, description: d.topic, consent_text: f.privacyConsent, website_hp: hp, elapsed_ms: Date.now() - mountedAt.current, turnstile: turnstileToken(formRef.current), locale });
    if (res.ok) { setState("done"); track("consultation_request", { channel: d.preferred_channel }); }
    else { setState("idle"); setFormError(res.error === "rate_limited" ? f.errors.rateLimited : res.error === "unavailable" ? f.errors.unavailable : f.errors.generic); }
  }

  if (state === "done") return (
    <div role="status" className="rise">
      <h2 className="display text-4xl">{t.successTitle}</h2>
      <p className="mt-4 text-lg text-ink-soft">{t.successText}</p>
    </div>
  );
  const err = (k: string) => errors[k] && <p className="mt-1 text-sm text-red-800" role="alert">{errors[k]}</p>;
  return (
    <form ref={formRef} onSubmit={submit} noValidate className="space-y-7">
      <div className="grid gap-7 md:grid-cols-2">
        <div><label className={labelCls} htmlFor="c-name">{f.name}</label><input id="c-name" autoComplete="name" className={inputCls} value={d.name} onChange={(e) => set("name", e.target.value)} aria-invalid={!!errors.name} />{err("name")}</div>
        <div><label className={labelCls} htmlFor="c-email">{f.email}</label><input id="c-email" type="email" dir="ltr" autoComplete="email" className={inputCls} value={d.email} onChange={(e) => set("email", e.target.value)} aria-invalid={!!errors.email} />{err("email")}</div>
        <div><label className={labelCls} htmlFor="c-company">{f.company} <span className="text-muted">({f.optional})</span></label><input id="c-company" className={inputCls} value={d.company} onChange={(e) => set("company", e.target.value)} /></div>
        <div><label className={labelCls} htmlFor="c-date">{t.date}</label><input id="c-date" type="date" min={today} className={inputCls} value={d.preferred_date} onChange={(e) => set("preferred_date", e.target.value)} /></div>
        <div>
          <label className={labelCls} htmlFor="c-time">{t.time}</label>
          <select id="c-time" className={inputCls} value={d.preferred_time} onChange={(e) => set("preferred_time", e.target.value)}>
            {Object.entries(t.times).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div><label className={labelCls} htmlFor="c-tz">{t.timezone}</label><input id="c-tz" dir="ltr" className={inputCls} placeholder={tz} value={d.timezone} onChange={(e) => set("timezone", e.target.value)} /></div>
      </div>
      <fieldset>
        <legend className={labelCls}>{f.channel}</legend>
        <div className="flex flex-wrap gap-3 mt-2">
          {(["email", "whatsapp", "telegram"] as const).map((c) => (
            <button key={c} type="button" aria-pressed={d.preferred_channel === c} onClick={() => set("preferred_channel", c)} className={`rounded-full px-5 py-3 border ${d.preferred_channel === c ? "bg-ink text-paper border-ink" : "border-ink/25 hover:border-ink"}`}>{f.channels[c]}</button>
          ))}
        </div>
      </fieldset>
      {d.preferred_channel === "whatsapp" && <div><label className={labelCls} htmlFor="c-phone">{f.phone}</label><input id="c-phone" type="tel" dir="ltr" className={inputCls} value={d.phone} onChange={(e) => set("phone", e.target.value)} placeholder={f.phoneHint} />{err("phone")}</div>}
      {d.preferred_channel === "telegram" && <div><label className={labelCls} htmlFor="c-tg">{f.telegram}</label><input id="c-tg" dir="ltr" className={inputCls} value={d.telegram_username} onChange={(e) => set("telegram_username", e.target.value)} placeholder={f.telegramHint} />{err("telegram_username")}</div>}
      <div><label className={labelCls} htmlFor="c-topic">{t.topic}</label><textarea id="c-topic" rows={3} className={inputCls} value={d.topic} onChange={(e) => set("topic", e.target.value)} maxLength={1000} /></div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" checked={d.privacy_consent} onChange={(e) => set("privacy_consent", e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--color-ochre)]" />
        <span>{f.privacyConsent} <Link href={privacyHref} target="_blank" className="underline decoration-ochre">{f.privacyLink}</Link></span>
      </label>
      {err("privacy_consent")}
      <input tabIndex={-1} aria-hidden="true" autoComplete="off" className="hidden" value={hp} onChange={(e) => setHp(e.target.value)} />
      <Turnstile />
      {formError && <p className="text-red-900" role="alert">{formError}</p>}
      <button type="submit" disabled={state === "sending"} className="group inline-flex items-center gap-3 rounded-full bg-ink px-8 py-4 text-paper hover:bg-ochre-deep disabled:opacity-60">
        {state === "sending" ? f.submitting : t.submit}<Arrow />
      </button>
    </form>
  );
}
