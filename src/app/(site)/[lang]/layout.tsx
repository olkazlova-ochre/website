import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Analytics } from "@vercel/analytics/next";
import "../../globals.css";
import { fontVariables } from "@/lib/fonts";
import { alternates, dirOf, hasLocale, locales, ogLocale, siteUrl } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionaries";
import { getPublicSettings } from "@/lib/server/db";
import { telegramLink, whatsappLink } from "@/lib/contact";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ContactDock } from "@/components/ContactDock";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";
import { JsonLd, siteGraph } from "@/lib/seo";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const viewport: Viewport = { themeColor: "#0f0e0d" };

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const d = getDictionary(lang);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: d.meta.title, template: `%s — OCHRE` },
    description: d.meta.description,
    alternates: alternates(lang, "/"),
    openGraph: { siteName: "OCHRE", locale: ogLocale[lang], type: "website", title: d.meta.title, description: d.meta.description },
    twitter: { card: "summary_large_image" },
    verification: {
      ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
      ...(process.env.YANDEX_VERIFICATION ? { yandex: process.env.YANDEX_VERIFICATION } : {}),
      ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
    },
  };
}

export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const settings = await getPublicSettings();
  const c = settings.contact || {};
  const tg = telegramLink(c.telegram_bot_username || c.telegram_username);
  const topics: Record<string, string> = {};
  for (const s of dict.services.items) topics[s.slug] = s.name;


  return (
    <html lang={lang} dir={dirOf(lang)} className={fontVariables}>
      <body className="min-h-screen flex flex-col">
        <Header locale={lang} dict={dict} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer locale={lang} dict={dict} contact={{ whatsapp: whatsappLink(c.whatsapp_number, dict.whatsapp.message), telegram: tg, email: c.email }} />
        <ContactDock
          whatsappNumber={c.whatsapp_number || null}
          telegramUrl={tg}
          formHref={`/${lang}/start`}
          messages={{ base: dict.whatsapp.message, about: dict.whatsapp.messageAbout }}
          topics={topics}
          labels={dict.dock}
        />
        <AnalyticsTracker />
        <Analytics />
        <JsonLd data={siteGraph(lang, dict, { telegram: tg, email: c.email })} />
      </body>
    </html>
  );
}
