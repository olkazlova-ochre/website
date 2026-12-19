import { meta, resolve } from "@/lib/page";
import { getPublicSettings, localizedBudgets } from "@/lib/server/db";
import { Container } from "@/components/ui";
import { InquiryForm } from "@/components/forms/InquiryForm";

export const generateMetadata = ({ params }: PageProps<"/[lang]/start">) => meta(params, "/start", (d) => ({ title: d.form.title, description: d.form.lead }));

export default async function Start({ params, searchParams }: PageProps<"/[lang]/start">) {
  const { locale, dict } = await resolve(params);
  const sp = await searchParams;
  const preselect = typeof sp.service === "string" ? sp.service.split(",").slice(0, 6) : [];
  const settings = await getPublicSettings();
  const p = (s: string) => `/${locale}${s}`;
  return (
    <Container className="py-16 md:py-24 grid gap-12 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <p className="eyebrow">{dict.cta.start}</p>
        <h1 className="display mt-5 text-5xl md:text-6xl">{dict.form.title}</h1>
        <p className="mt-6 text-lg text-ink-soft">{dict.form.lead}</p>
        <p className="mt-10 text-sm text-muted">{dict.contact.responseNote}</p>
      </div>
      <div className="lg:col-span-7 lg:col-start-6">
        <InquiryForm
          locale={locale}
          t={dict.form}
          budgets={localizedBudgets(settings, dict.form.budgetLabels, locale)}
          preselect={preselect}
          links={{ privacy: p("/privacy"), insights: p("/insights"), resources: p("/resources"), audit: p("/audit") }}
          labels={{ explore: dict.form.successExplore, resources: dict.nav.resources, audit: dict.footer.audit }}
        />
      </div>
    </Container>
  );
}
