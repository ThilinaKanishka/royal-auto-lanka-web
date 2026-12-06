import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { defaultOgImage, localeAlternates, ogLocale } from "@/lib/seo";
import { getBrandSuggestions } from "@/lib/form-pages";
import FormPage from "@/components/forms/FormPage";
import SellVehicleForm from "@/components/forms/SellVehicleForm";

export async function generateMetadata({ params }: PageProps<"/[locale]/sell-your-vehicle">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "sell" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  return {
    title,
    description,
    alternates: localeAlternates(locale, "/sell-your-vehicle"),
    openGraph: { title, description, url: `/${locale}/sell-your-vehicle`, locale: ogLocale[locale], images: [defaultOgImage] },
  };
}

export default async function SellVehiclePage({ params }: PageProps<"/[locale]/sell-your-vehicle">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const s = await getBrandSuggestions();
  return (
    <FormPage namespace="sell">
      <SellVehicleForm brands={s.brands} />
    </FormPage>
  );
}
