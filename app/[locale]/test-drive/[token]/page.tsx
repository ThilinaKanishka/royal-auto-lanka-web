import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { siteConfig, whatsappLink } from "@/config/site";
import { createServiceClient } from "@/lib/supabase/service";
import { formatDate, formatTime } from "@/lib/format";
import type { BookingStatus } from "@/lib/requests";
import { Calendar, MapPin, Phone, WhatsApp } from "@/components/ui/icons";

// Always fresh: shows the latest status
export const dynamic = "force-dynamic";

export const metadata: Metadata = { robots: { index: false, follow: false } };

const STATUS_STYLE: Record<BookingStatus, string> = {
  pending: "border-amber-400/50 bg-amber-500/15 text-amber-100",
  confirmed: "border-emerald-400/50 bg-emerald-500/15 text-emerald-100",
  cancelled: "border-red-400/50 bg-red-500/15 text-red-100",
};

export default async function TestDriveStatusPage({ params }: PageProps<"/[locale]/test-drive/[token]">) {
  const { locale, token } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  if (!/^[0-9a-f-]{36}$/i.test(token)) notFound();

  const { data } = await createServiceClient()
    .from("requests")
    .select("name, booking_date, booking_time, booking_status, details, vehicles(slug, brand, model, manufacture_year)")
    .eq("token", token)
    .eq("type", "test_drive")
    .maybeSingle();
  if (!data) notFound();

  const t = await getTranslations({ locale, namespace: "testDrive" });
  const status = data.booking_status as BookingStatus;
  const v = data.vehicles as unknown as { slug: string; brand: string; model: string; manufacture_year: number } | null;
  const vehicle = v ? `${v.manufacture_year} ${v.brand} ${v.model}` : String((data.details as { vehicle?: string })?.vehicle ?? "");
  const time = String(data.booking_time).slice(0, 5);
  const when = `${formatDate(data.booking_date, locale, "full")} · ${formatTime(time, locale)}`;

  return (
    <div className="mx-auto max-w-2xl px-5 pt-32 pb-20 sm:px-8 sm:pt-40">
      <p className="eyebrow mb-4">{t("statusEyebrow")}</p>
      <h1 className="font-display text-4xl leading-tight sm:text-5xl">{t("statusTitle", { name: data.name.split(" ")[0] })}</h1>

      <div className="mt-8 rounded-2xl border border-line bg-panel p-6 sm:p-8">
        <span className={`inline-flex rounded-full border px-4 py-1.5 text-sm font-medium ${STATUS_STYLE[status]}`}>{t(`status.${status}`)}</span>
        <p className="mt-4 text-cream/80">{t(`statusText.${status}`)}</p>
        <dl className="mt-6 space-y-4 border-t border-line pt-6 text-sm">
          <div className="flex gap-3">
            <dt className="sr-only">{t("vehicle")}</dt>
            <dd className="text-cream">
              {v ? (
                <Link href={`/inventory/${v.slug}`} className="text-gold underline-offset-4 hover:underline">{vehicle}</Link>
              ) : (
                vehicle
              )}
            </dd>
          </div>
          <div className="flex gap-3">
            <Calendar className="shrink-0 text-gold" />
            <dt className="sr-only">{t("when")}</dt>
            <dd className="text-cream">{when}</dd>
          </div>
          <div className="flex gap-3">
            <MapPin className="shrink-0 text-gold" />
            <dt className="sr-only">{t("where")}</dt>
            <dd className="text-cream">
              <a href={siteConfig.mapLink} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">{siteConfig.address[locale]}</a>
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <a href={whatsappLink(t("statusWa", { vehicle, when }))} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
          <WhatsApp width={20} height={20} />
          <span className="btn-label">{t("change")}</span>
        </a>
        <a href={`tel:${siteConfig.phoneLink}`} className="btn btn-ghost">
          <Phone />
          <span className="btn-label">{siteConfig.phoneDisplay}</span>
        </a>
      </div>
      <p className="mt-6 text-xs text-mist">{t("bookmark")}</p>
    </div>
  );
}
