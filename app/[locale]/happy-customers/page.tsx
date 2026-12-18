import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { whatsappLink } from "@/config/site";
import { defaultOgImage, localeAlternates, ogLocale } from "@/lib/seo";
import { getCustomerStories } from "@/lib/data/stories";
import PageHero from "@/components/ui/PageHero";
import StoryCard from "@/components/stories/StoryCard";
import { WhatsApp } from "@/components/ui/icons";

// Review structured data is left out on purpose: Google doesn't allow review
// rich results for reviews a business publishes about itself on its own site
// ("self-serving reviews" of a LocalBusiness / Organization). See BUILD_NOTES.

export async function generateMetadata({ params }: PageProps<"/[locale]/happy-customers">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "stories" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  return {
    title,
    description,
    alternates: localeAlternates(locale, "/happy-customers"),
    openGraph: { title, description, url: `/${locale}/happy-customers`, locale: ogLocale[locale], images: [defaultOgImage] },
  };
}

export default async function HappyCustomersPage({ params }: PageProps<"/[locale]/happy-customers">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "stories" });
  const stories = await getCustomerStories().catch(() => []);

  return (
    <>
      <PageHero eyebrow={t("eyebrow")} heading={t("heading")} intro={<p>{t("intro")}</p>} />
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 sm:py-20">
        {stories.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line p-12 text-center text-mist">{t("empty")}</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {stories.map((s, i) => (
              <StoryCard key={s.id} story={s} locale={locale} priority={i < 3} />
            ))}
          </div>
        )}
        <div className="mt-14 flex flex-col items-center gap-4 text-center">
          <p className="text-mist">{t("ctaText")}</p>
          <a href={whatsappLink(t("wa"))} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
            <WhatsApp width={20} height={20} />
            <span className="btn-label">{t("cta")}</span>
          </a>
        </div>
      </div>
    </>
  );
}
