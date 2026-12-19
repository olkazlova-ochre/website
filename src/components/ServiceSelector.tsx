"use client";

import { useState } from "react";
import type { Dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { CtaLink } from "./CtaLink";
import { track } from "@/lib/analytics";

const W = "websites-digital-products";
const map: Record<string, Record<string, string>> = {
  new: { nothing: "brand-identity", brand: W, both: W },
  refresh: { nothing: "brand-identity", brand: W, both: "brand-identity" },
  convert: { nothing: W, brand: W, both: W },
  product: { nothing: W, brand: W, both: W },
  data: { nothing: "data-presentations", brand: "data-presentations", both: "data-presentations" },
  pitch: { nothing: "data-presentations", brand: "data-presentations", both: "data-presentations" },
  event: { nothing: "creative-technology", brand: "creative-technology", both: "creative-technology" },
  wow: { nothing: "creative-technology", brand: "creative-technology", both: "creative-technology" },
};

export function ServiceSelector({ locale, t, services }: { locale: Locale; t: Dictionary["services"]["selector"]; services: { slug: string; name: string; short: string }[] }) {
  const [a, setA] = useState<string | null>(null);
  const [b, setB] = useState<string | null>(null);
  const result = a && b ? services.find((s) => s.slug === map[a][b]) : null;
  const opt = (active: boolean) => `text-start rounded-full px-5 py-3 border transition-colors ${active ? "bg-ink text-paper border-ink" : "border-ink/30 hover:border-ink"}`;
  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <p className="eyebrow">{t.label}</p>
        <h2 className="display mt-4 text-4xl md:text-5xl">{t.title}</h2>
        <p className="mt-4 text-ink-soft">{t.lead}</p>
      </div>
      <div className="lg:col-span-8 space-y-10">
        <fieldset>
          <legend className="font-semibold mb-4">{t.q1}</legend>
          <div className="flex flex-wrap gap-3">
            {t.q1Options.map((o) => <button type="button" key={o.id} aria-pressed={a === o.id} onClick={() => setA(o.id)} className={opt(a === o.id)}>{o.label}</button>)}
          </div>
        </fieldset>
        <fieldset>
          <legend className="font-semibold mb-4">{t.q2}</legend>
          <div className="flex flex-wrap gap-3">
            {t.q2Options.map((o) => (
              <button type="button" key={o.id} aria-pressed={b === o.id} onClick={() => { setB(o.id); if (a) track("service_selector", { situation: a, has: o.id }); }} className={opt(b === o.id)}>{o.label}</button>
            ))}
          </div>
        </fieldset>
        {result && (
          <div className="border-t border-ink pt-8 rise" aria-live="polite">
            <p className="eyebrow">{t.resultLabel}</p>
            <h3 className="display text-4xl mt-3">{result.name}</h3>
            <p className="mt-3 text-ink-soft max-w-xl">{result.short}</p>
            <div className="mt-6"><CtaLink href={`/${locale}/services/${result.slug}`} cta="selector_result" location="service_selector">{t.resultCta}</CtaLink></div>
          </div>
        )}
      </div>
    </div>
  );
}
