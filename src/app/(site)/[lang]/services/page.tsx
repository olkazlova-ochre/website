import { meta, resolve } from "@/lib/page";
import { Container, PageHero, CardLink } from "@/components/ui";
import { CtaLink } from "@/components/CtaLink";
import { ServiceSelector } from "@/components/ServiceSelector";

export const generateMetadata = ({ params }: PageProps<"/[lang]/services">) => meta(params, "/services", (d) => ({ title: d.services.title, description: d.services.lead }));

export default async function Services({ params }: PageProps<"/[lang]/services">) {
  const { locale, dict } = await resolve(params);
  const p = (s: string) => `/${locale}${s}`;
  return (
    <>
      <PageHero eyebrow={dict.nav.services} title={dict.services.title} lead={dict.services.lead} />
      <Container className="py-20">
        <div className="grid gap-x-12 md:grid-cols-2">
          {dict.services.items.map((s, i) => (
            <div key={s.slug}>
              <CardLink href={p(`/services/${s.slug}`)} title={s.name} text={s.short} meta={`0${i + 1}`} />
            </div>
          ))}
        </div>
      </Container>
      <section className="bg-paper-deep">
        <Container className="py-24">
          <ServiceSelector locale={locale} t={dict.services.selector} services={dict.services.items.map((s) => ({ slug: s.slug, name: s.name, short: s.short }))} />
        </Container>
      </section>
      <Container className="py-24 flex flex-col md:flex-row gap-8 md:items-end justify-between">
        <h2 className="display text-4xl md:text-6xl max-w-2xl">{dict.cta.haveProject}</h2>
        <CtaLink href={p("/start")} cta="requirements" location="services">{dict.cta.requirements}</CtaLink>
      </Container>
    </>
  );
}
