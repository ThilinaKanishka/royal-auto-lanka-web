import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { defaultOgImage, localeAlternates, ogLocale } from "@/lib/seo";
import { getBrandSuggestions } from "@/lib/form-pages";
import FormPage from "@/components/forms/FormPage";
import FindVehicleForm from "@/components/forms/FindVehicleForm";

export async function generateMetadata({ params }: PageProps<"/[locale]/find-a-vehicle">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "findVehicle" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  return {
    title,
    description,
    alternates: localeAlternates(locale, "/find-a-vehicle"),
    openGraph: { title, description, url: `/${locale}/find-a-vehicle`, locale: ogLocale[locale], images: [defaultOgImage] },
  };
}

export default async function FindVehiclePage({ params }: PageProps<"/[locale]/find-a-vehicle">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const s = await getBrandSuggestions();
  return (
    <FormPage namespace="findVehicle">
      <FindVehicleForm brands={s.brands} models={s.models} />
    </FormPage>
  );
}
