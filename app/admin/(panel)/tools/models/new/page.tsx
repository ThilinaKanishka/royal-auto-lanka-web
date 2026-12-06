import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { listSpecTree } from "@/lib/admin/specs";
import { ModelForm } from "@/components/admin/specs/SpecForms";

export const metadata: Metadata = { title: "New model" };

export default async function NewModelPage({ searchParams }: PageProps<"/admin/tools/models/new">) {
  await requireAdmin();
  const { brand } = await searchParams;
  const brands = await listSpecTree();
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-5 font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">New model</h1>
      <ModelForm
        brands={brands.map((b) => ({ id: b.id, name: b.name }))}
        brandSlugs={Object.fromEntries(brands.map((b) => [b.id, b.slug]))}
        initial={{ id: null, brand_id: typeof brand === "string" ? brand : "", name: "", slug: "", tagline: { en: "" }, data_status: "needs_review" }}
      />
    </div>
  );
}
