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
    <header className="sticky top-0 z-50 border-b border-line/70 bg-paper/90 backdrop-blur-md">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 bg-ink text-paper px-3 py-2">
        {dict.nav.skip}
      </a>
      <div className="mx-auto flex h-[72px] max-w-[1320px] items-center justify-between gap-6 px-6 lg:px-10">
        <Link href={p("")} aria-label="OCHRE — home" className="text-ink">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-8 text-[0.92rem]">
            {items.map((it) => (
              <li key={it.href}>
                <Link href={it.href} className="text-ink-soft hover:text-ochre-deep transition-colors">
                  {it.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-5">
          <LanguageSwitcher current={locale} label={dict.nav.language} />
          <div className="hidden lg:block">
            <CtaLink href={p("/start")} cta="start" location="header" className="!px-5 !py-2.5 text-sm">
              {dict.cta.start}
            </CtaLink>
          </div>
          <MobileMenu items={[{ href: p(""), label: dict.nav.home }, ...items]} labels={{ menu: dict.nav.menu, close: dict.nav.close }} cta={{ href: p("/start"), label: dict.cta.start }} />
        </div>
      </div>
    </header>
  );
}
