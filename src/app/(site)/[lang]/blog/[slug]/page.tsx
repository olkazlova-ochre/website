import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/dictionaries";
import { hasLocale, localeNames, locales, ogLocale, siteUrl, type Locale } from "@/lib/i18n";
import { resolve } from "@/lib/page";
import { getPost, postIndex } from "@/lib/blog/data";
import { Markdown } from "@/lib/blog/markdown";
import { formatDate, readingTime } from "@/lib/native/format";
import { polish } from "@/lib/native/typography";
import { Container, CardLink } from "@/components/ui";
import { CtaLink } from "@/components/CtaLink";
import { JsonLd, breadcrumbs, organization } from "@/lib/seo";

export const revalidate = 600;
export const dynamicParams = true;

export function generateStaticParams() {
  return [];
}

function postAlternates(lang: Locale, alt: Partial<Record<Locale, string>>) {
  const base = siteUrl();
  const languages: Record<string, string> = {};
  for (const l of locales) if (alt[l]) languages[l] = `${base}/${l}/blog/${alt[l]}`;
  if (alt.en) languages["x-default"] = `${base}/en/blog/${alt.en}`;
  return { canonical: `${base}/${lang}/blog/${alt[lang]}`, languages };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/blog/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const a = await getPost(lang, slug);
  if (!a) return {};
  const alt = { ...a.alternates, [lang]: slug };
  return {
    title: a.title,
    description: a.description,
    keywords: a.keywords,
    alternates: { ...postAlternates(lang, alt), types: { "application/rss+xml": `${siteUrl()}/${lang}/blog/rss.xml` } },
    openGraph: { type: "article", title: a.title, description: a.description, locale: ogLocale[lang], publishedTime: a.published_at, modifiedTime: a.updated_at, tags: a.tags },
  };
}

export default async function Article({ params }: PageProps<"/[lang]/blog/[slug]">) {
  const { slug } = await params;
  const { locale, dict } = await resolve(params);
  const a = await getPost(locale, slug);
  if (!a) {
    // The language switcher keeps the slug; send readers to this article's version in their language.
    const index = await postIndex();
    const source = index.find((e) => e.slug === slug);
    const target = source && index.find((e) => e.group_id === source.group_id && e.lang === locale);
    if (target) permanentRedirect(`/${locale}/blog/${target.slug}`);
    notFound();
  }
  const p = (s: string) => polish(s, locale);
  const url = `${siteUrl()}/${locale}/blog/${slug}`;
  const others = locales.filter((l) => l !== locale && a.alternates[l]);
  const pillar = dict.blog.pillars[a.pillar] || dict.blog.pillars.strategy;
  return (
    <article>
      <Container className="pt-20 pb-10 md:pt-28 max-w-4xl">
        <p className="eyebrow">
          <Link href={`/${locale}/blog`} className="hover:text-ochre-deep">{dict.nav.blog}</Link> · {pillar} · <time dateTime={a.published_at}>{formatDate(locale, a.published_at)}</time> · {readingTime(locale, a.reading_minutes)}
        </p>
        <h1 className="display mt-6 text-4xl md:text-6xl">{p(a.title)}</h1>
        <p className="mt-6 text-xl text-ink-soft">{p(a.excerpt || a.description)}</p>
        {others.length > 0 && (
          <p className="mt-6 text-sm text-muted">
            {dict.blog.otherLanguages}:{" "}
            {others.map((l, i) => (
              <span key={l}>
                {i > 0 && " · "}
                <Link href={`/${l}/blog/${a.alternates[l]}`} hrefLang={l} lang={l} className="underline decoration-ochre underline-offset-4">{localeNames[l]}</Link>
              </span>
            ))}
          </p>
        )}
      </Container>
      <Container className="pb-20 max-w-3xl">
        <div className="prose-ochre text-lg">
          <Markdown source={a.body} polish={p} />
        </div>
        <div className="mt-16 border-t border-ink pt-10 flex flex-wrap gap-6 items-center justify-between">
          <p className="display text-3xl">{dict.cta.haveProject}</p>
          <CtaLink href={`/${locale}/start`} cta="idea" location={`article_${slug}`}>{dict.cta.idea}</CtaLink>
        </div>
      </Container>
      {a.related.length > 0 && (
        <section className="bg-paper-deep">
          <Container className="py-20">
            <p className="eyebrow">{dict.blog.readNext}</p>
            <div className="mt-8 grid gap-x-10 md:grid-cols-3">
              {a.related.map((r) => (
                <CardLink key={r.id} href={`/${locale}/blog/${r.slug}`} title={p(r.title)} meta={`${formatDate(locale, r.published_at)} · ${readingTime(locale, r.reading_minutes)}`} />
              ))}
            </div>
          </Container>
        </section>
      )}
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: a.title,
            description: a.description,
            datePublished: a.published_at,
            dateModified: a.updated_at,
            inLanguage: locale,
            keywords: a.keywords.join(", "),
            articleSection: pillar,
            mainEntityOfPage: url,
            url,
            author: organization(locale, getDictionary(locale)),
            publisher: organization(locale, getDictionary(locale)),
          },
          breadcrumbs(locale, dict, [{ name: dict.nav.blog, path: "/blog" }, { name: a.title, path: `/blog/${slug}` }]),
        ]}
      />
    </article>
  );
}
