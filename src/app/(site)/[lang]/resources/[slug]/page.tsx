import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/dictionaries";
import { alternates, hasLocale, locales } from "@/lib/i18n";
import { resolve } from "@/lib/page";
import { verifyResourceToken } from "@/lib/server/tokens";
import { Container } from "@/components/ui";
import { ResourceContent } from "@/components/ResourceContent";
import { ResourceGate } from "@/components/forms/ResourceGate";

export function generateStaticParams() {
  return locales.flatMap((lang) => getDictionary(lang).resources.items.map((r) => ({ lang, slug: r.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/resources/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const r = getDictionary(lang).resources.items.find((x) => x.slug === slug);
  if (!r) return {};
  return { title: r.title, description: r.summary, alternates: alternates(lang, `/resources/${slug}`) };
}

export default async function ResourcePage({ params, searchParams }: PageProps<"/[lang]/resources/[slug]">) {
  const { slug } = await params;
  const { locale, dict } = await resolve(params);
  const r = dict.resources.items.find((x) => x.slug === slug);
  if (!r) notFound();
  const sp = await searchParams;
  const unlocked = typeof sp.access === "string" && verifyResourceToken(slug, sp.access);
  return (
    <Container className="py-16 md:py-24 grid gap-12 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <p className="eyebrow">{dict.nav.resources}</p>
        <h1 className="display mt-5 text-5xl md:text-6xl">{r.title}</h1>
        <p className="mt-6 text-lg text-ink-soft">{r.summary}</p>
        <p className="mt-4 font-semibold">{r.value}</p>
        {!unlocked && (
          <>
            <p className="eyebrow mt-12">{dict.resources.whatsInside}</p>
            <ul className="mt-4 space-y-2">
              {r.sections.map((s) => <li key={s.title} className="flex gap-3"><span className="text-ochre" aria-hidden="true">—</span>{s.title} <span className="text-muted">({s.items.length})</span></li>)}
            </ul>
            <p className="eyebrow mt-10">{dict.resources.preview}</p>
            <ul className="mt-4 space-y-2 text-ink-soft">
              {r.sections[0].items.slice(0, 2).map((it) => <li key={it}>☐ {it}</li>)}
            </ul>
          </>
        )}
      </div>
      <div className="lg:col-span-6 lg:col-start-7">
        {unlocked ? <ResourceContent sections={r.sections} /> : <ResourceGate locale={locale} slug={slug} t={dict.resources} f={dict.form} privacyHref={`/${locale}/privacy`} />}
      </div>
    </Container>
  );
}
