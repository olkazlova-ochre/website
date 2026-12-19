import { meta, resolve } from "@/lib/page";
import { Container, PageHero } from "@/components/ui";
import { CtaLink } from "@/components/CtaLink";

export const generateMetadata = ({ params }: PageProps<"/[lang]/faq">) => meta(params, "/faq", (d) => ({ title: d.faq.title, description: d.faq.lead }));

export default async function Faq({ params }: PageProps<"/[lang]/faq">) {
  const { locale, dict } = await resolve(params);
  const jsonLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: dict.faq.items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })) };
  return (
    <>
      <PageHero eyebrow="FAQ" title={dict.faq.title} lead={dict.faq.lead} />
      <Container className="py-20 max-w-4xl">
        <div className="divide-y divide-line border-y border-line">
          {dict.faq.items.map((i) => (
            <details key={i.q} className="group py-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-xl">
                {i.q}
                <span className="text-ochre text-2xl transition-transform group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="mt-4 text-ink-soft leading-relaxed text-lg">{i.a}</p>
            </details>
          ))}
        </div>
        <div className="mt-16 flex flex-wrap gap-6 items-center">
          <CtaLink href={`/${locale}/start`} cta="talk" location="faq">{dict.cta.talk}</CtaLink>
          <CtaLink href={`/${locale}/consultation`} cta="book" location="faq" variant="text">{dict.cta.book}</CtaLink>
        </div>
      </Container>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
