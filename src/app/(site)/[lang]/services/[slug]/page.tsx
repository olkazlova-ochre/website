import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/dictionaries";
import { alternates, hasLocale, locales, ogLocale, siteUrl } from "@/lib/i18n";
import { JsonLd, breadcrumbs, faqPage } from "@/lib/seo";
import { resolve } from "@/lib/page";
import { getPublicSettings } from "@/lib/server/db";
import { whatsappLink } from "@/lib/contact";
import { Container, PageHero, SectionLabel, CardLink } from "@/components/ui";
import { CtaLink } from "@/components/CtaLink";
import type { Metadata } from "next";

export function generateStaticParams() {
  return locales.flatMap((lang) => getDictionary(lang).services.items.map((s) => ({ lang, slug: s.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/services/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const s = getDictionary(lang).services.items.find((x) => x.slug === slug);
  if (!s) return {};
  return { title: s.seoTitle, description: s.seoDescription, alternates: alternates(lang, `/services/${slug}`), openGraph: { title: s.seoTitle, description: s.seoDescription, locale: ogLocale[lang], url: `${siteUrl()}/${lang}/services/${slug}` } };
}

export default async function ServicePage({ params }: PageProps<"/[lang]/services/[slug]">) {
  const { slug } = await params;
  const { locale, dict } = await resolve(params);
  const s = dict.services.items.find((x) => x.slug === slug);
  if (!s) notFound();
  const settings = await getPublicSettings();
  const wa = whatsappLink(settings.contact?.whatsapp_number, dict.whatsapp.messageAbout.replace("{topic}", s.name));
  const p = (x: string) => `/${locale}${x}`;
  const others = dict.services.items.filter((x) => x.slug !== slug);
  return (
    <>
      <PageHero eyebrow={dict.nav.services} title={s.name} lead={s.intro}>
        <div className="flex flex-wrap gap-6 items-center">
          <CtaLink href={p(`/start?service=${s.ids.join(",")}`)} cta="requirements" location={`service_${slug}`}>{dict.cta.requirements}</CtaLink>
          {wa && <CtaLink href={wa} external cta="whatsapp" location={`service_${slug}`} variant="text">WhatsApp</CtaLink>}
        </div>
      </PageHero>
      <Container className="py-24 grid gap-16 lg:grid-cols-2">
        <div>
          <SectionLabel>{dict.services.deliverablesLabel}</SectionLabel>
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {s.deliverables.map((d) => <li key={d} className="py-4 text-lg">{d}</li>)}
          </ul>
        </div>
        <div>
          <SectionLabel>{dict.services.forLabel}</SectionLabel>
          <ul className="mt-8 space-y-5">
            {s.forWhom.map((d) => (
              <li key={d} className="flex gap-4 text-lg"><span className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full bg-ochre" aria-hidden="true" />{d}</li>
            ))}
          </ul>
          <div className="mt-12 bg-paper-deep p-8">
            <p className="display text-3xl">{dict.cta.haveProject}</p>
            <div className="mt-6 flex flex-wrap gap-6 items-center">
              <CtaLink href={p("/consultation")} cta="book" location={`service_${slug}`} variant="secondary">{dict.cta.book}</CtaLink>
            </div>
          </div>
        </div>
      </Container>
      {s.faq.length > 0 && (
        <Container className="pb-24 max-w-4xl">
          <SectionLabel>{dict.services.faqLabel}</SectionLabel>
          <div className="mt-8 divide-y divide-line border-y border-line">
            {s.faq.map((f) => (
              <details key={f.q} className="group py-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-xl">
                  {f.q}
                  <span className="text-ochre text-2xl transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="mt-4 text-ink-soft leading-relaxed text-lg">{f.a}</p>
              </details>
            ))}
          </div>
        </Container>
      )}
      <section className="bg-paper-deep">
        <Container className="py-20">
          <SectionLabel>{dict.services.relatedLabel}</SectionLabel>
          <div className="mt-8 grid gap-x-10 md:grid-cols-3">
            {others.map((o) => <CardLink key={o.slug} href={p(`/services/${o.slug}`)} title={o.name} text={o.short} />)}
          </div>
        </Container>
      </section>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Service",
            name: s.name,
            serviceType: s.name,
            description: s.intro,
            url: `${siteUrl()}/${locale}/services/${slug}`,
            provider: { "@id": `${siteUrl()}/#organization` },
            areaServed: "Worldwide",
            availableLanguage: ["en", "ru", "ar"],
          },
          faqPage(s.faq),
          breadcrumbs(locale, dict, [{ name: dict.nav.services, path: "/services" }, { name: s.name, path: `/services/${slug}` }]),
        ]}
      />
    </>
  );
}
