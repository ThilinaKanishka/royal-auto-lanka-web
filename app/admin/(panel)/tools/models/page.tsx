import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { listSpecTree } from "@/lib/admin/specs";
import SpecTreeAdmin from "@/components/admin/specs/SpecTreeAdmin";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Models and grades" };

export default async function ModelsPage() {
  await requireAdmin();
  const brands = await listSpecTree();
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Models & grades" />
      <p className="mb-5 max-w-3xl text-sm text-mist">
        Brand → Model → Generation → Grade. Used by <strong className="text-cream">Grade Comparisons</strong>, <strong className="text-cream">Vehicle Comparisons</strong> and the Fuel
        Calculator. Only <strong className="text-cream">Published</strong> data shows on the website; imported data waits in “Needs review”.
      </p>
      <SpecTreeAdmin brands={brands} />
    </div>
  );
}
