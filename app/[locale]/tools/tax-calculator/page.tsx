import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { toolJsonLd, toolMetadata, JsonLd } from "@/lib/tool-seo";
import { getTaxCalculatorData } from "@/lib/data/calculators";
import { formatDate } from "@/lib/format";
import ToolHero from "@/components/tools/ToolHero";
import TaxCalculator from "@/components/tools/TaxCalculator";

export async function generateMetadata({ params }: PageProps<"/[locale]/tools/tax-calculator">): Promise<Metadata> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale) ? toolMetadata(locale, "taxCalculator") : {};
}

export default async function TaxCalculatorPage({ params }: PageProps<"/[locale]/tools/tax-calculator">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "tools.tax" });
  const { components, settings, updatedAt } = await getTaxCalculatorData();
  return (
    <>
      <JsonLd data={await toolJsonLd(locale, "taxCalculator")} />
      <ToolHero tool="taxCalculator" />
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 sm:py-20">
        <TaxCalculator
          components={components}
          settings={{ ...settings, effectiveFrom: settings.effectiveFrom ? formatDate(settings.effectiveFrom, locale) : "" }}
          updatedLabel={updatedAt ? t("updated", { date: formatDate(updatedAt, locale) }) : null}
        />
      </div>
    </>
  );
}
