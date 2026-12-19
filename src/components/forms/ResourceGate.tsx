"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { Dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { track } from "@/lib/analytics";
import { getAttribution } from "@/lib/analytics";
import { useMountedAt, inputCls, labelCls } from "./submit";
import { ResourceContent, type ResourceSection } from "../ResourceContent";
import { Turnstile, turnstileToken } from "./Turnstile";
import { Arrow } from "../CtaLink";

export function ResourceGate({ locale, slug, t, f, privacyHref }: { locale: Locale; slug: string; t: Dictionary["resources"]; f: Dictionary["form"]; privacyHref: string }) {
  const [d, setD] = useState({ name: "", email: "", company: "", privacy_consent: false, marketing_consent: false });
  const [err, setErr] = useState("");
  const [sending, setSending] = useState(false);
  const [sections, setSections] = useState<ResourceSection[] | null>(null);
  const [hp, setHp] = useState("");
  const mountedAt = useMountedAt();
  const formRef = useRef<HTMLFormElement>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return setErr(f.errors.email);
    if (!d.privacy_consent) return setErr(f.errors.consent);
    setSending(true);
    setErr("");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...getAttribution(), ...d, origin: "lead_magnet", resource: slug, preferred_language: locale, locale, consent_text: f.privacyConsent, website_hp: hp, elapsed_ms: Date.now() - mountedAt.current, turnstile: turnstileToken(formRef.current), page: location.pathname }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "generic");
      setSections(data.resource?.sections || []);
      track("lead_magnet_download", { resource: slug });
    } catch (e) {
      const c = (e as Error).message;
      setErr(c === "rate_limited" ? f.errors.rateLimited : c === "unavailable" ? f.errors.unavailable : f.errors.generic);
    } finally {
      setSending(false);
    }
  }

  if (sections) return (
    <div className="rise">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-10 no-print">
        <h2 className="display text-4xl">{t.successTitle}</h2>
        <button type="button" onClick={() => window.print()} className="underline decoration-ochre underline-offset-4 text-sm">{t.print}</button>
      </div>
      <ResourceContent sections={sections} />
    </div>
  );

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="bg-paper-deep p-8 md:p-10 space-y-6">
      <h2 className="display text-3xl">{t.formTitle}</h2>
      <p className="text-ink-soft text-sm">{t.formText}</p>
      <div><label className={labelCls} htmlFor="r-name">{f.name}</label><input id="r-name" autoComplete="name" className={inputCls} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></div>
      <div><label className={labelCls} htmlFor="r-email">{f.email}</label><input id="r-email" type="email" dir="ltr" autoComplete="email" className={inputCls} value={d.email} onChange={(e) => setD({ ...d, email: e.target.value })} /></div>
      <div><label className={labelCls} htmlFor="r-company">{f.company} <span className="text-muted">({f.optional})</span></label><input id="r-company" className={inputCls} value={d.company} onChange={(e) => setD({ ...d, company: e.target.value })} /></div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" checked={d.privacy_consent} onChange={(e) => setD({ ...d, privacy_consent: e.target.checked })} className="mt-1 h-4 w-4 accent-[var(--color-ochre)]" />
        <span>{f.privacyConsent} <Link href={privacyHref} target="_blank" className="underline decoration-ochre">{f.privacyLink}</Link></span>
      </label>
      <label className="flex items-start gap-3 text-sm text-ink-soft">
        <input type="checkbox" checked={d.marketing_consent} onChange={(e) => setD({ ...d, marketing_consent: e.target.checked })} className="mt-1 h-4 w-4 accent-[var(--color-ochre)]" />
        <span>{f.marketingConsent}</span>
      </label>
      <input tabIndex={-1} aria-hidden="true" autoComplete="off" className="hidden" value={hp} onChange={(e) => setHp(e.target.value)} />
      <Turnstile />
      {err && <p className="text-sm text-red-900" role="alert">{err}</p>}
      <button type="submit" disabled={sending} className="group inline-flex items-center gap-3 rounded-full bg-ink px-8 py-4 text-paper hover:bg-ochre-deep disabled:opacity-60">
        {sending ? f.submitting : t.submit}<Arrow />
      </button>
    </form>
  );
}
