import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { tr } from "@/lib/i18n-content";
import { lines } from "@/lib/tools";
import { vehicleName } from "@/lib/vehicles";
import { getCarModels } from "@/lib/data/tools";
import { getAllVehicles } from "@/lib/data/vehicles";
import { toolJsonLd, toolMetadata, JsonLd } from "@/lib/tool-seo";
import ToolHero from "@/components/tools/ToolHero";
import VehicleComparer, { type CompareModel, type CompareVehicle } from "@/components/tools/VehicleComparer";

export async function generateMetadata({ params }: PageProps<"/[locale]/tools/vehicle-comparison">): Promise<Metadata> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale) ? toolMetadata(locale, "vehicleComparison") : {};
}

export default async function VehicleComparisonPage({ params }: PageProps<"/[locale]/tools/vehicle-comparison">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const tv = await getTranslations({ locale, namespace: "vehicle" });
  const [models, vehicles] = await Promise.all([getCarModels().catch(() => []), getAllVehicles().catch(() => [])]);

  const compareModels: CompareModel[] = models.map((m) => ({
    slug: m.slug,
    name: `${m.brand} ${m.name}`,
    brand: m.brand,
    image: m.image,
    priceMin: m.priceMin,
    priceMax: m.priceMax,
    engine: tr(m.engine, locale),
    fuel: m.fuel ? tv(`fuel.${m.fuel}`) : "",
    economy: m.fuelEconomyKmpl,
    length: m.lengthMm,
    width: m.widthMm,
    height: m.heightMm,
    boot: m.bootLitres,
    seats: m.seats,
    safety: lines(tr(m.safety, locale)),
    pros: lines(tr(m.pros, locale)),
    cons: lines(tr(m.cons, locale)),
  }));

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
        <VehicleComparer models={compareModels} vehicles={compareVehicles} />
      </div>
    </>
  );
}
