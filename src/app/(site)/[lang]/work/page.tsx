import { meta, resolve } from "@/lib/page";
import { Container, PageHero } from "@/components/ui";
import { CtaLink } from "@/components/CtaLink";

export const generateMetadata = ({ params }: PageProps<"/[lang]/work">) => meta(params, "/work", (d) => ({ title: d.work.title, description: d.work.lead }));

/**
 * Portfolio. Case studies are only published with real client permission,
 * so this page shows an honest empty state until projects are added.
 */
export default async function Work({ params }: PageProps<"/[lang]/work">) {
  const { locale, dict } = await resolve(params);
  return (
    <>
      <PageHero eyebrow={dict.nav.work} title={dict.work.title} lead={dict.work.lead} />
      <Container className="py-24 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="display text-4xl md:text-5xl">{dict.work.emptyTitle}</h2>
          <p className="mt-6 text-lg text-ink-soft leading-relaxed">{dict.work.emptyText}</p>
        </div>
        <div className="lg:col-span-4 lg:col-start-9 bg-paper-deep p-8 self-start">
          <p className="display text-3xl">{dict.cta.haveProject}</p>
          <div className="mt-6 flex flex-col gap-4 items-start">
            <CtaLink href={`/${locale}/start`} cta="discuss" location="work">{dict.cta.discuss}</CtaLink>
            <CtaLink href={`/${locale}/consultation`} cta="book" location="work" variant="text">{dict.cta.book}</CtaLink>
          </div>
        </div>
      </Container>
    </>
  );
}
