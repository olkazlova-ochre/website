import { meta, resolve } from "@/lib/page";
import { getPublicSettings } from "@/lib/server/db";
import { telegramLink, whatsappLink } from "@/lib/contact";
import { Container, PageHero } from "@/components/ui";
import { CtaLink } from "@/components/CtaLink";

export const generateMetadata = ({ params }: PageProps<"/[lang]/contact">) => meta(params, "/contact", (d) => ({ title: d.nav.contact, description: d.contact.lead }));

export default async function Contact({ params }: PageProps<"/[lang]/contact">) {
  const { locale, dict } = await resolve(params);
  const c = (await getPublicSettings()).contact || {};
  const wa = whatsappLink(c.whatsapp_number, dict.whatsapp.message);
  const tg = telegramLink(c.telegram_bot_username || c.telegram_username);
  const t = dict.contact;
  const card = "border-t border-ink pt-6 pb-10";
  return (
    <>
      <PageHero eyebrow={dict.nav.contact} title={t.title} lead={t.lead} />
      <Container className="py-20 grid gap-x-12 gap-y-6 md:grid-cols-2">
        <div className={`${card} md:col-span-2 grid gap-6 md:grid-cols-2 items-end`}>
          <div>
            <h2 className="display text-4xl">{t.formTitle}</h2>
            <p className="mt-3 text-ink-soft max-w-md">{t.formText}</p>
          </div>
          <div className="md:justify-self-end"><CtaLink href={`/${locale}/start`} cta="start" location="contact">{dict.cta.start}</CtaLink></div>
        </div>
        <div className={card}>
          <h2 className="display text-3xl">{t.whatsappTitle}</h2>
          <p className="mt-2 text-ink-soft">{t.whatsappText}</p>
          <div className="mt-5">{wa ? <CtaLink href={wa} external cta="whatsapp" location="contact" variant="secondary">{t.whatsappTitle}</CtaLink> : <span className="text-muted text-sm">{t.notConfigured}</span>}</div>
        </div>
        <div className={card}>
          <h2 className="display text-3xl">{t.telegramTitle}</h2>
          <p className="mt-2 text-ink-soft">{t.telegramText}</p>
          <div className="mt-5">{tg ? <CtaLink href={tg} external cta="telegram" location="contact" variant="secondary">{t.telegramTitle}</CtaLink> : <span className="text-muted text-sm">{t.notConfigured}</span>}</div>
        </div>
        <div className={card}>
          <h2 className="display text-3xl">{t.consultationTitle}</h2>
          <p className="mt-2 text-ink-soft">{t.consultationText}</p>
          <div className="mt-5"><CtaLink href={`/${locale}/consultation`} cta="book" location="contact" variant="secondary">{dict.cta.book}</CtaLink></div>
        </div>
        {c.email && (
          <div className={card}>
            <h2 className="display text-3xl">{t.emailTitle}</h2>
            <a href={`mailto:${c.email}`} className="mt-4 inline-block text-xl underline decoration-ochre underline-offset-4" dir="ltr">{c.email}</a>
          </div>
        )}
        <p className="md:col-span-2 text-sm text-muted">{t.responseNote}</p>
      </Container>
    </>
  );
}
