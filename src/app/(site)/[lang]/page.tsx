import Link from "next/link";
import { meta, resolve } from "@/lib/page";
import { listPosts } from "@/lib/blog/data";
import { formatDate, readingTime } from "@/lib/native/format";
import { polish } from "@/lib/native/typography";
import { Container, SectionLabel, CardLink } from "@/components/ui";
import { CtaLink } from "@/components/CtaLink";

export const revalidate = 600;

export const generateMetadata = ({ params }: PageProps<"/[lang]">) => meta(params, "/", (d) => d.seo.home, { absoluteTitle: true, rss: true });

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { locale, dict } = await resolve(params);
  const posts = (await listPosts(locale, 4)).slice(0, 4);
  const h = dict.home;
  const p = (s: string) => `/${locale}${s}`;
  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-0 grain opacity-60" aria-hidden="true" />
        <div aria-hidden="true" className="absolute -end-40 -top-40 h-[520px] w-[520px] rounded-full bg-ochre/15 blur-3xl" />
        <Container className="relative pt-24 pb-24 md:pt-36 md:pb-32">
          <p className="eyebrow rise">{h.eyebrow}</p>
          <h1 className="display mt-6 max-w-6xl text-[3.25rem] sm:text-7xl lg:text-[7.25rem] rise rise-2">{h.title}</h1>
          <div className="mt-10 grid gap-10 lg:grid-cols-12 rise rise-3">
            <p className="lg:col-span-6 text-lg md:text-xl text-ink-soft leading-relaxed">{h.lead}</p>
            <div className="lg:col-span-5 lg:col-start-8 flex flex-wrap items-center gap-6 lg:justify-end self-end">
              <CtaLink href={p("/start")} cta="start" location="home_hero">{dict.cta.start}</CtaLink>
              <CtaLink href={p("/work")} cta="explore" location="home_hero" variant="text">{dict.cta.explore}</CtaLink>
            </div>
          </div>
        </Container>
      </section>

      <section>
        <Container className="py-24 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4"><SectionLabel n="01">{h.introLabel}</SectionLabel></div>
          <div className="lg:col-span-8">
            <h2 className="display text-4xl md:text-6xl">{h.introTitle}</h2>
            <p className="mt-6 max-w-2xl text-lg text-ink-soft leading-relaxed">{h.introText}</p>
            <div className="mt-8"><CtaLink href={p("/studio")} cta="studio" location="home_intro" variant="text">{dict.nav.studio}</CtaLink></div>
          </div>
        </Container>
      </section>

      <section className="border-t border-line">
        <Container className="py-24">
          <div className="grid gap-10 lg:grid-cols-12 mb-14">
            <div className="lg:col-span-4"><SectionLabel>{h.audienceLabel}</SectionLabel></div>
            <h2 className="lg:col-span-8 display text-4xl md:text-6xl">{h.audienceTitle}</h2>
          </div>
          <ul className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {h.audiences.map((a) => (
              <li key={a.title} className="border-t border-ink pt-6">
                <h3 className="text-lg font-semibold">{a.title}</h3>
                <p className="mt-2 text-ink-soft leading-relaxed">{a.text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="bg-paper-deep">
        <Container className="py-24">
          <div className="grid gap-10 lg:grid-cols-12 mb-14">
            <div className="lg:col-span-4"><SectionLabel n="02">{h.servicesLabel}</SectionLabel></div>
            <div className="lg:col-span-8">
              <h2 className="display text-4xl md:text-6xl">{h.servicesTitle}</h2>
              <p className="mt-4 text-ink-soft text-lg">{h.servicesLead}</p>
            </div>
          </div>
          <div className="grid gap-x-12 md:grid-cols-2">
            {dict.services.items.map((s, i) => (
              <CardLink key={s.slug} href={p(`/services/${s.slug}`)} title={s.name} text={s.short} meta={`0${i + 1}`} />
            ))}
          </div>
          <div className="mt-10"><CtaLink href={p("/services")} cta="capabilities" location="home_services" variant="secondary">{dict.cta.capabilities}</CtaLink></div>
        </Container>
      </section>

      <section>
        <Container className="py-24">
          <div className="grid gap-10 lg:grid-cols-12 mb-14">
            <div className="lg:col-span-4"><SectionLabel n="03">{h.approachLabel}</SectionLabel></div>
            <h2 className="lg:col-span-8 display text-4xl md:text-6xl">{h.approachTitle}</h2>
          </div>
          <ol className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {h.approach.map((step, i) => (
              <li key={step.title} className="border-t border-ink pt-6">
                <span className="display text-5xl text-ochre">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-ink-soft leading-relaxed">{step.text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section className="border-y border-line">
        <Container className="py-24 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4"><SectionLabel n="04">{h.workLabel}</SectionLabel></div>
          <div className="lg:col-span-8">
            <h2 className="display text-4xl md:text-6xl">{dict.work.emptyTitle}</h2>
            <p className="mt-6 max-w-2xl text-lg text-ink-soft leading-relaxed">{dict.work.emptyText}</p>
            <p className="mt-10 display text-3xl">{dict.cta.haveProject}</p>
            <div className="mt-6 flex flex-wrap gap-6 items-center">
              <CtaLink href={p("/start")} cta="discuss" location="home_work">{dict.cta.discuss}</CtaLink>
              <CtaLink href={p("/consultation")} cta="book" location="home_work" variant="text">{dict.cta.book}</CtaLink>
            </div>
          </div>
        </Container>
      </section>

      <section className="bg-ink text-paper">
        <Container className="py-24 grid gap-10 lg:grid-cols-12 items-end">
          <div className="lg:col-span-7">
            <p className="eyebrow !text-ochre-light">{h.auditLabel}</p>
            <h2 className="display mt-5 text-4xl md:text-6xl">{h.auditTitle}</h2>
            <p className="mt-6 text-paper/70 text-lg max-w-xl">{h.auditText}</p>
          </div>
          <div className="lg:col-span-4 lg:col-start-9">
            <CtaLink href={p("/audit")} cta="audit" location="home_audit" variant="light">{dict.cta.takeAudit}</CtaLink>
          </div>
        </Container>
      </section>

      <section>
        <Container className="py-24">
          <div className="grid gap-10 lg:grid-cols-12 mb-12">
            <div className="lg:col-span-4"><SectionLabel n="05">{h.resourcesLabel}</SectionLabel></div>
            <div className="lg:col-span-8">
              <h2 className="display text-4xl md:text-6xl">{h.resourcesTitle}</h2>
              <p className="mt-4 text-ink-soft text-lg">{h.resourcesText}</p>
            </div>
          </div>
          <div className="grid gap-x-10 md:grid-cols-3">
            {dict.resources.items.map((r) => (
              <CardLink key={r.slug} href={p(`/resources/${r.slug}`)} title={r.title} text={r.value} />
            ))}
          </div>
        </Container>
      </section>

      {posts.length > 0 && <section className="bg-paper-deep">
        <Container className="py-24">
          <div className="flex items-end justify-between gap-6 mb-12">
            <h2 className="display text-4xl md:text-6xl">{h.blogTitle}</h2>
            <Link href={p("/blog")} className="text-sm underline decoration-ochre underline-offset-4">{dict.cta.readMore}</Link>
          </div>
          <div className="grid gap-x-12 md:grid-cols-2">
            {posts.map((a) => (
              <CardLink key={a.id} href={p(`/blog/${a.slug}`)} title={polish(a.title, locale)} text={polish(a.excerpt || a.description, locale)} meta={`${formatDate(locale, a.published_at)} · ${readingTime(locale, a.reading_minutes)}`} />
            ))}
          </div>
        </Container>
      </section>}

      <section>
        <Container className="py-28 text-center">
          <h2 className="display text-5xl md:text-7xl max-w-4xl mx-auto">{h.closingTitle}</h2>
          <p className="mt-6 text-lg text-ink-soft max-w-xl mx-auto">{h.closingText}</p>
          <div className="mt-10 flex justify-center"><CtaLink href={p("/start")} cta="start" location="home_closing">{dict.cta.start}</CtaLink></div>
        </Container>
      </section>
    </>
  );
}
