"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { localeNames, locales } from "@/lib/i18n";
import { track } from "@/lib/analytics";
import { useMountedAt, submitLead, inputCls, labelCls } from "./submit";
import { Turnstile, turnstileToken } from "./Turnstile";
import { Arrow } from "../CtaLink";

type Budget = { id: string; label: string };
type Props = {
  locale: Locale;
  t: Dictionary["form"];
  budgets: Budget[];
  preselect: string[];
  links: { privacy: string; insights: string; resources: string; audit: string };
  labels: { explore: string; resources: string; audit: string };
};

const STORAGE_KEY = "ochre_inquiry_draft";
const SERVICE_IDS = ["brand_identity", "website_design", "website_development", "ux_ui", "digital_product", "data_storytelling", "presentations", "event_design", "motion_3d", "ai_solutions", "creative_direction", "other"] as const;
const TIMELINES = ["immediately", "2_weeks", "1_month", "3_months", "flexible"] as const;

type Data = {
  name: string; email: string; company: string; website: string; country: string; preferred_language: string;
  services: string[];
  description: string; objective: string; audience: string; industry: string; outcome: string;
  budget_range: string; timeline: string;
  preferred_channel: string; phone: string; telegram_username: string;
  privacy_consent: boolean; marketing_consent: boolean;
};

