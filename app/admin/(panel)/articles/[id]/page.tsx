import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { getArticleForAdmin, listCategoriesForAdmin } from "@/lib/admin/articles";
import { isUuid } from "@/lib/admin/forms";
import { toLocalized } from "@/lib/i18n-content";
import ArticleForm from "@/components/admin/ArticleForm";

export const metadata: Metadata = { title: "Edit article" };

export default async function EditArticlePage({ params }: PageProps<"/admin/articles/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [a, categories] = await Promise.all([getArticleForAdmin(id), listCategoriesForAdmin()]);
  if (!a) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-5 font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">Edit article</h1>
      <ArticleForm
        key={a.updated_at}
        categories={categories.map((c) => ({ id: c.id, name: c.name.en }))}
        initial={{
          id: a.id,
          isNew: false,
          slug: a.slug,
          title: toLocalized(a.title),
          excerpt: toLocalized(a.excerpt),
          content: toLocalized(a.content),
          cover_image: a.cover_image,
          category_id: a.category_id,
          seo_title: toLocalized(a.seo_title),
          seo_description: toLocalized(a.seo_description),
          status: a.status,
          published_at: a.published_at,
        }}
      />
    </div>
  );
}
