import { meta, resolve } from "@/lib/page";
import { Container } from "@/components/ui";

export const generateMetadata = ({ params }: PageProps<"/[lang]/privacy">) => meta(params, "/privacy", (d) => ({ title: d.privacy.title }));

export default async function Privacy({ params }: PageProps<"/[lang]/privacy">) {
  const { dict } = await resolve(params);
  return (
    <Container className="py-20 md:py-28 max-w-3xl">
      <h1 className="display text-5xl md:text-6xl">{dict.privacy.title}</h1>
      <p className="mt-4 text-muted">{dict.privacy.updated}</p>
      <div className="prose-ochre mt-10">
        {dict.privacy.sections.map((s) => (
          <section key={s.h}>
            <h2>{s.h}</h2>
            {s.p.map((t) => <p key={t}>{t}</p>)}
          </section>
        ))}
      </div>
    </Container>
  );
}
