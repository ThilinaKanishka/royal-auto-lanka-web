import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { TOOLS, type ToolKey } from "@/lib/tools";
import { defaultOgImage, localeAlternates, localeUrl, ogLocale } from "@/lib/seo";
import { siteConfig } from "@/config/site";

/** Title, description, hreflang and Open Graph for a tool page. */
export async function toolMetadata(locale: AppLocale, tool: ToolKey): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "tools" });
  const path = TOOLS.find((x) => x.key === tool)!.path;
  const title = t(`items.${tool}.metaTitle`);
  const description = t(`items.${tool}.metaDescription`);
  return {
    title,
    description,
    alternates: localeAlternates(locale, path),
    openGraph: { title, description, url: `/${locale}${path}`, locale: ogLocale[locale], images: [defaultOgImage] },
  };
}

/** WebApplication structured data for a tool page. */
export async function toolJsonLd(locale: AppLocale, tool: ToolKey) {
  const t = await getTranslations({ locale, namespace: "tools" });
  const path = TOOLS.find((x) => x.key === tool)!.path;
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: t(`items.${tool}.title`),
    description: t(`items.${tool}.metaDescription`),
    url: localeUrl(locale, path),
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    inLanguage: locale,
    offers: { "@type": "Offer", price: 0, priceCurrency: "LKR" },
    provider: { "@type": "AutoDealer", name: siteConfig.name, url: siteConfig.url },
  };
}

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\u003c") }} />;
}
