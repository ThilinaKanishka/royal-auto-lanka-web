import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { ARTICLE_COLUMNS, type ArticleRow } from "@/lib/data/articles";
import { toLocalized, type Localized } from "@/lib/i18n-content";

export type AdminCategory = { id: string; slug: string; name: Localized; sort_order: number; articles: number };

/** Every article, including drafts and scheduled ones (admins only, enforced by RLS). */
export async function listArticlesForAdmin(): Promise<ArticleRow[]> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from("articles")
    .select(ARTICLE_COLUMNS.replace(", content", ""))
    .order("published_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data as unknown as ArticleRow[];
}

export async function getArticleForAdmin(id: string): Promise<ArticleRow | null> {
  const supabase = await createSessionClient();
  const { data } = await supabase.from("articles").select(ARTICLE_COLUMNS).eq("id", id).maybeSingle();
  return (data as ArticleRow | null) ?? null;
}

export async function listCategoriesForAdmin(): Promise<AdminCategory[]> {
  const supabase = await createSessionClient();
  const [{ data: cats, error }, { data: arts }] = await Promise.all([
    supabase.from("article_categories").select("id, slug, name, sort_order").order("sort_order").order("created_at"),
    supabase.from("articles").select("category_id"),
  ]);
  if (error) throw new Error(error.message);
  return (cats ?? []).map((c) => ({
    ...c,
    name: toLocalized(c.name),
    articles: (arts ?? []).filter((a) => a.category_id === c.id).length,
  }));
}

/** "scheduled" = published with a publish time still in the future. */
export function articleState(a: Pick<ArticleRow, "status" | "published_at">): "draft" | "scheduled" | "published" {
  if (a.status === "draft") return "draft";
  return new Date(a.published_at).getTime() > Date.now() ? "scheduled" : "published";
}
