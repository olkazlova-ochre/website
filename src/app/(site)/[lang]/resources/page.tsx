import { meta, resolve } from "@/lib/page";
import { Container, PageHero, CardLink } from "@/components/ui";
import { CtaLink } from "@/components/CtaLink";

export const generateMetadata = ({ params }: PageProps<"/[lang]/resources">) => meta(params, "/resources", (d) => ({ title: d.resources.title, description: d.resources.lead }));

export default async function Resources({ params }: PageProps<"/[lang]/resources">) {
  const { locale, dict } = await resolve(params);
  return (
    <>
      <PageHero eyebrow={dict.nav.resources} title={dict.resources.title} lead={dict.resources.lead} />
      <Container className="py-20 grid gap-x-10 md:grid-cols-3">
        {dict.resources.items.map((r) => <CardLink key={r.slug} href={`/${locale}/resources/${r.slug}`} title={r.title} text={r.summary} />)}
      </Container>
      <section className="bg-ink text-paper">
        <Container className="py-20 grid gap-8 md:grid-cols-2 items-end">
          <div>
            <p className="eyebrow !text-ochre-light">{dict.home.auditLabel}</p>
            <h2 className="display mt-4 text-4xl md:text-5xl">{dict.home.auditTitle}</h2>
          </div>
          <div className="md:justify-self-end"><CtaLink href={`/${locale}/audit`} cta="audit" location="resources" variant="light">{dict.cta.takeAudit}</CtaLink></div>
        </Container>
      </section>
    </>
  );
}
