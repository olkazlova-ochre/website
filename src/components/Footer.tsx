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
    <footer className="bg-ink text-paper">
      <div className="mx-auto max-w-[1320px] px-6 lg:px-10 pt-20 pb-10">
        <div className="grid gap-12 lg:grid-cols-12 border-b border-paper/15 pb-16">
          <div className="lg:col-span-6">
            <p className="display text-4xl md:text-6xl">{dict.cta.haveProject}</p>
            <div className="mt-8">
              <CtaLink href={p("/start")} cta="start_conversation" location="footer" variant="light">
                {dict.cta.conversation}
              </CtaLink>
            </div>
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <p className="eyebrow !text-ochre-light">{dict.newsletter.title}</p>
            <p className="mt-3 text-paper/70 text-sm">{dict.newsletter.text}</p>
            <div className="mt-5">
              <NewsletterForm locale={locale} t={dict.newsletter} errors={dict.form.errors} />
            </div>
          </div>
        </div>
        <div className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4 text-sm">
          <div>
            <Logo className="text-paper" />
            <p className="mt-4 text-paper/60">{dict.footer.tagline}</p>
          </div>
          <div>
            <p className="text-paper/50 mb-4">{dict.footer.explore}</p>
            <ul className="space-y-2">
              <li><Link href={p("/services")} className="hover:text-ochre-light">{dict.nav.services}</Link></li>
              <li><Link href={p("/work")} className="hover:text-ochre-light">{dict.nav.work}</Link></li>
              <li><Link href={p("/insights")} className="hover:text-ochre-light">{dict.nav.insights}</Link></li>
              <li><Link href={p("/resources")} className="hover:text-ochre-light">{dict.nav.resources}</Link></li>
              <li><Link href={p("/audit")} className="hover:text-ochre-light">{dict.footer.audit}</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-paper/50 mb-4">{dict.footer.company}</p>
            <ul className="space-y-2">
              <li><Link href={p("/studio")} className="hover:text-ochre-light">{dict.nav.studio}</Link></li>
              <li><Link href={p("/faq")} className="hover:text-ochre-light">{dict.footer.faq}</Link></li>
              <li><Link href={p("/consultation")} className="hover:text-ochre-light">{dict.footer.consultation}</Link></li>
              <li><Link href={p("/privacy")} className="hover:text-ochre-light">{dict.footer.privacy}</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-paper/50 mb-4">{dict.footer.connect}</p>
            <ul className="space-y-2">
              <li><Link href={p("/contact")} className="hover:text-ochre-light">{dict.nav.contact}</Link></li>
              {contact.whatsapp && <li><a href={contact.whatsapp} target="_blank" rel="noopener noreferrer" className="hover:text-ochre-light">WhatsApp</a></li>}
              {contact.telegram && <li><a href={contact.telegram} target="_blank" rel="noopener noreferrer" className="hover:text-ochre-light">Telegram</a></li>}
              {contact.email && <li><a href={`mailto:${contact.email}`} className="hover:text-ochre-light" dir="ltr">{contact.email}</a></li>}
            </ul>
          </div>
        </div>
        <p className="text-xs text-paper/40">© {year} OCHRE. {dict.footer.rights}</p>
      </div>
    </footer>
  );
}
