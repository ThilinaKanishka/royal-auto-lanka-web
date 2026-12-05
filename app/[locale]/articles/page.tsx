import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { defaultOgImage, localeAlternates, ogLocale } from "@/lib/seo";
import { tr } from "@/lib/i18n-content";
import { getArticleCategories, getArticleSummaries, toArticleCards } from "@/lib/data/articles";
import ArticleBrowser from "@/components/articles/ArticleBrowser";
import PageHero from "@/components/ui/PageHero";

// Scheduled articles appear within 5 minutes of their publish time
export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[locale]/articles">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: t("articlesTitle"),
    description: t("articlesDescription"),
    alternates: localeAlternates(locale, "/articles"),
    openGraph: { title: t("articlesTitle"), description: t("articlesDescription"), url: `/${locale}/articles`, locale: ogLocale[locale], images: [defaultOgImage] },
  };
}

export default async function ArticlesPage({ params }: PageProps<"/[locale]/articles">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "articles" });
  const [summaries, categories] = await Promise.all([getArticleSummaries(), getArticleCategories()]);

  return (
    <>
      <PageHero eyebrow={t("eyebrow")} heading={t("heading")} intro={t("intro")} />
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 sm:py-20">
        <ArticleBrowser articles={await toArticleCards(summaries, locale)} categories={categories.map((c) => ({ slug: c.slug, name: tr(c.name, locale) }))} />
      </div>
    </>
  );
}
