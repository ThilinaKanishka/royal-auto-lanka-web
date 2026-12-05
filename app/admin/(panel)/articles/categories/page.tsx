import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { listCategoriesForAdmin } from "@/lib/admin/articles";
import CategoryManager from "@/components/admin/CategoryManager";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Article categories" };

export default async function CategoriesPage() {
  await requireAdmin();
  const categories = await listCategoriesForAdmin();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Categories">
        <Link href="/admin/articles" className="btn btn-ghost min-h-11 px-5">
          <span className="btn-label">All articles</span>
        </Link>
      </PageHeader>
      <p className="mb-5 text-sm text-mist">Categories are the filter buttons on the Articles page, in this order.</p>
      <CategoryManager categories={categories} />
    </div>
  );
}
