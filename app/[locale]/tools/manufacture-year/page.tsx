import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { toolJsonLd, toolMetadata, JsonLd } from "@/lib/tool-seo";
import ToolHero from "@/components/tools/ToolHero";
import YearChecker from "@/components/tools/YearChecker";

export async function generateMetadata({ params }: PageProps<"/[locale]/tools/manufacture-year">): Promise<Metadata> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale) ? toolMetadata(locale, "manufactureYear") : {};
}

export default async function ManufactureYearPage({ params }: PageProps<"/[locale]/tools/manufacture-year">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return (
    <>
      <JsonLd data={await toolJsonLd(locale, "manufactureYear")} />
      <ToolHero tool="manufactureYear" />
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 sm:py-20">
        <YearChecker />
      </div>
    </>
  );
}
