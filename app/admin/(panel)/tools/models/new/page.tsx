import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { listBrandsWithModels } from "@/lib/admin/tools";
import ModelForm from "@/components/admin/tools/ModelForm";

export const metadata: Metadata = { title: "New model" };

export default async function NewModelPage({ searchParams }: PageProps<"/admin/tools/models/new">) {
  await requireAdmin();
  const { brand } = await searchParams;
  const brands = await listBrandsWithModels();
  const empty = { en: "", si: "", ta: "" };
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-5 font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">New model</h1>
      <ModelForm
        brands={brands.map((b) => ({ id: b.id, name: b.name }))}
        initial={{
          id: null,
          folder: `models/${crypto.randomUUID()}`,
          brand_id: typeof brand === "string" ? brand : "",
          name: "",
          slug: "",
          image: null,
          published: true,
          price_min: null,
          price_max: null,
          engine: empty,
          fuel: null,
          fuel_economy_kmpl: null,
          length_mm: null,
          width_mm: null,
          height_mm: null,
          boot_litres: null,
          seats: null,
          safety: empty,
          pros: empty,
          cons: empty,
        }}
      />
    </div>
  );
}
