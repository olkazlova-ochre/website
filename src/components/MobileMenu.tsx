"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PlanetMark } from "./Logo";

export function MobileMenu({ items, labels, cta }: { items: { href: string; label: string }[]; labels: { menu: string; close: string }; cta: { href: string; label: string } }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);
  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-4 font-[family-name:var(--font-mono)] text-[0.72rem] uppercase tracking-[0.14em]"
      >
        <span className="relative block h-2.5 w-4" aria-hidden="true">
          <span className={`absolute inset-x-0 top-0 h-px bg-current transition-transform ${open ? "translate-y-[5px] rotate-45" : ""}`} />
          <span className={`absolute inset-x-0 bottom-0 h-px bg-current transition-transform ${open ? "-translate-y-[4px] -rotate-45" : ""}`} />
        </span>
        {open ? labels.close : labels.menu}
      </button>
      {open && (
        <div id="mobile-menu" className="fixed inset-x-0 top-[72px] bottom-0 z-40 overflow-y-auto overflow-x-hidden bg-paper px-5 sm:px-6 pt-8 pb-12">
          <PlanetMark size={0} className="pointer-events-none absolute -end-24 bottom-8 h-72 w-72 text-ink/20 opacity-30" />
          <ul className="relative">
            {items.map((it, i) => (
              <li key={it.href} className="border-b border-line">
                <Link href={it.href} onClick={() => setOpen(false)} className="flex min-h-16 items-baseline gap-4 py-3">
                  <span className="mono text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <span className="display text-[2rem] leading-tight">{it.label}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href={cta.href} onClick={() => setOpen(false)} className="relative mt-10 inline-flex min-h-12 items-center rounded-full bg-ochre px-7 py-4 font-medium text-paper">
            {cta.label}
          </Link>
        </div>
      )}
    </div>
  );
}
