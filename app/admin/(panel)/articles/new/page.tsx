import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { listCategoriesForAdmin } from "@/lib/admin/articles";
import ArticleForm from "@/components/admin/ArticleForm";

export const metadata: Metadata = { title: "New article" };

export default async function NewArticlePage() {
  await requireAdmin();
  const categories = await listCategoriesForAdmin();
  const empty = { en: "", si: "", ta: "" };
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-5 font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">New article</h1>
      <ArticleForm
        categories={categories.map((c) => ({ id: c.id, name: c.name.en }))}
        initial={{
          id: crypto.randomUUID(),
          isNew: true,
          slug: "",
          title: empty,
          excerpt: empty,
          content: empty,
          cover_image: null,
          category_id: categories[0]?.id ?? null,
          seo_title: empty,
          seo_description: empty,
          status: "draft",
          published_at: new Date().toISOString(),
        }}
      />
    </div>
  );
}
