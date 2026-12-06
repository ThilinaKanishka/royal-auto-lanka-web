import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { localeAlternates } from "@/lib/seo";
import { getAllVehicles } from "@/lib/data/vehicles";
import PageHero from "@/components/ui/PageHero";
import SavedVehicles from "@/components/vehicles/SavedVehicles";

export async function generateMetadata({ params }: PageProps<"/[locale]/saved">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "saved" });
  // Personal list: not useful in search results
  return { title: t("metaTitle"), alternates: localeAlternates(locale, "/saved"), robots: { index: false, follow: true } };
}

export default async function SavedPage({ params }: PageProps<"/[locale]/saved">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "saved" });
  // Only what a card shows (long texts are left out to keep the page small)
  const vehicles = (await getAllVehicles()).map((v) => ({ ...v, description: { en: "" }, conditionNotes: { en: "" } }));
  return (
    <>
      <PageHero eyebrow={t("eyebrow")} heading={t("title")} intro={<p>{t("intro")}</p>} />
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 sm:py-20">
        <SavedVehicles vehicles={vehicles} />
      </div>
    </>
  );
}
