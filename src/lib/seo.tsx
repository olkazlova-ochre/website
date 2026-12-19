import type { Locale } from "@/lib/i18n";
import { siteUrl } from "@/lib/i18n";
import type { Dictionary } from "@/lib/dictionaries";

type Json = Record<string, unknown>;

/** Renders one or more JSON-LD blocks. `<` is escaped so content can never close the script tag. */
export function JsonLd({ data }: { data: Json | Json[] }) {
  const items = Array.isArray(data) ? data : [data];
  return (
    <>
      {items.map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, "\\u003c") }} />
      ))}
    </>
  );
}

export function organization(locale: Locale, dict: Dictionary): Json {
  return {
    "@type": "Organization",
    "@id": `${siteUrl()}/#organization`,
    name: "OCHRE",
    url: `${siteUrl()}/${locale}`,
    description: dict.meta.description,
  };
}

/** Site-wide structured data: the studio, its services and the multilingual website. */
export function siteGraph(locale: Locale, dict: Dictionary, contact: { whatsapp?: string | null; telegram?: string | null; email?: string | null }): Json {
  const base = siteUrl();
  const sameAs = [contact.telegram].filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "ProfessionalService"],
        "@id": `${base}/#organization`,
        name: "OCHRE",
        url: `${base}/${locale}`,
        description: dict.meta.description,
        slogan: dict.home.title,
        knowsLanguage: ["en", "ru", "ar"],
        areaServed: ["Worldwide", "United Kingdom", "United States", "United Arab Emirates", "Saudi Arabia", "Qatar", "Kazakhstan", "Russia"],
        ...(contact.email ? { email: contact.email } : {}),
        ...(sameAs.length ? { sameAs } : {}),
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: dict.services.title,
          itemListElement: dict.services.items.map((s) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name: s.name, description: s.short, url: `${base}/${locale}/services/${s.slug}` },
          })),
        },
      },
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        url: base,
        name: "OCHRE",
        inLanguage: locale,
        publisher: { "@id": `${base}/#organization` },
      },
    ],
  };
}

export function breadcrumbs(locale: Locale, dict: Dictionary, trail: { name: string; path: string }[]): Json {
  const base = `${siteUrl()}/${locale}`;
  const all = [{ name: dict.common.breadcrumbHome, path: "" }, ...trail];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: all.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, item: `${base}${t.path}` })),
  };
}

export function faqPage(items: { q: string; a: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}
