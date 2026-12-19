"use client";

import { useState } from "react";
import type { Dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { track } from "@/lib/analytics";

export function NewsletterForm({ locale, t, errors, source = "footer", tone = "dark" }: { locale: Locale; t: Dictionary["newsletter"]; errors: Dictionary["form"]["errors"]; source?: string; tone?: "dark" | "light" }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [hp, setHp] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "already" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setMsg(errors.email);
    if (!consent) return setMsg(errors.consent);
    setState("sending");
    setMsg("");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, language: locale, source, consent_text: t.consent, website_hp: hp }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "generic");
      setState(data.already ? "already" : "done");
      track("newsletter_subscribe", { source });
    } catch (err) {
      setState("error");
      const code = (err as Error).message;
      setMsg(code === "rate_limited" ? errors.rateLimited : code === "unavailable" ? errors.unavailable : errors.generic);
    }
  }

  const light = tone === "light";
  if (state === "done" || state === "already") return <p className={light ? "text-ink" : "text-paper"} role="status">{state === "done" ? t.success : t.already}</p>;
  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <div className={`flex border-b ${light ? "border-ink/40" : "border-paper/40"}`}>
        <label className="sr-only" htmlFor={`nl-${source}`}>{t.placeholder}</label>
        <input id={`nl-${source}`} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.placeholder} className={`flex-1 bg-transparent py-3 outline-none ${light ? "placeholder:text-muted" : "placeholder:text-paper/50 text-paper"}`} />
        <button type="submit" disabled={state === "sending"} className={`px-2 text-sm tracking-wide ${light ? "text-ochre-deep" : "text-ochre-light"} disabled:opacity-50`}>
          {t.submit}
        </button>
      </div>
      <input tabIndex={-1} aria-hidden="true" autoComplete="off" className="hidden" value={hp} onChange={(e) => setHp(e.target.value)} name="website_hp" />
      <label className={`flex items-start gap-2 text-xs ${light ? "text-muted" : "text-paper/70"}`}>
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-[var(--color-ochre)]" />
        <span>{t.consent}</span>
      </label>
      {msg && <p className="text-xs text-ochre-light" role="alert">{msg}</p>}
    </form>
  );
}
