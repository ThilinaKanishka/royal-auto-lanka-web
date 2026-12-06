import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { getVehicleForAdmin } from "@/lib/admin/vehicles";
import { toLocalized } from "@/lib/i18n-content";
import VehicleForm from "@/components/admin/VehicleForm";

export const metadata: Metadata = { title: "Edit vehicle" };

export default async function EditVehiclePage({ params }: PageProps<"/admin/vehicles/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const v = await getVehicleForAdmin(id);
  if (!v) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-5 font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">Edit vehicle</h1>
      <VehicleForm
        key={v.updated_at}
        folder={`vehicles/${v.id}`}
        initial={{
          id: v.id,
          slug: v.slug,
          brand: v.brand,
          model: v.model,
          manufacture_year: v.manufacture_year,
          registration_year: v.registration_year,
          mileage_km: v.mileage_km,
          engine_cc: v.engine_cc,
          fuel_economy_kmpl: v.fuel_economy_kmpl === null ? null : Number(v.fuel_economy_kmpl),
          fuel: v.fuel,
          transmission: v.transmission,
          colour: toLocalized(v.colour),
          owners: v.owners,
          price: Number(v.price),
          negotiable: v.negotiable,
          sold: v.sold,
          featured: v.featured,
          published: v.published,
          added_date: v.added_date,
          images: v.images,
          description: toLocalized(v.description),
          condition_notes: toLocalized(v.condition_notes),
        }}
      />
    </div>
  );
}
