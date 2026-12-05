// Client-safe article types and helpers. Database queries live in lib/data/articles.ts.
import type { Localized } from "@/lib/i18n-content";

export type ArticleCategory = {
  id: string;
  slug: string;
  name: Localized;
  sortOrder: number;
};

export type Article = {
  id: string;
  slug: string;
  title: Localized;
  excerpt: Localized;
  /** Sanitised HTML per language */
  content: Localized;
  coverImage: string | null;
  categoryId: string | null;
  seoTitle: Localized;
  seoDescription: Localized;
  publishedAt: string;
  updatedAt: string;
};

/** Article without its (large) content: used for lists and cards. */
export type ArticleSummary = Omit<Article, "content"> & { readingMinutes: Record<"en" | "si" | "ta", number> };

/** Plain text from HTML (for reading time and descriptions). */
export function htmlToText(html: string) {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** Minutes to read, at about 200 words a minute (at least 1). */
export function readingMinutes(html: string) {
  const words = htmlToText(html).split(" ").filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/** True when the editor produced no real content ("<p></p>"). */
export function isEmptyHtml(html: string | undefined | null) {
  if (!html) return true;
  if (/<(img|iframe|table)\b/i.test(html)) return false;
  return htmlToText(html) === "";
}
