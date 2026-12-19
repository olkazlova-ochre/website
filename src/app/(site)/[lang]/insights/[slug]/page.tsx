import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/dictionaries";
import { alternates, hasLocale, locales, siteUrl } from "@/lib/i18n";
import { resolve } from "@/lib/page";
import { Container } from "@/components/ui";
import { CtaLink } from "@/components/CtaLink";

export function generateStaticParams() {
  return locales.flatMap((lang) => getDictionary(lang).insights.articles.map((a) => ({ lang, slug: a.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/insights/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const a = getDictionary(lang).insights.articles.find((x) => x.slug === slug);
  if (!a) return {};
  return { title: a.title, description: a.excerpt, alternates: alternates(lang, `/insights/${slug}`), openGraph: { type: "article", title: a.title, description: a.excerpt, publishedTime: a.date } };
}

export default async function Article({ params }: PageProps<"/[lang]/insights/[slug]">) {
  const { slug } = await params;
  const { locale, dict } = await resolve(params);
  const a = dict.insights.articles.find((x) => x.slug === slug);
  if (!a) notFound();
  const df = new Intl.DateTimeFormat(locale, { dateStyle: "long" });
  const jsonLd = { "@context": "https://schema.org", "@type": "Article", headline: a.title, datePublished: a.date, inLanguage: locale, author: { "@type": "Organization", name: "OCHRE" }, url: `${siteUrl()}/${locale}/insights/${slug}` };
  return (
    <article>
      <Container className="pt-20 pb-10 md:pt-28 max-w-4xl">
        <p className="eyebrow">{dict.nav.insights} · {df.format(new Date(a.date))} · {a.minutes} {dict.insights.minRead}</p>
        <h1 className="display mt-6 text-5xl md:text-6xl">{a.title}</h1>
        <p className="mt-6 text-xl text-ink-soft">{a.excerpt}</p>
      </Container>
      <Container className="pb-20 max-w-3xl">
        <div className="prose-ochre text-lg">
          {a.body.map((block, i) => (block.startsWith("## ") ? <h2 key={i}>{block.slice(3)}</h2> : <p key={i}>{block}</p>))}
        </div>
        <div className="mt-16 border-t border-ink pt-10 flex flex-wrap gap-6 items-center justify-between">
          <p className="display text-3xl">{dict.cta.haveProject}</p>
          <CtaLink href={`/${locale}/start`} cta="idea" location={`article_${slug}`}>{dict.cta.idea}</CtaLink>
        </div>
      </Container>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </article>
  );
}
