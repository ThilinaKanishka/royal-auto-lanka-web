import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { tr } from "@/lib/i18n-content";
import { pickerBrands } from "@/lib/specs";
import { vehicleName } from "@/lib/vehicles";
import { getSpecCatalog } from "@/lib/data/specs";
import { getAllVehicles } from "@/lib/data/vehicles";
import { toolJsonLd, toolMetadata, JsonLd } from "@/lib/tool-seo";
import ToolHero from "@/components/tools/ToolHero";
import VehicleComparer, { type CompareVehicle } from "@/components/tools/VehicleComparer";

export async function generateMetadata({ params }: PageProps<"/[locale]/tools/vehicle-comparison">): Promise<Metadata> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale) ? toolMetadata(locale, "vehicleComparison") : {};
}

export default async function VehicleComparisonPage({ params }: PageProps<"/[locale]/tools/vehicle-comparison">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const tv = await getTranslations({ locale, namespace: "vehicle" });
  const ts = await getTranslations({ locale, namespace: "tools.specs" });
  const [catalog, vehicles] = await Promise.all([getSpecCatalog().catch(() => []), getAllVehicles().catch(() => [])]);

  const compareVehicles: CompareVehicle[] = vehicles.map((v) => ({
    slug: v.slug,
    name: `${v.manufactureYear} ${vehicleName(v)}`,
    image: v.images[0] ?? null,
    price: v.price,
    year: v.manufactureYear,
    registration: v.registrationYear,
    mileage: v.mileageKm,
    engineCc: v.engineCc,
    fuel: tv(`fuel.${v.fuel}`),
    transmission: tv(`transmission.${v.transmission}`),
    owners: v.owners,
    colour: tr(v.colour, locale),
    sold: v.sold,
  }));

  return (
    <>
      <JsonLd data={await toolJsonLd(locale, "vehicleComparison")} />
      <ToolHero tool="vehicleComparison" />
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 sm:py-20">
        <VehicleComparer brands={pickerBrands(catalog, ts("present"))} vehicles={compareVehicles} />
      </div>
    </>
  );
}
