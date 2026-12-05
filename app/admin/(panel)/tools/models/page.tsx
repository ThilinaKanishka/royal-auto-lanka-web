import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { listBrandsWithModels } from "@/lib/admin/tools";
import ModelsAdmin from "@/components/admin/tools/ModelsAdmin";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Models and grades" };

export default async function ModelsPage() {
  await requireAdmin();
  const brands = await listBrandsWithModels();
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Models & grades" />
      <p className="mb-5 max-w-3xl text-sm text-mist">
        Models are used by <strong className="text-cream">Grade Comparisons</strong> (grades + feature grid) and <strong className="text-cream">Vehicle Comparisons</strong> (specs). Open a model to edit both.
      </p>
      <ModelsAdmin brands={brands} />
    </div>
  );
}
