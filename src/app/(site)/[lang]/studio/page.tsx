import { meta, resolve } from "@/lib/page";
import { Container, PageHero, SectionLabel } from "@/components/ui";
import { CtaLink } from "@/components/CtaLink";

export const generateMetadata = ({ params }: PageProps<"/[lang]/studio">) => meta(params, "/studio", (d) => ({ title: d.nav.studio, description: d.studio.lead }));

export default async function Studio({ params }: PageProps<"/[lang]/studio">) {
  const { locale, dict } = await resolve(params);
  const s = dict.studio;
  return (
    <>
      <PageHero eyebrow={dict.nav.studio} title={s.title} lead={s.lead} />
      <Container className="py-24 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4"><SectionLabel>{s.storyLabel}</SectionLabel></div>
        <div className="lg:col-span-7 space-y-6 text-lg text-ink-soft leading-relaxed">
          {s.story.map((t) => <p key={t}>{t}</p>)}
        </div>
      </Container>
      <section className="bg-paper-deep">
        <Container className="py-24">
          <SectionLabel>{s.principlesLabel}</SectionLabel>
          <div className="mt-12 grid gap-10 md:grid-cols-2">
            {s.principles.map((pr, i) => (
              <div key={pr.title} className="border-t border-ink pt-6">
                <span className="text-ochre text-sm">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="display text-3xl mt-2">{pr.title}</h3>
                <p className="mt-3 text-ink-soft leading-relaxed">{pr.text}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>
      <Container className="py-24 grid gap-10 lg:grid-cols-12 items-end">
        <div className="lg:col-span-7">
          <SectionLabel>{s.languagesLabel}</SectionLabel>
          <p className="mt-6 display text-3xl md:text-4xl leading-tight">{s.languagesText}</p>
        </div>
        <div className="lg:col-span-4 lg:col-start-9">
          <CtaLink href={`/${locale}/start`} cta="work_together" location="studio">{dict.cta.workTogether}</CtaLink>
        </div>
      </Container>
    </>
  );
}
