import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { toolJsonLd, toolMetadata, JsonLd } from "@/lib/tool-seo";
import { getFinderCandidates, getFinderSettings } from "@/lib/data/car-finder";
import { getAllVehicles } from "@/lib/data/vehicles";
import ToolHero from "@/components/tools/ToolHero";
import CarFinder from "@/components/tools/CarFinder";

export async function generateMetadata({ params }: PageProps<"/[locale]/tools/car-finder">): Promise<Metadata> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale) ? toolMetadata(locale, "carFinder") : {};
}

export default async function CarFinderPage({ params }: PageProps<"/[locale]/tools/car-finder">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const [candidates, settings, vehicles] = await Promise.all([
    getFinderCandidates().catch(() => []),
    getFinderSettings(),
    getAllVehicles().catch(() => []),
  ]);

  return (
    <>
      <JsonLd data={await toolJsonLd(locale, "carFinder")} />
      <ToolHero tool="carFinder" />
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 sm:py-20">
        <CarFinder candidates={candidates} settings={settings} vehicles={vehicles.filter((v) => !v.sold)} />
      </div>
    </>
  );
}
