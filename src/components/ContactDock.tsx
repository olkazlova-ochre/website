"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/analytics";

type Props = {
  whatsappNumber: string | null;
  telegramUrl: string | null;
  formHref: string;
  messages: { base: string; about: string };
  topics: Record<string, string>;
  labels: { label: string; whatsapp: string; telegram: string; form: string; close: string };
};

/** Floating contact options. The WhatsApp message adapts to the page or service the visitor is on. */
export function ContactDock({ whatsappNumber, telegramUrl, formHref, messages, topics, labels }: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() || "";
  if (pathname.endsWith("/start")) return null;
  const slug = pathname.split("/").filter(Boolean).slice(-1)[0] || "";
  const topic = topics[slug];
  const text = topic ? messages.about.replace("{topic}", topic) : messages.base;
  const digits = (whatsappNumber || "").replace(/[^\d]/g, "");
  const wa = digits.length >= 7 ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : null;

  return (
    <div className="no-print fixed bottom-5 end-5 z-40 flex flex-col items-end gap-2">
      {open && (
        <div className="flex flex-col items-stretch gap-2 rise" role="menu">
          {wa && (
            <a role="menuitem" href={wa} target="_blank" rel="noopener noreferrer" onClick={() => track("whatsapp_click", { location: "dock", topic: slug })} className="rounded-full bg-paper-deep border border-line shadow-lg px-5 py-3 text-sm hover:border-ochre">
              {labels.whatsapp}
            </a>
          )}
          {telegramUrl && (
            <a role="menuitem" href={telegramUrl} target="_blank" rel="noopener noreferrer" onClick={() => track("telegram_click", { location: "dock" })} className="rounded-full bg-paper-deep border border-line shadow-lg px-5 py-3 text-sm hover:border-ochre">
              {labels.telegram}
            </a>
          )}
          <Link role="menuitem" href={formHref} onClick={() => track("cta_click", { cta: "start", location: "dock" })} className="rounded-full bg-ink text-paper shadow-lg px-5 py-3 text-sm hover:bg-ochre">
            {labels.form}
          </Link>
        </div>
      )}
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? labels.close : labels.label}
        onClick={() => setOpen(!open)}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-ochre text-paper shadow-xl transition-transform hover:scale-105"
      >
        {open ? (
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" strokeWidth="1.6" /></svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4V5z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>
        )}
      </button>
    </div>
  );
}
