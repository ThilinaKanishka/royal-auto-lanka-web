import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { defaultOgImage, localeAlternates, ogLocale } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";
import PageHero from "@/components/ui/PageHero";
import ToolIcon from "@/components/tools/ToolIcon";
import { ArrowRight } from "@/components/ui/icons";

export async function generateMetadata({ params }: PageProps<"/[locale]/tools">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "tools" });
  return {
    title: t("indexMetaTitle"),
    description: t("indexIntro"),
    alternates: localeAlternates(locale, "/tools"),
    openGraph: { title: t("indexMetaTitle"), description: t("indexIntro"), url: `/${locale}/tools`, locale: ogLocale[locale], images: [defaultOgImage] },
  };
}

export default async function ToolsPage({ params }: PageProps<"/[locale]/tools">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "tools" });

  return (
    <>
      <PageHero eyebrow={t("eyebrow")} heading={t("indexHeading")} intro={<p>{t("indexIntro")}</p>} />
      <div className="mx-auto grid max-w-[1400px] gap-5 px-5 py-14 sm:grid-cols-2 sm:px-8 sm:py-20 lg:grid-cols-3 lg:gap-6">
        {TOOLS.map((tool) => (
          <Link
            key={tool.key}
            href={tool.path}
            className="group flex flex-col rounded-2xl border border-line bg-panel p-6 transition-[border-color,transform] duration-700 ease-lux hover:-translate-y-1 hover:border-gold/40 sm:p-7"
          >
            <span className="grid h-12 w-12 place-items-center rounded-full border border-gold/40 text-gold">
              <ToolIcon tool={tool.key} />
            </span>
            <h2 className="mt-5 font-display text-xl text-cream sm:text-2xl">{t(`items.${tool.key}.title`)}</h2>
            <p className="mt-2 flex-1 text-sm text-cream/70">{t(`items.${tool.key}.short`)}</p>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-gold">
              <span className="btn-label">{t("open")}</span>
              <ArrowRight className="transition-transform duration-500 group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
