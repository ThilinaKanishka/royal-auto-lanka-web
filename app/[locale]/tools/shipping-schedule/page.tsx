import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { tr } from "@/lib/i18n-content";
import { formatDate, formatMonth } from "@/lib/format";
import { getShippingSchedule } from "@/lib/data/tools";
import { toolJsonLd, toolMetadata, JsonLd } from "@/lib/tool-seo";
import ToolHero from "@/components/tools/ToolHero";
import ShippingTable, { type ShippingView } from "@/components/tools/ShippingTable";
import { Clock } from "@/components/ui/icons";

export async function generateMetadata({ params }: PageProps<"/[locale]/tools/shipping-schedule">): Promise<Metadata> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale) ? toolMetadata(locale, "shippingSchedule") : {};
}

export default async function ShippingSchedulePage({ params }: PageProps<"/[locale]/tools/shipping-schedule">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "tools.shipping" });
  const { rows, updatedAt } = await getShippingSchedule().catch(() => ({ rows: [], updatedAt: null }));

  const view: ShippingView[] = rows.map((r) => ({
    id: r.id,
    vessel: r.vessel,
    port: r.port,
    departure: r.departure,
    departureText: formatDate(r.departure, locale, "medium"),
    eta: r.eta,
    etaText: r.eta ? formatDate(r.eta, locale, "medium") : t("tbc"),
    month: r.departure.slice(0, 7),
    monthText: formatMonth(r.departure, locale),
    status: r.status,
    notes: tr(r.notes, locale),
  }));

  return (
    <>
      <JsonLd data={await toolJsonLd(locale, "shippingSchedule")} />
      <ToolHero tool="shippingSchedule" />
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 sm:py-20">
        <p className="mb-8 inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 py-2 text-sm text-gold-light">
          <Clock width={16} height={16} />
          {updatedAt ? t("lastUpdated", { date: formatDate(updatedAt, locale) }) : t("notUpdated")}
        </p>
        <ShippingTable rows={view} />
        <p className="mt-8 max-w-3xl text-sm text-mist">{t("note")}</p>
      </div>
    </>
  );
}
