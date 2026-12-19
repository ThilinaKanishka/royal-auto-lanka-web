import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { toolJsonLd, toolMetadata, JsonLd } from "@/lib/tool-seo";
import { getFinderCandidates } from "@/lib/data/car-finder";
import { getFuelPrices } from "@/lib/data/calculators";
import { getSetting } from "@/lib/data/tools";
import { getAllVehicles } from "@/lib/data/vehicles";
import { formatDate } from "@/lib/format";
import { toOwnershipRates } from "@/lib/ownership-cost";
import ToolHero from "@/components/tools/ToolHero";
import OwnershipCalculator from "@/components/tools/OwnershipCalculator";

export async function generateMetadata({ params }: PageProps<"/[locale]/tools/ownership-cost">): Promise<Metadata> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale) ? toolMetadata(locale, "ownershipCost") : {};
}

export default async function OwnershipCostPage({ params }: PageProps<"/[locale]/tools/ownership-cost">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const [candidates, vehicles, fuel, rates] = await Promise.all([
    getFinderCandidates().catch(() => []),
    getAllVehicles().catch(() => []),
    getFuelPrices(),
    getSetting("ownership_costs").catch(() => null),
  ]);

  return (
    <>
      <JsonLd data={await toolJsonLd(locale, "ownershipCost")} />
      <ToolHero tool="ownershipCost" />
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 sm:py-20">
        <OwnershipCalculator
          candidates={candidates}
          vehicles={vehicles.filter((v) => !v.sold)}
          rates={toOwnershipRates(rates?.value)}
          fuelPrices={fuel.prices}
          ratesUpdated={rates?.updatedAt ? formatDate(rates.updatedAt, locale, "medium") : null}
          fuelUpdated={fuel.updatedAt ? formatDate(fuel.updatedAt, locale, "medium") : null}
        />
      </div>
    </>
  );
}
