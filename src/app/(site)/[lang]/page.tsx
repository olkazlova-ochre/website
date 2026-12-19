import Link from "next/link";
import { meta, resolve } from "@/lib/page";
import { listPosts } from "@/lib/blog/data";
import { formatDate, readingTime } from "@/lib/native/format";
import { polish } from "@/lib/native/typography";
import { Container, SectionLabel, CardLink, Orbits } from "@/components/ui";
import { CtaLink, Arrow } from "@/components/CtaLink";
import { PlanetMark } from "@/components/Logo";

/** Sets the last word of a headline in the italic accent face. */
function Accented({ text }: { text: string }) {
  const i = text.trimEnd().lastIndexOf(" ");
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i + 1)}
      <span className="accent">{text.slice(i + 1)}</span>
    </>
  );
}

function HeroPlanet() {
  return (
    <svg viewBox="0 0 600 600" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id="hp-body" cx="38%" cy="34%" r="70%">
          <stop offset="0" stopColor="#F0B56B" />
          <stop offset="0.45" stopColor="#B8642A" />
          <stop offset="1" stopColor="#3A1215" />
        </radialGradient>
        <radialGradient id="hp-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0.55" stopColor="#E09A4C" stopOpacity="0.22" />
          <stop offset="1" stopColor="#E09A4C" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className="halo" cx="300" cy="300" r="300" fill="url(#hp-halo)" />
      <circle cx="300" cy="300" r="210" fill="url(#hp-body)" />
      <g className="orb" fill="none" stroke="#EDE6DA" strokeOpacity="0.35">
        <ellipse cx="300" cy="300" rx="270" ry="70" />
        <ellipse cx="300" cy="300" rx="270" ry="140" transform="rotate(30 300 300)" />
        <ellipse cx="300" cy="300" rx="250" ry="110" transform="rotate(-40 300 300)" />
        <circle cx="570" cy="300" r="5" fill="#E09A4C" stroke="none" />
      </g>
    </svg>
  );
}

export const revalidate = 600;

