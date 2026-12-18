import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { siteConfig, whatsappLink } from "@/config/site";
import { localeAlternates, localeUrl, ogLocale } from "@/lib/seo";
import { formatNumber, vehicleName, type Vehicle } from "@/lib/vehicles";
import { getAllVehicles, getBatteryCheck, getInspection, getRelatedVehicles, getVehicle } from "@/lib/data/vehicles";
import { getArticle } from "@/lib/data/articles";
import { BATTERY_ARTICLE_SLUG } from "@/lib/battery";
import { getTestDriveSettings } from "@/lib/data/calculators";
import { tr } from "@/lib/i18n-content";
import { absoluteImageUrl } from "@/lib/images";
import VehicleGallery from "@/components/vehicles/VehicleGallery";
import VehicleCard from "@/components/vehicles/VehicleCard";
import SaveButton from "@/components/vehicles/SaveButton";
import CertifiedBadge from "@/components/vehicles/CertifiedBadge";
import InspectionReport from "@/components/vehicles/InspectionReport";
import BatteryHealthCard from "@/components/vehicles/BatteryHealthCard";
import TestDriveBooking from "@/components/vehicles/TestDriveBooking";
import PriceAlertForm from "@/components/forms/PriceAlertForm";
import { VehicleView } from "@/components/layout/LeadTracker";
import Reveal from "@/components/ui/Reveal";
import { ArrowLeft, Document, Phone, WhatsApp } from "@/components/ui/icons";

// Vehicles added in the admin panel after the build are rendered on first visit.
export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    return (await getAllVehicles()).map((v) => ({ slug: v.slug }));
  } catch {
    // Database not reachable at build time: render every vehicle on demand.
    return [];
  }
}

async function describe(v: Vehicle, locale: AppLocale) {
  const t = await getTranslations({ locale, namespace: "vehicle" });
  return {
    price: t("price", { amount: formatNumber(v.price) }),
    mileage: t("mileage", { value: formatNumber(v.mileageKm) }),
    fuel: t(`fuel.${v.fuel}`),
    transmission: t(`transmission.${v.transmission}`),
  };
}

export async function generateMetadata({ params }: PageProps<"/[locale]/inventory/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const v = await getVehicle(slug);
  if (!v) return {};
  const t = await getTranslations({ locale, namespace: "meta" });
  const d = await describe(v, locale);
  const name = vehicleName(v);
  const title = t("vehicleTitle", { year: String(v.manufactureYear), name });
  const description = t("vehicleDescription", { year: String(v.manufactureYear), name, ...d });

  return {
    title,
    description,
    alternates: localeAlternates(locale, `/inventory/${v.slug}`),
    openGraph: {
      title,
      description,
      url: `/${locale}/inventory/${v.slug}`,
      locale: ogLocale[locale],
      images: v.images[0] ? [{ url: v.images[0], width: 1600, height: 1000, alt: name }] : undefined,
    },
    twitter: { card: "summary_large_image", title, description, images: v.images[0] ? [v.images[0]] : undefined },
  };
}

