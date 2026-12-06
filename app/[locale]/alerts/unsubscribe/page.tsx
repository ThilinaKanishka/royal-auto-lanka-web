import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import AlertTokenAction from "@/components/forms/AlertTokenAction";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function UnsubscribePage({ params, searchParams }: PageProps<"/[locale]/alerts/unsubscribe">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const token = String((await searchParams).token ?? "");
  const t = await getTranslations({ locale, namespace: "alerts.unsubscribe" });
  return (
    <div className="mx-auto max-w-2xl px-5 pt-32 pb-24 sm:px-8 sm:pt-40">
      <p className="eyebrow mb-4">{t("eyebrow")}</p>
      <h1 className="font-display text-4xl leading-tight sm:text-5xl">{t("title")}</h1>
      <p className="mt-5 mb-8 text-cream/80">{t("text")}</p>
      {/^[0-9a-f-]{36}$/i.test(token) ? <AlertTokenAction token={token} mode="unsubscribe" /> : <p className="text-red-200">{t("invalid")}</p>}
    </div>
  );
}