export const generateMetadata = ({ params }: PageProps<"/[lang]">) => meta(params, "/", (d) => d.seo.home, { absoluteTitle: true, rss: true });

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { locale, dict } = await resolve(params);
  const posts = (await listPosts(locale, 4)).slice(0, 4);
  const h = dict.home;
  const p = (s: string) => `/${locale}${s}`;
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-0 grain opacity-50" aria-hidden="true" />
        <Container className="relative grid items-center gap-6 pt-14 pb-20 md:pt-24 md:pb-28 lg:grid-cols-12">
          <div className="relative z-10 lg:col-span-7">
            <p className="eyebrow rise flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-ochre" aria-hidden="true" />
              {h.eyebrow}
            </p>
            <h1 className="display mt-7 text-[2.55rem] sm:text-6xl lg:text-[5.4rem] rise rise-2">
              <Accented text={h.title} />
            </h1>
            <p className="mt-8 max-w-xl text-lg md:text-xl text-ink-soft leading-relaxed rise rise-3">{h.lead}</p>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4 rise rise-3">
              <CtaLink href={p("/start")} cta="start" location="home_hero">{dict.cta.start}</CtaLink>
              <CtaLink href={p("/work")} cta="explore" location="home_hero" variant="secondary">{dict.cta.explore}</CtaLink>
            </div>
          </div>
          <div className="relative order-first mx-auto w-[64%] max-w-[260px] sm:max-w-[360px] lg:order-none lg:col-span-5 lg:w-full lg:max-w-none rise">
            <div className="aspect-square">
              <HeroPlanet />
            </div>
            <p className="mono absolute bottom-[6%] start-0 hidden text-muted lg:block">OBJ. 01 · OCHRE</p>
          </div>
        </Container>
      </section>

      {/* Studio */}
      <section>
        <Container className="py-24 md:py-32 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4"><SectionLabel n="01">{h.introLabel}</SectionLabel></div>
          <div className="lg:col-span-8">
            <h2 className="display text-[2rem] sm:text-5xl md:text-6xl"><Accented text={h.introTitle} /></h2>
            <p className="mt-6 max-w-2xl text-lg text-ink-soft leading-relaxed">{h.introText}</p>
            <div className="mt-8"><CtaLink href={p("/studio")} cta="studio" location="home_intro" variant="text">{dict.nav.studio}</CtaLink></div>
          </div>
        </Container>
      </section>

      {/* Audience */}
      <section className="border-t border-line">
        <Container className="py-24 md:py-32">
          <div className="grid gap-10 lg:grid-cols-12 mb-14">
            <div className="lg:col-span-4"><SectionLabel>{h.audienceLabel}</SectionLabel></div>
            <h2 className="lg:col-span-8 display text-[2rem] sm:text-5xl md:text-6xl"><Accented text={h.audienceTitle} /></h2>
          </div>
          <ul className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line md:grid-cols-2 lg:grid-cols-4">
            {h.audiences.map((a, i) => (
              <li key={a.title} className="bg-paper p-7 md:p-8">
                <span className="mono text-ochre">{String(i + 1).padStart(2, "0")} /</span>
                <h3 className="display mt-8 text-2xl">{a.title}</h3>
                <p className="mt-3 text-ink-soft leading-relaxed">{a.text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Services */}
      <section className="border-t border-line bg-paper-deep">
        <Container className="py-24 md:py-32">
          <div className="grid gap-10 lg:grid-cols-12 mb-14">
            <div className="lg:col-span-4"><SectionLabel n="02">{h.servicesLabel}</SectionLabel></div>
            <div className="lg:col-span-8">
              <h2 className="display text-[2rem] sm:text-5xl md:text-6xl"><Accented text={h.servicesTitle} /></h2>
              <p className="mt-4 text-ink-soft text-lg">{h.servicesLead}</p>
            </div>
          </div>
          <ul className="border-b border-line">
            {dict.services.items.map((s, i) => (
              <li key={s.slug} className="border-t border-line">
                <Link href={p(`/services/${s.slug}`)} className="group grid items-baseline gap-3 py-8 md:grid-cols-12 md:gap-8">
                  <span className="mono text-ochre md:col-span-1">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="display text-2xl sm:text-3xl md:col-span-5 md:text-[2.35rem] transition-colors group-hover:text-ochre">{s.name}</h3>
                  <p className="text-ink-soft leading-relaxed md:col-span-5">{s.short}</p>
                  <span className="hidden md:col-span-1 md:flex md:justify-end text-ochre"><Arrow /></span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-12"><CtaLink href={p("/services")} cta="capabilities" location="home_services" variant="secondary">{dict.cta.capabilities}</CtaLink></div>
        </Container>
      </section>

      {/* Approach */}
      <section className="relative overflow-hidden">
        <Orbits className="absolute -start-64 top-10 h-[620px] w-[620px] opacity-50 hidden md:block" />
        <Container className="relative py-24 md:py-32">
          <div className="grid gap-10 lg:grid-cols-12 mb-14">
            <div className="lg:col-span-4"><SectionLabel n="03">{h.approachLabel}</SectionLabel></div>
            <h2 className="lg:col-span-8 display text-[2rem] sm:text-5xl md:text-6xl"><Accented text={h.approachTitle} /></h2>
          </div>
          <ol className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line md:grid-cols-2 lg:grid-cols-4">
            {h.approach.map((step, i) => (
              <li key={step.title} className="bg-paper p-7 md:p-8">
                <span className="mono text-ochre">{String(i + 1).padStart(2, "0")} /</span>
                <h3 className="display mt-8 text-2xl">{step.title}</h3>
                <p className="mt-3 text-ink-soft leading-relaxed">{step.text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* Work */}
      <section className="border-y border-line">
        <Container className="py-24 md:py-32 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4"><SectionLabel n="04">{h.workLabel}</SectionLabel></div>
          <div className="lg:col-span-8">
            <h2 className="display text-[2rem] sm:text-5xl md:text-6xl">{dict.work.emptyTitle}</h2>
            <p className="mt-6 max-w-2xl text-lg text-ink-soft leading-relaxed">{dict.work.emptyText}</p>
            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-4 items-center">
              <CtaLink href={p("/start")} cta="discuss" location="home_work">{dict.cta.discuss}</CtaLink>
              <CtaLink href={p("/consultation")} cta="book" location="home_work" variant="text">{dict.cta.book}</CtaLink>
            </div>
          </div>
        </Container>
      </section>

      {/* Audit: the bone band */}
      <section className="bg-ink text-paper">
        <Container className="py-24 md:py-28 grid gap-10 lg:grid-cols-12 items-end">
          <div className="lg:col-span-8">
            <p className="eyebrow !text-ochre-light">{h.auditLabel}</p>
            <h2 className="display mt-5 text-[2rem] sm:text-5xl md:text-6xl"><Accented text={h.auditTitle} /></h2>
            <p className="mt-6 text-paper/75 text-lg max-w-xl">{h.auditText}</p>
          </div>
          <div className="lg:col-span-4 lg:flex lg:justify-end">
            <CtaLink href={p("/audit")} cta="audit" location="home_audit" variant="light">{dict.cta.takeAudit}</CtaLink>
          </div>
        </Container>
      </section>

      {/* Resources */}
      <section>
        <Container className="py-24 md:py-32">
          <div className="grid gap-10 lg:grid-cols-12 mb-12">
            <div className="lg:col-span-4"><SectionLabel n="05">{h.resourcesLabel}</SectionLabel></div>
            <div className="lg:col-span-8">
              <h2 className="display text-[2rem] sm:text-5xl md:text-6xl"><Accented text={h.resourcesTitle} /></h2>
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

      {/* Blog */}
      {posts.length > 0 && <section className="border-t border-line bg-paper-deep">
        <Container className="py-24 md:py-32">
          <div className="flex flex-wrap items-end justify-between gap-6 mb-12">
            <div>
              <p className="eyebrow">{h.blogLabel}</p>
              <h2 className="display mt-4 text-[2rem] sm:text-5xl md:text-6xl"><Accented text={h.blogTitle} /></h2>
            </div>
            <Link href={p("/blog")} className="inline-flex min-h-11 items-center text-sm underline decoration-ochre underline-offset-4">{dict.cta.readMore}</Link>
          </div>
          <div className="grid gap-x-12 md:grid-cols-2">
            {posts.map((a) => (
              <CardLink key={a.id} href={p(`/blog/${a.slug}`)} title={polish(a.title, locale)} text={polish(a.excerpt || a.description, locale)} meta={`${formatDate(locale, a.published_at)} · ${readingTime(locale, a.reading_minutes)}`} />
            ))}
          </div>
        </Container>
      </section>}

      {/* Closing */}
      <section className="relative overflow-hidden border-t border-line">
        <Orbits className="absolute left-1/2 top-1/2 h-[760px] w-[760px] -translate-x-1/2 -translate-y-1/2 opacity-70" dot={false} />
        <Container className="relative py-28 md:py-40 text-center">
          <PlanetMark size={44} className="mx-auto mb-8 text-ink" />
          <h2 className="display text-[2.3rem] sm:text-6xl md:text-7xl max-w-4xl mx-auto"><Accented text={h.closingTitle} /></h2>
          <p className="mt-6 text-lg text-ink-soft max-w-xl mx-auto">{h.closingText}</p>
          <div className="mt-10 flex justify-center"><CtaLink href={p("/start")} cta="start" location="home_closing">{dict.cta.start}</CtaLink></div>
        </Container>
      </section>
    </>
  );
}
