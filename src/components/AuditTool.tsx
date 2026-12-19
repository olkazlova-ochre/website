"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { getAttribution, track } from "@/lib/analytics";
import { inputCls, labelCls } from "./forms/submit";
import { Turnstile, turnstileToken } from "./forms/Turnstile";
import { Arrow, CtaLink } from "./CtaLink";

type Props = { locale: Locale; t: Dictionary["audit"]; f: Dictionary["form"]; services: { slug: string; name: string }[]; cta: { start: string; book: string } };

export function AuditTool({ locale, t, f, services, cta }: Props) {
  const questions = useMemo(() => t.categories.flatMap((c) => c.questions.map((q, i) => ({ cat: c.id, key: `${c.id}_${i}`, q }))), [t]);
  const [phase, setPhase] = useState<"intro" | "quiz" | "result">("intro");
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [form, setForm] = useState({ name: "", email: "", privacy_consent: false, marketing_consent: false });
  const [mail, setMail] = useState<"idle" | "sending" | "sent">("idle");
  const [err, setErr] = useState("");

  const scores = useMemo(() => {
    const out: Record<string, number> = {};
    for (const c of t.categories) {
      const vals = c.questions.map((_, i) => answers[`${c.id}_${i}`]).filter((v) => v !== undefined) as number[];
      out[c.id] = vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length / 4) * 100) : 0;
    }
    return out;
  }, [answers, t.categories]);
  const overall = Math.round(Object.values(scores).reduce((a, b) => a + b, 0) / t.categories.length);
  const sorted = [...t.categories].sort((a, b) => scores[a.id] - scores[b.id]);
  const weak = sorted.filter((c) => scores[c.id] < 70).slice(0, 3);
  const strong = sorted.filter((c) => scores[c.id] >= 75).reverse().slice(0, 3);
  const suggested = Array.from(new Set(weak.map((c) => c.service))).map((s) => services.find((x) => x.slug === s)).filter(Boolean) as { slug: string; name: string }[];
  const band = overall >= 75 ? t.bands.strong : overall >= 50 ? t.bands.developing : t.bands.early;

  function answer(v: number) {
    const q = questions[idx];
    const next = { ...answers, [q.key]: v };
    setAnswers(next);
    if (idx === 0) track("audit_start");
    if (idx < questions.length - 1) setIdx(idx + 1);
    else {
      setPhase("result");
      track("audit_complete", { score: Math.round(Object.values(next).reduce((a, b) => a + b, 0) / questions.length / 4 * 100) });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function emailResults(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const turnstile = turnstileToken(e.currentTarget);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) return setErr(f.errors.email);
    if (!form.privacy_consent) return setErr(f.errors.consent);
    setErr("");
    setMail("sending");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...getAttribution(), ...form, origin: "audit", preferred_language: locale, locale, consent_text: f.privacyConsent, page: location.pathname,
          description: `Digital presence self-assessment: ${overall}/100. Weakest: ${weak.map((c) => c.name).join(", ")}`,
          audit: { overall, scores, answers }, turnstile }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "generic");
      setMail("sent");
      track("audit_email", {});
    } catch (e) {
      setMail("idle");
      const c = (e as Error).message;
      setErr(c === "rate_limited" ? f.errors.rateLimited : c === "unavailable" ? f.errors.unavailable : f.errors.generic);
    }
  }

  if (phase === "intro") return (
    <div className="space-y-6">
      <p className="text-sm text-muted border-s-2 border-ochre ps-4">{t.disclaimer}</p>
      <button type="button" onClick={() => setPhase("quiz")} className="group inline-flex items-center gap-3 rounded-full bg-ink px-8 py-4 text-paper hover:bg-ochre-deep">{t.start}<Arrow /></button>
    </div>
  );

  if (phase === "quiz") {
    const q = questions[idx];
    const cat = t.categories.find((c) => c.id === q.cat)!;
    return (
      <div>
        <div className="flex justify-between text-sm text-muted"><span>{t.question.replace("{current}", String(idx + 1)).replace("{total}", String(questions.length))}</span><span>{cat.name}</span></div>
        <div className="mt-3 h-px bg-line"><div className="h-px bg-ochre transition-all" style={{ width: `${(idx / questions.length) * 100}%` }} /></div>
        <p className="display mt-12 text-3xl md:text-4xl min-h-[6rem]" aria-live="polite">{q.q}</p>
        <div className="mt-10 grid gap-3 sm:grid-cols-5" role="group" aria-label={q.q}>
          {t.scale.map((label, v) => (
            <button key={label} type="button" onClick={() => answer(v)} aria-pressed={answers[q.key] === v} className={`rounded-2xl px-4 py-4 border text-sm transition-colors ${answers[q.key] === v ? "bg-ink text-paper border-ink" : "border-ink/25 hover:border-ink"}`}>{label}</button>
          ))}
        </div>
        {idx > 0 && <button type="button" onClick={() => setIdx(idx - 1)} className="mt-8 text-sm underline decoration-ochre underline-offset-4">{f.back}</button>}
      </div>
    );
  }

  return (
    <div className="rise">
      <p className="eyebrow">{t.resultsTitle}</p>
      <div className="mt-6 flex flex-wrap items-end gap-6">
        <span className="display text-8xl md:text-9xl text-ochre-deep">{overall}</span>
        <span className="pb-4 text-xl">/ 100 · {band}</span>
      </div>
      <p className="mt-4 text-sm text-muted">{t.disclaimer}</p>
      <h3 className="mt-14 font-semibold">{t.categoryScores}</h3>
      <ul className="mt-5 space-y-4">
        {t.categories.map((c) => (
          <li key={c.id}>
            <div className="flex justify-between text-sm"><span>{c.name}</span><span>{scores[c.id]}</span></div>
            <div className="mt-1.5 h-1.5 bg-line"><div className="h-1.5 bg-ochre" style={{ width: `${scores[c.id]}%` }} /></div>
          </li>
        ))}
      </ul>
      {strong.length > 0 && (<><h3 className="mt-14 font-semibold">{t.strengths}</h3><p className="mt-3 text-ink-soft">{strong.map((c) => c.name).join(" · ")}</p></>)}
      {weak.length > 0 && (
        <>
          <h3 className="mt-14 font-semibold">{t.improvements}</h3>
          <ol className="mt-5 space-y-6">
            {weak.map((c, i) => (
              <li key={c.id} className="border-t border-ink pt-4">
                <p className="display text-2xl"><span className="text-ochre me-2">{i + 1}.</span>{c.name}</p>
                <p className="mt-2 text-ink-soft leading-relaxed">{c.rec}</p>
              </li>
            ))}
          </ol>
        </>
      )}
      {suggested.length > 0 && (
        <>
          <h3 className="mt-14 font-semibold">{t.suggested}</h3>
          <ul className="mt-4 flex flex-wrap gap-3">
            {suggested.map((s) => <li key={s.slug}><Link href={`/${locale}/services/${s.slug}`} className="inline-block border border-ink/30 px-4 py-2 hover:border-ochre">{s.name}</Link></li>)}
          </ul>
        </>
      )}
      <div className="mt-14 flex flex-wrap gap-6 items-center">
        <CtaLink href={`/${locale}/start`} cta="start" location="audit_result">{cta.start}</CtaLink>
        <CtaLink href={`/${locale}/consultation`} cta="book" location="audit_result" variant="text">{cta.book}</CtaLink>
      </div>

      <div className="mt-16 bg-paper-deep p-8 md:p-10">
        <h3 className="display text-3xl">{t.emailTitle}</h3>
        <p className="mt-2 text-ink-soft text-sm">{t.emailText}</p>
        {mail === "sent" ? <p className="mt-6" role="status">{t.emailSent}</p> : (
          <form onSubmit={emailResults} noValidate className="mt-6 grid gap-6 md:grid-cols-2">
            <div><label className={labelCls} htmlFor="a-name">{f.name}</label><input id="a-name" className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className={labelCls} htmlFor="a-email">{f.email}</label><input id="a-email" type="email" dir="ltr" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <label className="md:col-span-2 flex items-start gap-3 text-sm"><input type="checkbox" checked={form.privacy_consent} onChange={(e) => setForm({ ...form, privacy_consent: e.target.checked })} className="mt-1 h-4 w-4 accent-[var(--color-ochre)]" /><span>{f.privacyConsent}</span></label>
            <label className="md:col-span-2 flex items-start gap-3 text-sm text-ink-soft"><input type="checkbox" checked={form.marketing_consent} onChange={(e) => setForm({ ...form, marketing_consent: e.target.checked })} className="mt-1 h-4 w-4 accent-[var(--color-ochre)]" /><span>{f.marketingConsent}</span></label>
            <div className="md:col-span-2"><Turnstile /></div>
            {err && <p className="md:col-span-2 text-sm text-red-900" role="alert">{err}</p>}
            <div className="md:col-span-2"><button type="submit" disabled={mail === "sending"} className="group inline-flex items-center gap-3 rounded-full bg-ink px-7 py-3.5 text-paper hover:bg-ochre-deep disabled:opacity-60">{mail === "sending" ? f.submitting : t.emailSubmit}<Arrow /></button></div>
          </form>
        )}
      </div>
      <button type="button" onClick={() => { setAnswers({}); setIdx(0); setPhase("quiz"); setMail("idle"); }} className="mt-10 text-sm underline decoration-ochre underline-offset-4">{t.retake}</button>
    </div>
  );
}
