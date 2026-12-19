import Link from "next/link";
import { meta, resolve } from "@/lib/page";
import { listPosts } from "@/lib/blog/data";
import { formatDate, readingTime } from "@/lib/native/format";
import { polish } from "@/lib/native/typography";
import { siteUrl } from "@/lib/i18n";
import { Container, PageHero, CardLink } from "@/components/ui";
import { JsonLd, breadcrumbs } from "@/lib/seo";

export const revalidate = 600;

export const generateMetadata = ({ params }: PageProps<"/[lang]/blog">) =>
  meta(params, "/blog", (d) => d.seo.blog, { rss: true });

export default async function Blog({ params }: PageProps<"/[lang]/blog">) {
  const { locale, dict } = await resolve(params);
  const posts = await listPosts(locale);
  const base = `${siteUrl()}/${locale}`;
  return (
    <>
      <PageHero eyebrow={dict.nav.blog} title={dict.blog.title} lead={dict.blog.lead} />
      <Container className="py-20">
        {posts.length === 0 ? (
          <p className="text-lg text-ink-soft">{dict.blog.empty}</p>
        ) : (
          <div className="grid gap-x-12 md:grid-cols-2">
            {posts.map((a) => (
              <CardLink
                key={a.id}
                href={`/${locale}/blog/${a.slug}`}
                title={polish(a.title, locale)}
                text={polish(a.excerpt || a.description, locale)}
                meta={`${dict.blog.pillars[a.pillar] || dict.blog.pillars.strategy} · ${formatDate(locale, a.published_at)} · ${readingTime(locale, a.reading_minutes)}`}
              />
            ))}
          </div>
        )}
        <p className="mt-16 text-sm">
          <Link href={`/${locale}/blog/rss.xml`} className="underline decoration-ochre underline-offset-4">{dict.blog.rss}</Link>
        </p>
      </Container>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Blog",
            name: `OCHRE — ${dict.blog.title}`,
            description: dict.seo.blog.description,
            url: `${base}/blog`,
            inLanguage: locale,
            blogPost: posts.slice(0, 20).map((a) => ({ "@type": "BlogPosting", headline: a.title, url: `${base}/blog/${a.slug}`, datePublished: a.published_at })),
          },
          breadcrumbs(locale, dict, [{ name: dict.nav.blog, path: "/blog" }]),
        ]}
      />
    </>
  );
}
