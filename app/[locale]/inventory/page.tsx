import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { defaultOgImage, localeAlternates, ogLocale } from "@/lib/seo";
import { getAllVehicles } from "@/lib/data/vehicles";
import FindBanner from "@/components/vehicles/FindBanner";
import InventoryBrowser from "@/components/vehicles/InventoryBrowser";
import Reveal from "@/components/ui/Reveal";

export async function generateMetadata({ params }: PageProps<"/[locale]/inventory">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: t("inventoryTitle"),
    description: t("inventoryDescription"),
    alternates: localeAlternates(locale, "/inventory"),
    openGraph: {
      title: t("inventoryTitle"),
      description: t("inventoryDescription"),
      url: `/${locale}/inventory`,
      locale: ogLocale[locale],
      images: [defaultOgImage],
    },
  };
}

export default async function InventoryPage({ params }: PageProps<"/[locale]/inventory">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "inventory" });

  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_80%_0%,rgba(181,154,110,0.12),transparent_70%)]" />
        <Reveal className="relative mx-auto max-w-[1400px] px-5 pt-36 pb-16 sm:px-8 sm:pt-44 sm:pb-20">
          <p data-reveal className="eyebrow mb-5">{t("eyebrow")}</p>
          <h1 data-reveal className="display-lg caps max-w-4xl">{t("heading")}</h1>
          <p data-reveal className="mt-8 max-w-2xl text-lg text-cream/75">{t("intro")}</p>
        </Reveal>
      </section>
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 sm:py-20">
        <InventoryBrowser vehicles={await getAllVehicles()} />
        <FindBanner />
      </div>
    </>
  );
}
