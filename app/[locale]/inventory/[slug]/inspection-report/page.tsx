import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import Image from "next/image";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { siteConfig } from "@/config/site";
import { formatNumber, vehicleName } from "@/lib/vehicles";
import { getInspection, getVehicle } from "@/lib/data/vehicles";
import InspectionReport from "@/components/vehicles/InspectionReport";
import PrintButton from "@/components/vehicles/PrintButton";
import { ArrowLeft, ShieldCheck } from "@/components/ui/icons";

// Rendered on first visit, then cached like the vehicle page.
export const dynamicParams = true;

export async function generateMetadata({ params }: PageProps<"/[locale]/inventory/[slug]/inspection-report">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const v = await getVehicle(slug);
  if (!v) return {};
  const t = await getTranslations({ locale, namespace: "inspection" });
  return {
    title: t("metaTitle", { year: String(v.manufactureYear), name: vehicleName(v) }),
    // The report belongs to the vehicle page; only that page should be in search results
    robots: { index: false, follow: true },
  };
}

/**
 * Printable "Royal Certified" report: a light, A4-friendly layout. "Save as PDF"
 * in the print dialog downloads it, with Sinhala and Tamil text shaped correctly
 * by the browser (PDF libraries can't shape these scripts).
 */
export default async function InspectionReportPage({ params }: PageProps<"/[locale]/inventory/[slug]/inspection-report">) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const v = await getVehicle(slug);
  if (!v?.certified) notFound();
  const inspection = await getInspection(v.id);
  if (!inspection) notFound();
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "inspection" });
  const tv = await getTranslations({ locale, namespace: "vehicle" });
  const name = vehicleName(v);

  return (
    <div className="print-report mx-auto max-w-[860px] px-4 pt-28 pb-20 sm:px-6 sm:pt-36">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/inventory/${v.slug}`} className="group inline-flex items-center gap-2 text-sm text-mist transition-colors hover:text-gold">
          <ArrowLeft className="transition-transform duration-500 group-hover:-translate-x-1" />
          {t("backToVehicle")}
        </Link>
        <PrintButton label={t("printNow")} />
      </div>

      {/* The "paper" */}
      <article className="rounded-xl bg-white p-6 text-neutral-900 shadow-2xl sm:p-10 print:rounded-none print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-300 pb-5">
          <div className="flex items-center gap-3">
            <Image src="/logo.png" alt="" width={56} height={56} className="h-14 w-14 object-contain" />
            <div>
              <p className="font-display text-lg tracking-[0.08em] uppercase">{siteConfig.name}</p>
              <p className="text-xs text-neutral-600">
                {siteConfig.phoneDisplay} · {siteConfig.url.replace(/^https?:\/\//, "")}
              </p>
            </div>
          </div>
          <p className="inline-flex items-center gap-1.5 rounded-full border border-amber-700 px-3 py-1 text-sm font-semibold text-amber-800">
            <ShieldCheck width={16} height={16} aria-hidden="true" />
            {t("badge")}
          </p>
        </header>

        <h1 className="mt-6 font-display text-2xl sm:text-3xl">{t("reportTitle")}</h1>
        <p className="mt-2 text-neutral-700">
          {v.manufactureYear} {name} · {tv("mileage", { value: formatNumber(v.mileageKm) })} · {tv(`fuel.${v.fuel}`)} · {tv(`transmission.${v.transmission}`)}
        </p>

        <div className="mt-6">
          <InspectionReport inspection={inspection} print />
        </div>
      </article>
    </div>
  );
}
