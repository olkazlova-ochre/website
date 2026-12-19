import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import type { Dictionary } from "@/lib/dictionaries";
import { Logo } from "./Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileMenu } from "./MobileMenu";
import { CtaLink } from "./CtaLink";

export function Header({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const p = (s: string) => `/${locale}${s}`;
  const items = [
    { href: p("/studio"), label: dict.nav.studio },
    { href: p("/services"), label: dict.nav.services },
    { href: p("/work"), label: dict.nav.work },
    { href: p("/insights"), label: dict.nav.insights },
    { href: p("/resources"), label: dict.nav.resources },
    { href: p("/contact"), label: dict.nav.contact },
  ];
  return (
    <header className="sticky top-0 z-50 border-b border-line/60">
      {/* Blur lives on its own layer: a backdrop-filter on the header itself would trap the fixed mobile menu inside it. */}
      <div className="absolute inset-0 -z-10 bg-paper/80 backdrop-blur-xl" aria-hidden="true" />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 bg-ink text-paper px-3 py-2">
        {dict.nav.skip}
      </a>
      <div className="mx-auto flex h-[72px] max-w-[1320px] items-center justify-between gap-4 px-5 sm:px-6 lg:px-10">
        <Link href={p("")} aria-label="OCHRE" className="text-ink inline-flex min-h-11 items-center">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1 rounded-full border border-line px-2 py-1 text-[0.9rem]">
            {items.map((it) => (
              <li key={it.href}>
                <Link href={it.href} className="inline-flex min-h-9 items-center rounded-full px-4 text-ink-soft hover:bg-ink/5 hover:text-ink transition-colors">
                  {it.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-3 sm:gap-4">
          <LanguageSwitcher current={locale} label={dict.nav.language} />
          <div className="hidden lg:block">
            <CtaLink href={p("/start")} cta="start" location="header" className="!px-5 !py-2.5 text-sm">
              {dict.cta.start}
            </CtaLink>
          </div>
          <MobileMenu
            items={[{ href: p(""), label: dict.nav.home }, ...items]}
            labels={{ menu: dict.nav.menu, close: dict.nav.close }}
            cta={{ href: p("/start"), label: dict.cta.start }}
          />
        </div>
      </div>
    </header>
  );
}
