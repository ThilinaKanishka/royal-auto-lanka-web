import "server-only";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { toLocalized, tr } from "@/lib/i18n-content";
import { formatDate } from "@/lib/format";
import type { AppLocale } from "@/i18n/routing";
import type { ArticleCardData } from "@/components/articles/ArticleCard";
import { readingMinutes, type Article, type ArticleCategory, type ArticleSummary } from "@/lib/articles";

/** Cache tag for public article queries. Admin saves call updateTag(ARTICLES_TAG). */
export const ARTICLES_TAG = "articles";

/**
 * Scheduled articles go live within this many seconds of their publish time
 * (the public list is re-read from the database at most this often).
 */
export const ARTICLES_REVALIDATE = 300;

export type ArticleRow = {
  id: string;
  slug: string;
  title: unknown;
  excerpt: unknown;
  content: unknown;
  cover_image: string | null;
  category_id: string | null;
  seo_title: unknown;
  seo_description: unknown;
  status: "draft" | "published";
  published_at: string;
  created_at: string;
  updated_at: string;
};

export const ARTICLE_COLUMNS =
  "id, slug, title, excerpt, content, cover_image, category_id, seo_title, seo_description, status, published_at, created_at, updated_at";

export function rowToArticle(r: ArticleRow): Article {
  return {
    id: r.id,
    slug: r.slug,
    title: toLocalized(r.title),
    excerpt: toLocalized(r.excerpt),
    content: toLocalized(r.content),
    coverImage: r.cover_image,
    categoryId: r.category_id,
    seoTitle: toLocalized(r.seo_title),
    seoDescription: toLocalized(r.seo_description),
    publishedAt: r.published_at,
    updatedAt: r.updated_at,
  };
}

function toSummary(a: Article): ArticleSummary {
  const { content, ...rest } = a;
  const minutes = (html?: string) => readingMinutes(html && html.trim() ? html : content.en);
  return { ...rest, readingMinutes: { en: minutes(content.en), si: minutes(content.si), ta: minutes(content.ta) } };
}

/** Published articles (newest first), including content. RLS hides drafts and scheduled ones. */
const getPublishedArticles = unstable_cache(
  async (): Promise<Article[]> => {
    const { data, error } = await createPublicClient()
      .from("articles")
      .select(ARTICLE_COLUMNS)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false });
    if (error) throw new Error(`Could not load articles: ${error.message}`);
    return (data as ArticleRow[]).map(rowToArticle);
  },
  ["articles:published"],
  { tags: [ARTICLES_TAG], revalidate: ARTICLES_REVALIDATE },
);

export const getArticleCategories = unstable_cache(
  async (): Promise<ArticleCategory[]> => {
    const { data, error } = await createPublicClient()
      .from("article_categories")
      .select("id, slug, name, sort_order")
      .order("sort_order")
      .order("created_at");
    if (error) throw new Error(`Could not load categories: ${error.message}`);
    return data.map((c) => ({ id: c.id, slug: c.slug, name: toLocalized(c.name), sortOrder: c.sort_order }));
  },
  ["articles:categories"],
  { tags: [ARTICLES_TAG], revalidate: 3600 },
);

export async function getArticleSummaries(): Promise<ArticleSummary[]> {
  return (await getPublishedArticles()).map(toSummary);
}

export async function getLatestArticles(limit = 3): Promise<ArticleSummary[]> {
  return (await getArticleSummaries()).slice(0, limit);
}

export async function getArticle(slug: string): Promise<Article | undefined> {
  return (await getPublishedArticles()).find((a) => a.slug === slug);
}

/** Same category first, then the newest others. */
export async function getRelatedArticles(current: Article, limit = 3): Promise<ArticleSummary[]> {
  const others = (await getArticleSummaries()).filter((a) => a.id !== current.id);
  const same = others.filter((a) => current.categoryId && a.categoryId === current.categoryId);
  const rest = others.filter((a) => !same.includes(a));
  return [...same, ...rest].slice(0, limit);
}

/** Card data in the visitor's language (dates formatted on the server). */
export async function toArticleCards(list: ArticleSummary[], locale: AppLocale): Promise<ArticleCardData[]> {
  const categories = await getArticleCategories();
  return list.map((a) => {
    const cat = categories.find((c) => c.id === a.categoryId);
    return {
      slug: a.slug,
      title: tr(a.title, locale),
      excerpt: tr(a.excerpt, locale),
      cover: a.coverImage,
      date: formatDate(a.publishedAt, locale),
      dateTime: a.publishedAt,
      category: cat ? tr(cat.name, locale) : "",
      categorySlug: cat?.slug ?? "",
    };
  });
}