export function InquiryForm({ locale, t, budgets, preselect, links, labels }: Props) {
  const empty: Data = useMemo(() => ({
    name: "", email: "", company: "", website: "", country: "", preferred_language: locale,
    services: preselect.filter((s) => (SERVICE_IDS as readonly string[]).includes(s)),
    description: "", objective: "", audience: "", industry: "", outcome: "",
    budget_range: "", timeline: "", preferred_channel: "email", phone: "", telegram_username: "",
    privacy_consent: false, marketing_consent: false,
  }), [locale, preselect]);
  const [data, setData] = useState<Data>(empty);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [formError, setFormError] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [hp, setHp] = useState("");
  const started = useRef(false);
  const markStarted = () => {
    if (started.current) return;
    started.current = true;
    track("form_start", { form: "inquiry" });
  };
  const mountedAt = useMountedAt();
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const total = t.steps.length;

  // Restore a local draft (contact handles such as phone are never stored).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved?.data) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring a draft from this device after hydration
        setData({ ...empty, ...saved.data, services: preselect.length ? Array.from(new Set([...(saved.data.services || []), ...empty.services])) : saved.data.services || [], phone: "", telegram_username: "", privacy_consent: false });
        setStep(Math.min(saved.step || 0, total - 1));
      }
    } catch {}
  }, [empty, preselect.length, total]);

  useEffect(() => {
    if (status === "done") return;
    try {
      const { phone: _p, telegram_username: _t, privacy_consent: _c, ...safe } = data;
      void _p; void _t; void _c;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ step, data: safe }));
    } catch {}
  }, [data, step, status]);

  const set = <K extends keyof Data>(k: K, v: Data[K]) => {
    setData((d) => ({ ...d, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  function validate(s: number): Record<string, string> {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (!data.name.trim()) e.name = t.errors.required;
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email.trim())) e.email = t.errors.email;
      if (data.website && !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(data.website.trim())) e.website = t.errors.url;
    }
    if (s === 1 && data.services.length === 0) e.services = t.errors.services;
    if (s === 2 && data.description.trim().length < 20) e.description = t.errors.minDescription;
    if (s === 3 && !data.budget_range) e.budget_range = t.errors.required;
    if (s === 4 && !data.timeline) e.timeline = t.errors.required;
    if (s === 5) {
      if (data.preferred_channel === "whatsapp" && !/^\+?[\d\s()-]{7,20}$/.test(data.phone.trim())) e.phone = t.errors.phone;
      if (data.preferred_channel === "telegram" && !/^@?[A-Za-z0-9_]{4,32}$/.test(data.telegram_username.trim())) e.telegram_username = t.errors.telegram;
      if (!data.privacy_consent) e.privacy_consent = t.errors.consent;
    }
    return e;
  }

  function go(next: number) {
    if (next > step) {
      const e = validate(step);
      if (Object.keys(e).length) {
        setErrors(e);
        const first = formRef.current?.querySelector<HTMLElement>(`[name="${Object.keys(e)[0]}"]`);
        first?.focus();
        return;
      }
      track("form_step", { form: "inquiry", step: next + 1 });
    }
    setStep(next);
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (step < total - 1) return go(step + 1);
    const e = validate(step);
    if (Object.keys(e).length) return setErrors(e);
    if (status === "sending") return;
    setStatus("sending");
    setFormError("");
    const res = await submitLead({
      ...data,
      origin: "inquiry",
      phone: data.preferred_channel === "whatsapp" ? data.phone : "",
      telegram_username: data.preferred_channel === "telegram" ? data.telegram_username : "",
      consent_text: t.privacyConsent + (data.marketing_consent ? ` | ${t.marketingConsent}` : ""),
      website_hp: hp,
      elapsed_ms: Date.now() - mountedAt.current,
      turnstile: turnstileToken(formRef.current),
      locale,
    });
    if (res.ok) {
      setStatus("done");
      setEmailSent(!!res.emailSent);
      try { localStorage.removeItem(STORAGE_KEY); } catch {}
      track("form_complete", { form: "inquiry", services: data.services.join(","), budget: data.budget_range });
      requestAnimationFrame(() => headingRef.current?.focus());
    } else {
      setStatus("idle");
      setFormError(res.error === "rate_limited" ? t.errors.rateLimited : res.error === "unavailable" ? t.errors.unavailable : res.error === "spam" ? t.errors.spam : res.error === "invalid" ? t.errors.email : t.errors.generic);
    }
  }

  if (status === "done") {
    return (
      <div className="py-10 rise" role="status">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-ochre text-paper" aria-hidden="true">✓</span>
        <h2 ref={headingRef} tabIndex={-1} className="display mt-8 text-5xl md:text-6xl outline-none">{t.successTitle}</h2>
        <p className="mt-6 text-xl text-ink-soft max-w-2xl">{t.successText}</p>
        {emailSent && <p className="mt-3 text-muted">{t.successEmail}</p>}
        <p className="eyebrow mt-14">{t.successNext}</p>
        <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
          <li><Link className="underline decoration-ochre underline-offset-4" href={links.insights}>{labels.explore}</Link></li>
          <li><Link className="underline decoration-ochre underline-offset-4" href={links.resources}>{labels.resources}</Link></li>
          <li><Link className="underline decoration-ochre underline-offset-4" href={links.audit}>{labels.audit}</Link></li>
        </ul>
      </div>
    );
  }

  const err = (k: string) => errors[k] ? <p id={`${k}-err`} className="mt-2 text-sm text-red-800" role="alert">{errors[k]}</p> : null;
  const field = (k: keyof Data, label: string, opts: { type?: string; optional?: boolean; hint?: string; auto?: string; dir?: "ltr" } = {}) => (
    <div>
      <label htmlFor={`f-${k}`} className={labelCls}>{label}{opts.optional && <span className="text-muted"> ({t.optional})</span>}</label>
      <input id={`f-${k}`} name={k} type={opts.type || "text"} autoComplete={opts.auto} dir={opts.dir} value={data[k] as string} onChange={(e) => set(k, e.target.value as never)} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `${k}-err` : undefined} className={inputCls} />
      {opts.hint && <p className="mt-1 text-xs text-muted">{opts.hint}</p>}
      {err(k)}
    </div>
  );
  const choice = (active: boolean) => `text-start rounded-2xl px-5 py-4 border transition-colors ${active ? "bg-ink text-paper border-ink" : "border-ink/25 hover:border-ink"}`;

  return (
    <form ref={formRef} onSubmit={onSubmit} onFocusCapture={markStarted} onClickCapture={markStarted} noValidate className="relative">
      <div className="flex items-center justify-between gap-4 text-sm text-muted">
        <span>{t.stepOf.replace("{current}", String(step + 1)).replace("{total}", String(total))}</span>
        <span>{t.steps[step]}</span>
      </div>
      <div className="mt-3 h-px bg-line" aria-hidden="true">
        <div className="h-px bg-ochre transition-all duration-500" style={{ width: `${((step + 1) / total) * 100}%` }} />
      </div>
      <h2 ref={headingRef} tabIndex={-1} className="display mt-10 text-4xl md:text-5xl outline-none">{t.steps[step]}</h2>

      <div className="mt-10 space-y-8" key={step}>
        {step === 0 && (
          <div className="grid gap-8 md:grid-cols-2">
            {field("name", t.name, { auto: "name" })}
            {field("email", t.email, { type: "email", auto: "email", dir: "ltr" })}
            {field("company", t.company, { optional: true, auto: "organization" })}
            {field("website", t.website, { optional: true, auto: "url", dir: "ltr" })}
            {field("country", t.country, { optional: true, auto: "country-name" })}
            <div>
              <label htmlFor="f-lang" className={labelCls}>{t.language}</label>
              <select id="f-lang" name="preferred_language" value={data.preferred_language} onChange={(e) => set("preferred_language", e.target.value)} className={inputCls}>
                {locales.map((l) => <option key={l} value={l}>{localeNames[l]}</option>)}
              </select>
            </div>
          </div>
        )}

        {step === 1 && (
          <fieldset>
            <legend className="text-ink-soft mb-5">{t.projectTypesHint}</legend>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" role="group">
              {SERVICE_IDS.map((id) => {
                const on = data.services.includes(id);
                return (
                  <button key={id} type="button" name={id === SERVICE_IDS[0] ? "services" : undefined} aria-pressed={on} onClick={() => set("services", on ? data.services.filter((s) => s !== id) : [...data.services, id])} className={choice(on)}>
                    {t.projectTypes[id]}
                  </button>
                );
              })}
            </div>
            {err("services")}
          </fieldset>
        )}

        {step === 2 && (
          <div className="grid gap-8">
            <div>
              <label htmlFor="f-description" className={labelCls}>{t.description}</label>
              <textarea id="f-description" name="description" rows={4} value={data.description} onChange={(e) => set("description", e.target.value)} placeholder={t.descriptionHint} aria-invalid={!!errors.description} className={`${inputCls} resize-y`} maxLength={5000} />
              {err("description")}
            </div>
            <div className="grid gap-8 md:grid-cols-2">
              {field("objective", t.objective, { optional: true })}
              {field("audience", t.audience, { optional: true })}
              <div>
                <label htmlFor="f-industry" className={labelCls}>{t.industry} <span className="text-muted">({t.optional})</span></label>
                <select id="f-industry" name="industry" value={data.industry} onChange={(e) => set("industry", e.target.value)} className={inputCls}>
                  <option value="">—</option>
                  {t.industries.map((i) => <option key={i} value={i}>{i}</option>)}
                </select>
              </div>
              {field("outcome", t.outcome, { optional: true, hint: t.outcomeHint })}
            </div>
          </div>
        )}

        {step === 3 && (
          <fieldset>
            <legend className="text-ink-soft mb-5">{t.budgetHint}</legend>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {budgets.map((b, i) => (
                <button key={b.id} type="button" name={i === 0 ? "budget_range" : undefined} aria-pressed={data.budget_range === b.id} onClick={() => set("budget_range", b.id)} className={choice(data.budget_range === b.id)}>
                  {b.label}
                </button>
              ))}
            </div>
            {err("budget_range")}
          </fieldset>
        )}

        {step === 4 && (
          <fieldset>
            <legend className="text-ink-soft mb-5">{t.timeline}</legend>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {TIMELINES.map((id, i) => (
                <button key={id} type="button" name={i === 0 ? "timeline" : undefined} aria-pressed={data.timeline === id} onClick={() => set("timeline", id)} className={choice(data.timeline === id)}>
                  {t.timelines[id]}
                </button>
              ))}
            </div>
            {err("timeline")}
          </fieldset>
        )}

        {step === 5 && (
          <div className="space-y-8">
            <fieldset>
              <legend className="text-ink-soft mb-5">{t.channel}</legend>
              <div className="flex flex-wrap gap-3">
                {(["email", "whatsapp", "telegram"] as const).map((c) => (
                  <button key={c} type="button" aria-pressed={data.preferred_channel === c} onClick={() => set("preferred_channel", c)} className={choice(data.preferred_channel === c)}>
                    {t.channels[c]}
                  </button>
                ))}
              </div>
            </fieldset>
            {data.preferred_channel === "whatsapp" && field("phone", t.phone, { type: "tel", auto: "tel", hint: t.phoneHint, dir: "ltr" })}
            {data.preferred_channel === "telegram" && field("telegram_username", t.telegram, { hint: t.telegramHint, dir: "ltr" })}
            <div className="space-y-4 pt-2">
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" name="privacy_consent" checked={data.privacy_consent} onChange={(e) => set("privacy_consent", e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--color-ochre)]" aria-invalid={!!errors.privacy_consent} />
                <span>{t.privacyConsent} <Link href={links.privacy} className="underline decoration-ochre underline-offset-2" target="_blank">{t.privacyLink}</Link></span>
              </label>
              {err("privacy_consent")}
              <label className="flex items-start gap-3 text-sm text-ink-soft">
                <input type="checkbox" checked={data.marketing_consent} onChange={(e) => set("marketing_consent", e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--color-ochre)]" />
                <span>{t.marketingConsent}</span>
              </label>
            </div>
            <Turnstile />
          </div>
        )}
      </div>

      <input type="text" name="website_hp" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -start-[9999px] h-0 w-0 opacity-0" value={hp} onChange={(e) => setHp(e.target.value)} />

      {formError && <p className="mt-8 border-s-2 border-red-800 ps-4 text-red-900" role="alert">{formError}</p>}

      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8">
        <div>
          {step > 0 && (
            <button type="button" onClick={() => go(step - 1)} className="text-sm underline decoration-ochre underline-offset-4">
              {t.back}
            </button>
          )}
        </div>
        <button type="submit" disabled={status === "sending"} className="group inline-flex items-center gap-3 rounded-full bg-ink px-8 py-4 text-paper transition-colors hover:bg-ochre-deep disabled:opacity-60">
          {step < total - 1 ? t.next : status === "sending" ? t.submitting : t.submit}
          <Arrow />
        </button>
      </div>
      <p className="mt-6 flex flex-wrap gap-4 text-xs text-muted">
        <span>{t.savedLocally}</span>
        <button type="button" className="underline" onClick={() => { localStorage.removeItem(STORAGE_KEY); setData(empty); setStep(0); setErrors({}); }}>{t.clear}</button>
      </p>
    </form>
  );
}
