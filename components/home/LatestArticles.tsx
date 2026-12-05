import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLatestArticles, toArticleCards } from "@/lib/data/articles";
import ArticleCard from "@/components/articles/ArticleCard";
import Reveal from "@/components/ui/Reveal";
import { ArrowRight } from "@/components/ui/icons";

/** The 3 newest articles on the home page (hidden until the first article is published). */
export default async function LatestArticles() {
  const locale = (await getLocale()) as AppLocale;
  const t = await getTranslations("articles");
  const articles = await getLatestArticles(3).catch(() => []);
  if (articles.length === 0) return null;
  const cards = await toArticleCards(articles, locale);

  return (
    <Reveal as="section" id="articles" className="relative mx-auto max-w-[1400px] scroll-mt-24 px-5 py-24 sm:px-8 sm:py-32">
      <div className="mb-14 flex flex-col gap-6 sm:mb-16 md:flex-row md:items-end md:justify-between">
        <div>
          <p data-reveal className="eyebrow mb-4">{t("latestEyebrow")}</p>
          <h2 data-reveal className="display-lg caps">{t("latestHeading")}</h2>
        </div>
        <Link data-reveal href="/articles" className="btn btn-ghost group self-start md:self-auto">
          <span className="btn-label">{t("viewAll")}</span>
          <ArrowRight className="transition-transform duration-500 group-hover:translate-x-1" />
        </Link>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
        {cards.map((a) => (
          <ArticleCard key={a.slug} article={a} reveal />
        ))}
      </div>
    </Reveal>
  );
}
