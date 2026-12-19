"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function MobileMenu({ items, labels, cta }: { items: { href: string; label: string }[]; labels: { menu: string; close: string }; cta: { href: string; label: string } }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <div className="lg:hidden">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-menu" className="text-sm tracking-wide py-2">
        {open ? labels.close : labels.menu}
      </button>
      {open && (
        <div id="mobile-menu" className="fixed inset-x-0 top-[72px] bottom-0 z-40 bg-paper px-6 py-10 overflow-y-auto">
          <ul className="space-y-5">
            {items.map((it) => (
              <li key={it.href}>
                <Link href={it.href} onClick={() => setOpen(false)} className="display text-4xl">
                  {it.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href={cta.href} onClick={() => setOpen(false)} className="mt-10 inline-block bg-ink text-paper px-7 py-4">
            {cta.label}
          </Link>
        </div>
      )}
    </div>
  );
}
