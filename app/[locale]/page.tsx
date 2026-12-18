import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { siteConfig } from "@/config/site";
import { localeUrl } from "@/lib/seo";
import Hero from "@/components/home/Hero";
import ShowroomReveal from "@/components/home/ShowroomReveal";
import BrandsMarquee from "@/components/home/BrandsMarquee";
import LatestArrivals from "@/components/home/LatestArrivals";
import LatestArticles from "@/components/home/LatestArticles";
import AboutSection from "@/components/home/AboutSection";
import WhyUs from "@/components/home/WhyUs";
import HappyCustomers from "@/components/home/HappyCustomers";
import FinalCTA from "@/components/home/FinalCTA";

// Scheduled articles appear in "Latest articles" within 5 minutes
export const revalidate = 300;

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "meta" });

  // Structured data so search engines understand the business
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AutoDealer",
    name: siteConfig.name,
    description: t("homeDescription"),
    url: localeUrl(locale),
    logo: `${siteConfig.url}/logo.png`,
    image: `${siteConfig.url}/og-image.jpg`,
    telephone: siteConfig.phoneLink,
    address: {
      "@type": "PostalAddress",
      streetAddress: siteConfig.address.en,
      addressCountry: "LK",
    },
    sameAs: [siteConfig.facebook],
    inLanguage: locale,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\u003c") }} />
      <Hero />
      <ShowroomReveal />
      <BrandsMarquee />
      <LatestArrivals />
      <AboutSection />
      <WhyUs />
      <HappyCustomers />
      <LatestArticles />
      <FinalCTA />
    </>
  );
}
