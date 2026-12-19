import { meta, resolve } from "@/lib/page";
import { Container } from "@/components/ui";
import { AuditTool } from "@/components/AuditTool";

export const generateMetadata = ({ params }: PageProps<"/[lang]/audit">) => meta(params, "/audit", (d) => ({ title: d.audit.title, description: d.audit.lead }));

export default async function Audit({ params }: PageProps<"/[lang]/audit">) {
  const { locale, dict } = await resolve(params);
  return (
    <Container className="py-16 md:py-24 grid gap-12 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <p className="eyebrow">{dict.home.auditLabel}</p>
        <h1 className="display mt-5 text-5xl md:text-6xl">{dict.audit.title}</h1>
        <p className="mt-6 text-lg text-ink-soft">{dict.audit.lead}</p>
      </div>
      <div className="lg:col-span-7 lg:col-start-6">
        <AuditTool locale={locale} t={dict.audit} f={dict.form} services={dict.services.items.map((s) => ({ slug: s.slug, name: s.name }))} cta={{ start: dict.cta.start, book: dict.cta.book }} />
      </div>
    </Container>
  );
}
