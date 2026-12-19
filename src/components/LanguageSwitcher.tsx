"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LOCALE_COOKIE, locales, localeNames, localeShort, swapLocale, type Locale } from "@/lib/i18n";
import { track } from "@/lib/analytics";

function saveLocale(l: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
}

export function LanguageSwitcher({ current, label, className = "" }: { current: Locale; label: string; className?: string }) {
  const pathname = usePathname() || `/${current}`;
  const choose = (l: Locale) => {
    saveLocale(l);
    track("language_select", { from: current, to: l });
  };
  return (
    <nav aria-label={label} className={`flex items-center gap-0.5 font-[family-name:var(--font-mono)] text-[0.72rem] tracking-[0.14em] ${className}`} dir="ltr">
      {locales.map((l, i) => (
        <span key={l} className="flex items-center">
          {i > 0 && <span className="text-muted/50" aria-hidden="true">·</span>}
          <Link
            href={swapLocale(pathname, l)}
            hrefLang={l}
            lang={l}
            onClick={() => choose(l)}
            aria-current={l === current ? "true" : undefined}
            title={localeNames[l]}
            className={`inline-flex min-h-11 min-w-8 items-center justify-center px-1 transition-colors ${l === current ? "text-ochre font-medium" : "text-muted hover:text-ink"}`}
          >
            {localeShort[l]}
            <span className="sr-only"> — {localeNames[l]}</span>
          </Link>
        </span>
      ))}
    </nav>
  );
}
