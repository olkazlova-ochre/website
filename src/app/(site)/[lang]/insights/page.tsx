import { meta, resolve } from "@/lib/page";
import { Container, PageHero, CardLink } from "@/components/ui";

export const generateMetadata = ({ params }: PageProps<"/[lang]/insights">) => meta(params, "/insights", (d) => ({ title: d.insights.title, description: d.insights.lead }));

export default async function Insights({ params }: PageProps<"/[lang]/insights">) {
  const { locale, dict } = await resolve(params);
  const df = new Intl.DateTimeFormat(locale, { dateStyle: "long" });
  return (
    <>
      <PageHero eyebrow={dict.nav.insights} title={dict.insights.title} lead={dict.insights.lead} />
      <Container className="py-20 grid gap-x-12 md:grid-cols-2">
        {dict.insights.articles.map((a) => (
          <CardLink key={a.slug} href={`/${locale}/insights/${a.slug}`} title={a.title} text={a.excerpt} meta={`${df.format(new Date(a.date))} · ${a.minutes} ${dict.insights.minRead}`} />
        ))}
      </Container>
    </>
  );
}
