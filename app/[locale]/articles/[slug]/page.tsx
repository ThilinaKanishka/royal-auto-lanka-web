import type { Metadata } from "next";
import Image from "next/image";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { siteConfig } from "@/config/site";
import { localeAlternates, localeUrl, ogLocale } from "@/lib/seo";
import { tr } from "@/lib/i18n-content";
import { formatDate } from "@/lib/format";
import { htmlToText, readingMinutes, type Article } from "@/lib/articles";
import { absoluteImageUrl } from "@/lib/images";
import { getArticle, getArticleCategories, getArticleSummaries, getRelatedArticles, toArticleCards } from "@/lib/data/articles";
import ArticleCard from "@/components/articles/ArticleCard";
import ShareButtons from "@/components/articles/ShareButtons";
import Reveal from "@/components/ui/Reveal";
import { ArrowLeft, Calendar, Clock } from "@/components/ui/icons";

export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    return (await getArticleSummaries()).map((a) => ({ slug: a.slug }));
  } catch {
    return [];
  }
}

/** The language the text is actually shown in (English when not translated). */
function shownLang(value: { en: string; si?: string; ta?: string }, locale: AppLocale): AppLocale {
  return value[locale]?.trim() ? locale : "en";
}

function describe(a: Article, locale: AppLocale) {
  const title = tr(a.seoTitle, locale) || tr(a.title, locale);
  const description = tr(a.seoDescription, locale) || tr(a.excerpt, locale) || htmlToText(tr(a.content, locale)).slice(0, 160);
  return { title, description };
}

export async function generateMetadata({ params }: PageProps<"/[locale]/articles/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const a = await getArticle(slug);
  if (!a) return {};
  const { title, description } = describe(a, locale);
  const image = a.coverImage ? [{ url: a.coverImage, width: 1600, height: 900, alt: tr(a.title, locale) }] : undefined;
  return {
    title: { absolute: `${title} | ${siteConfig.name}` },
    description,
    alternates: localeAlternates(locale, `/articles/${a.slug}`),
    openGraph: {
      type: "article",
      title,
      description,
      url: `/${locale}/articles/${a.slug}`,
      locale: ogLocale[locale],
      publishedTime: a.publishedAt,
      modifiedTime: a.updatedAt,
      images: image,
    },
    twitter: { card: "summary_large_image", title, description, images: a.coverImage ? [a.coverImage] : undefined },
  };
}

export default async function ArticlePage({ params }: PageProps<"/[locale]/articles/[slug]">) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const a = await getArticle(slug);
  if (!a) notFound();
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "articles" });
  const categories = await getArticleCategories();
  const category = categories.find((c) => c.id === a.categoryId);
  const title = tr(a.title, locale);
  const html = tr(a.content, locale);
  const minutes = readingMinutes(html);
  const url = localeUrl(locale, `/articles/${a.slug}`);
  const related = await toArticleCards(await getRelatedArticles(a, 3), locale);
  const { description } = describe(a, locale);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title.slice(0, 110),
    description,
    image: a.coverImage ? [absoluteImageUrl(a.coverImage)] : undefined,
    datePublished: a.publishedAt,
    dateModified: a.updatedAt,
    inLanguage: shownLang(a.content, locale),
    articleSection: category ? tr(category.name, locale) : undefined,
    wordCount: htmlToText(html).split(" ").filter(Boolean).length,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    author: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
    publisher: { "@type": "Organization", name: siteConfig.name, logo: { "@type": "ImageObject", url: `${siteConfig.url}/logo.png` } },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <article className="mx-auto max-w-[1400px] px-5 pt-28 pb-20 sm:px-8 sm:pt-36">
        <div className="mx-auto max-w-3xl">
          <Link href="/articles" className="group mb-8 inline-flex items-center gap-2 text-sm text-mist transition-colors hover:text-gold">
            <ArrowLeft className="transition-transform duration-500 group-hover:-translate-x-1" />
            {t("back")}
          </Link>

          {category && (
            <Link href={`/articles?category=${category.slug}`} className="eyebrow mb-4 block w-fit hover:text-gold-light">
              {tr(category.name, locale)}
            </Link>
          )}
          <h1 lang={shownLang(a.title, locale)} className="display-md">{title}</h1>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-mist">
            <span className="flex items-center gap-2">
              <Calendar className="text-gold" />
              <time dateTime={a.publishedAt}>{formatDate(a.publishedAt, locale)}</time>
            </span>
            <span className="flex items-center gap-2">
              <Clock width={16} height={16} className="text-gold" />
              {t("minRead", { count: minutes })}
            </span>
          </div>
        </div>

        {a.coverImage && (
          <div className="relative mx-auto mt-10 aspect-[16/9] max-w-5xl overflow-hidden rounded-2xl border border-line bg-panel">
            <Image src={a.coverImage} alt={title} fill priority sizes="(min-width: 1100px) 1024px, 100vw" className="object-cover" />
          </div>
        )}

        <div className="mx-auto mt-12 max-w-3xl">
          <div lang={shownLang(a.content, locale)} className="article-body" dangerouslySetInnerHTML={{ __html: html }} />
          <div className="hairline my-12" />
          <ShareButtons url={url} title={title} />
        </div>

        {related.length > 0 && (
          <Reveal as="section" className="mt-24">
            <h2 data-reveal className="display-md caps mb-10">{t("related")}</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
              {related.map((r) => (
                <ArticleCard key={r.slug} article={r} reveal />
              ))}
            </div>
          </Reveal>
        )}
      </article>
    </>
  );
}
