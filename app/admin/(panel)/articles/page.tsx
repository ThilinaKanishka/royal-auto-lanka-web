import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { articleState, listArticlesForAdmin, listCategoriesForAdmin } from "@/lib/admin/articles";
import { toLocalized } from "@/lib/i18n-content";
import { formatDate } from "@/lib/format";
import ArticleAdminList, { type AdminArticleItem } from "@/components/admin/ArticleAdminList";
import { Notice, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Articles" };

export default async function AdminArticlesPage({ searchParams }: PageProps<"/admin/articles">) {
  await requireAdmin();
  const { saved } = await searchParams;
  const [rows, categories] = await Promise.all([listArticlesForAdmin(), listCategoriesForAdmin()]);
  const catName = new Map(categories.map((c) => [c.id, c.name.en]));
  const items: AdminArticleItem[] = rows.map((a) => {
    const title = toLocalized(a.title);
    return {
      id: a.id,
      slug: a.slug,
      title: title.en || "(untitled)",
      category: a.category_id ? (catName.get(a.category_id) ?? "") : "",
      cover: a.cover_image,
      state: articleState(a),
      date: formatDate(a.published_at, "en", "medium"),
      translated: { si: Boolean(title.si), ta: Boolean(title.ta) },
    };
  });

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Articles" addHref="/admin/articles/new" addLabel="New article">
        <Link href="/admin/articles/categories" className="btn btn-ghost min-h-11 px-5">
          <span className="btn-label">Categories</span>
        </Link>
      </PageHeader>
      {typeof saved === "string" && <Notice>Saved “{saved}”. The website is updated.</Notice>}
      <ArticleAdminList items={items} />
    </div>
  );
}