export default async function VehiclePage({ params }: PageProps<"/[locale]/inventory/[slug]">) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const v = await getVehicle(slug);
  if (!v) notFound();
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "vehicle" });
  const wa = await getTranslations({ locale, namespace: "whatsapp" });
  const d = await describe(v, locale);
  const name = vehicleName(v);
  const pageUrl = localeUrl(locale, `/inventory/${v.slug}`);

  // WhatsApp message pre-filled in the visitor's current language
  const waMessage = v.sold
    ? wa("vehicleSold", { year: String(v.manufactureYear), name, url: pageUrl })
    : wa("vehicle", { year: String(v.manufactureYear), name, price: d.price, url: pageUrl });

  const specs: { label: string; value: string }[] = [
    { label: t("labels.manufactureYear"), value: String(v.manufactureYear) },
    { label: t("labels.registrationYear"), value: v.registrationYear ? String(v.registrationYear) : t("unregistered") },
    { label: t("labels.mileage"), value: d.mileage },
    ...(v.engineCc ? [{ label: t("labels.engine"), value: t("engineCc", { value: formatNumber(v.engineCc) }) }] : []),
    { label: t("labels.fuel"), value: d.fuel },
    { label: t("labels.transmission"), value: d.transmission },
    { label: t("labels.colour"), value: tr(v.colour, locale) },
    { label: t("labels.owners"), value: String(v.owners) },
  ];

  const related = await getRelatedVehicles(v, 3);
  const inspection = v.certified ? await getInspection(v.id).catch(() => null) : null;
  const ti = await getTranslations({ locale, namespace: "inspection" });
  const hasBattery = v.fuel === "hybrid" || v.fuel === "electric";
  const battery = hasBattery ? await getBatteryCheck(v.id).catch(() => null) : null;
  // The battery guide is linked only once it is published
  const batteryGuide = battery ? await getArticle(BATTERY_ARTICLE_SLUG).catch(() => undefined) : undefined;
  const testDrive = v.sold ? null : await getTestDriveSettings();
  const description = tr(v.description, locale);
  const conditionNotes = tr(v.conditionNotes, locale);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Car",
    name,
    brand: { "@type": "Brand", name: v.brand },
    model: v.model,
    vehicleModelDate: String(v.manufactureYear),
    productionDate: String(v.manufactureYear),
    mileageFromOdometer: { "@type": "QuantitativeValue", value: v.mileageKm, unitCode: "KMT" },
    fuelType: v.fuel,
    vehicleTransmission: v.transmission,
    color: v.colour.en,
    numberOfPreviousOwners: v.owners,
    itemCondition: "https://schema.org/UsedCondition",
    image: v.images.map(absoluteImageUrl),
    description,
    url: pageUrl,
    offers: {
      "@type": "Offer",
      price: v.price,
      priceCurrency: "LKR",
      availability: v.sold ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
      seller: { "@type": "AutoDealer", name: siteConfig.name },
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <VehicleView slug={v.slug} />

      <div className="mx-auto max-w-[1400px] px-5 pt-28 pb-20 sm:px-8 sm:pt-36">
        <Link href="/inventory" className="group mb-8 inline-flex items-center gap-2 text-sm text-mist transition-colors hover:text-gold">
          <ArrowLeft className="transition-transform duration-500 group-hover:-translate-x-1" />
          {t("back")}
        </Link>

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-14">
          <VehicleGallery images={v.images} name={name} sold={v.sold} />

          {/* Summary + actions */}
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="flex flex-wrap items-center gap-2">
              <p className="eyebrow">{v.brand}</p>
              {inspection && (
                <a href="#inspection-report" className="rounded-full focus-visible:outline-2 focus-visible:outline-gold">
                  <CertifiedBadge />
                </a>
              )}
              {v.sold && (
                <span className="rounded-full bg-cream px-3 py-1 text-xs font-semibold text-ink">
                  <span className="btn-label">{t("sold")}</span>
                </span>
              )}
            </div>
            <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">{v.model}</h1>
            <p className="mt-2 text-mist">
              {v.manufactureYear} · {d.mileage} · {d.fuel} · {d.transmission}
            </p>

            <div className="mt-8 rounded-2xl border border-line bg-panel p-6">
              <p className="text-xs text-mist">{t("priceLabel")}</p>
              <div className="mt-1 flex flex-wrap items-baseline gap-3">
                <p className={`font-display text-3xl sm:text-4xl ${v.sold ? "text-mist line-through decoration-1" : "text-gold-light"}`}>
                  {d.price}
                </p>
                {v.negotiable && !v.sold && (
                  <span className="rounded-full border border-gold/60 px-3 py-1 text-xs text-gold-light">{t("negotiable")}</span>
                )}
              </div>

              {v.sold && <p className="mt-4 text-sm text-cream/80">{t("soldNotice")}</p>}

              <div className="mt-6 flex flex-col gap-3">
                <a href={whatsappLink(waMessage)} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp min-h-14 w-full text-base">
                  <WhatsApp />
                  <span className="btn-label">{v.sold ? t("askSimilar") : t("inquire")}</span>
                </a>
                <a href={`tel:${siteConfig.phoneLink}`} className="btn btn-ghost w-full">
                  <Phone />
                  <span className="btn-label">{t("call")}</span>
                  <span className="text-mist">{siteConfig.phoneDisplay}</span>
                </a>
                <SaveButton slug={v.slug} variant="page" />
              </div>
            </div>

            {testDrive && (
              <div className="mt-4">
                <TestDriveBooking vehicleId={v.id} vehicleName={`${v.manufactureYear} ${name}`} settings={testDrive} />
              </div>
            )}
            {!v.sold && (
              <div className="mt-4">
                <PriceAlertForm vehicleId={v.id} />
              </div>
            )}
          </aside>
        </div>

        {/* Details */}
        <Reveal className="mt-20 grid gap-12 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-14">
          <section data-reveal>
            <h2 className="eyebrow mb-6">{t("description")}</h2>
            <p className="text-lg leading-relaxed whitespace-pre-line text-cream/85">{description}</p>

            {conditionNotes && (
              <>
                <h3 className="eyebrow mt-12 mb-4">{t("labels.condition")}</h3>
                <p className="rounded-2xl border border-line bg-panel p-6 whitespace-pre-line text-cream/80">{conditionNotes}</p>
              </>
            )}
          </section>

          <section data-reveal>
            <h2 className="eyebrow mb-6">{t("specs")}</h2>
            <table className="w-full text-sm">
              <tbody>
                {specs.map((s) => (
                  <tr key={s.label} className="border-b border-line">
                    <th scope="row" className="py-4 pr-4 text-left font-normal text-mist">{s.label}</th>
                    <td className="py-4 text-right text-cream">{s.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </Reveal>

        {battery && (
          <div className="mt-16 max-w-3xl">
            <BatteryHealthCard check={battery} fuel={v.fuel === "electric" ? "electric" : "hybrid"} articleHref={batteryGuide ? `/articles/${batteryGuide.slug}` : undefined} />
          </div>
        )}

        {inspection && (
          <section id="inspection-report" className="mt-20 scroll-mt-28">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="eyebrow">{ti("heading")}</h2>
                  <CertifiedBadge />
                </div>
                <p className="mt-3 max-w-2xl text-sm text-mist">{ti("intro")}</p>
              </div>
              <div className="flex flex-col items-start gap-1.5 sm:items-end">
                <Link href={`/inventory/${v.slug}/inspection-report`} className="btn btn-ghost" prefetch={false}>
                  <Document />
                  <span className="btn-label">{ti("download")}</span>
                </Link>
                <span className="text-xs text-mist">{ti("downloadHint")}</span>
              </div>
            </div>
            <InspectionReport inspection={inspection} />
          </section>
        )}

        {related.length > 0 && (
          <Reveal as="section" className="mt-28">
            <div className="hairline mb-16" />
            <h2 data-reveal className="display-md caps mb-10">{t("related")}</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:gap-8 xl:grid-cols-3">
              {related.map((r) => (
                <VehicleCard key={r.slug} vehicle={r} reveal />
              ))}
            </div>
          </Reveal>
        )}
      </div>
    </>
  );
}
