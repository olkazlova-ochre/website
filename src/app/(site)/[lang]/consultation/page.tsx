import { meta, resolve } from "@/lib/page";
import { getPublicSettings } from "@/lib/server/db";
import { Container } from "@/components/ui";
import { CtaLink } from "@/components/CtaLink";
import { ConsultationForm } from "@/components/forms/ConsultationForm";

export const generateMetadata = ({ params }: PageProps<"/[lang]/consultation">) => meta(params, "/consultation", (d) => ({ title: d.consultation.title, description: d.consultation.lead }));

export default async function Consultation({ params }: PageProps<"/[lang]/consultation">) {
  const { locale, dict } = await resolve(params);
  const t = dict.consultation;
  const booking = (await getPublicSettings()).contact?.booking_url;
  const safeBooking = booking && /^https:\/\/(cal\.com|app\.cal\.com|calendly\.com)\//.test(booking) ? booking : null;
  return (
    <Container className="py-16 md:py-24 grid gap-12 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <p className="eyebrow">{dict.footer.consultation}</p>
        <h1 className="display mt-5 text-5xl md:text-6xl">{t.title}</h1>
        <p className="mt-6 text-lg text-ink-soft">{t.lead}</p>
        <p className="mt-10 font-semibold">{t.expectTitle}</p>
        <ul className="mt-4 space-y-3">
          {t.expect.map((x) => <li key={x} className="flex gap-3 text-ink-soft"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ochre" aria-hidden="true" />{x}</li>)}
        </ul>
        {safeBooking && <div className="mt-10"><CtaLink href={safeBooking} external cta="book_online" location="consultation">{t.bookOnline}</CtaLink></div>}
      </div>
      <div className="lg:col-span-6 lg:col-start-7">
        <h2 className="display text-3xl mb-8">{t.requestTitle}</h2>
        <ConsultationForm locale={locale} t={t} f={dict.form} privacyHref={`/${locale}/privacy`} />
      </div>
    </Container>
  );
}
