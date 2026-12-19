import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import type { Dictionary } from "@/lib/dictionaries";
import { Logo } from "./Logo";
import { CtaLink } from "./CtaLink";
import { NewsletterForm } from "./forms/NewsletterForm";

export function Footer({ locale, dict, contact }: { locale: Locale; dict: Dictionary; contact: { whatsapp: string | null; telegram: string | null; email?: string } }) {
  const p = (s: string) => `/${locale}${s}`;
  const year = new Date().getFullYear();
  return (
    <footer className="relative overflow-hidden border-t border-line bg-paper text-ink">
      <div className="mx-auto max-w-[1320px] px-6 lg:px-10 pt-20 pb-10">
        <div className="grid gap-12 lg:grid-cols-12 border-b border-line pb-16">
          <div className="lg:col-span-6">
            <p className="display text-[2.2rem] sm:text-5xl md:text-6xl">{dict.cta.haveProject}</p>
            <div className="mt-8">
              <CtaLink href={p("/start")} cta="start_conversation" location="footer" variant="primary">
                {dict.cta.conversation}
              </CtaLink>
            </div>
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <p className="eyebrow">{dict.newsletter.title}</p>
            <p className="mt-3 text-ink-soft text-sm">{dict.newsletter.text}</p>
            <div className="mt-5">
              <NewsletterForm locale={locale} t={dict.newsletter} errors={dict.form.errors} tone="light" />
            </div>
          </div>
        </div>
        <div className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4 text-sm">
          <div>
            <Logo />
            <p className="mt-4 text-muted">{dict.footer.tagline}</p>
          </div>
          <div>
            <p className="mono text-muted mb-4">{dict.footer.explore}</p>
            <ul className="[&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center">
              <li><Link href={p("/services")} className="hover:text-ochre">{dict.nav.services}</Link></li>
              <li><Link href={p("/work")} className="hover:text-ochre">{dict.nav.work}</Link></li>
              <li><Link href={p("/insights")} className="hover:text-ochre">{dict.nav.insights}</Link></li>
              <li><Link href={p("/resources")} className="hover:text-ochre">{dict.nav.resources}</Link></li>
              <li><Link href={p("/audit")} className="hover:text-ochre">{dict.footer.audit}</Link></li>
            </ul>
          </div>
          <div>
            <p className="mono text-muted mb-4">{dict.footer.company}</p>
            <ul className="[&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center">
              <li><Link href={p("/studio")} className="hover:text-ochre">{dict.nav.studio}</Link></li>
              <li><Link href={p("/faq")} className="hover:text-ochre">{dict.footer.faq}</Link></li>
              <li><Link href={p("/consultation")} className="hover:text-ochre">{dict.footer.consultation}</Link></li>
              <li><Link href={p("/privacy")} className="hover:text-ochre">{dict.footer.privacy}</Link></li>
            </ul>
          </div>
          <div>
            <p className="mono text-muted mb-4">{dict.footer.connect}</p>
            <ul className="[&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center">
              <li><Link href={p("/contact")} className="hover:text-ochre">{dict.nav.contact}</Link></li>
              {contact.whatsapp && <li><a href={contact.whatsapp} target="_blank" rel="noopener noreferrer" className="hover:text-ochre">WhatsApp</a></li>}
              {contact.telegram && <li><a href={contact.telegram} target="_blank" rel="noopener noreferrer" className="hover:text-ochre">Telegram</a></li>}
              {contact.email && <li><a href={`mailto:${contact.email}`} className="hover:text-ochre" dir="ltr">{contact.email}</a></li>}
            </ul>
          </div>
        </div>
        <div className="border-t border-line pt-8 overflow-hidden" aria-hidden="true" dir="ltr">
          <Logo size="xl" className="text-[18.5vw] lg:text-[17rem] text-ink/90" />
        </div>
        <p className="mt-6 mono text-muted">© {year} OCHRE. {dict.footer.rights}</p>
      </div>
    </footer>
  );
}
