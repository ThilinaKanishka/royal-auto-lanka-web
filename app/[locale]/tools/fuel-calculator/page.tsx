import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { toolJsonLd, toolMetadata, JsonLd } from "@/lib/tool-seo";
import { getFuelPrices } from "@/lib/data/calculators";
import { getCarModels } from "@/lib/data/tools";
import { getAllVehicles } from "@/lib/data/vehicles";
import { formatDate } from "@/lib/format";
import { vehicleName } from "@/lib/vehicles";
import ToolHero from "@/components/tools/ToolHero";
import FuelCalculator, { type FuelOption } from "@/components/tools/FuelCalculator";

export async function generateMetadata({ params }: PageProps<"/[locale]/tools/fuel-calculator">): Promise<Metadata> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale) ? toolMetadata(locale, "fuelCalculator") : {};
}

export default async function FuelCalculatorPage({ params }: PageProps<"/[locale]/tools/fuel-calculator">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "tools.fuel" });
  const [{ prices, updatedAt }, models, vehicles] = await Promise.all([getFuelPrices(), getCarModels(), getAllVehicles()]);

  const modelOptions: FuelOption[] = models.map((m) => ({ id: m.slug, label: `${m.brand} ${m.name}`, fuel: m.fuel, kmpl: m.fuelEconomyKmpl }));
  const vehicleOptions: FuelOption[] = vehicles
    .filter((v) => !v.sold)
    .map((v) => ({ id: v.slug, label: `${v.manufactureYear} ${vehicleName(v)}`, fuel: v.fuel, kmpl: v.fuelEconomyKmpl }));

  return (
    <>
      <JsonLd data={await toolJsonLd(locale, "fuelCalculator")} />
      <ToolHero tool="fuelCalculator" />
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 sm:py-20">
        <FuelCalculator
          models={modelOptions}
          vehicles={vehicleOptions}
          prices={prices}
          updatedLabel={updatedAt ? t("updated", { date: formatDate(updatedAt, locale) }) : null}
        />
      </div>
    </>
  );
}
