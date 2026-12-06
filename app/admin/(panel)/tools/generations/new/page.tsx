import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { getModelAdmin } from "@/lib/admin/specs";
import { isUuid } from "@/lib/admin/forms";
import { GenerationForm } from "@/components/admin/specs/SpecForms";

export const metadata: Metadata = { title: "New generation" };

export default async function NewGenerationPage({ searchParams }: PageProps<"/admin/tools/generations/new">) {
  await requireAdmin();
  const { model } = await searchParams;
  if (typeof model !== "string" || !isUuid(model)) notFound();
  const found = await getModelAdmin(model);
  if (!found) notFound();
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-5 font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">
        New {found.brand.name} {found.model.name} generation
      </h1>
      <GenerationForm
        cancelHref={`/admin/tools/models/${model}`}
        initial={{
          id: null,
          model_id: model,
          model_slug: found.model.slug,
          code: "",
          slug: "",
          chassis_codes: [],
          local_name: null,
          production_start: null,
          production_end: null,
          body_type: null,
          price_min_lkr: null,
          price_max_lkr: null,
          price_updated_on: null,
          pros: [],
          cons: [],
          data_status: "needs_review",
        }}
      />
    </div>
  );
}
