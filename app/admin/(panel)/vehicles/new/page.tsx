import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import VehicleForm, { type VehicleFormValues } from "@/components/admin/VehicleForm";

export const metadata: Metadata = { title: "Add vehicle" };

export default async function NewVehiclePage() {
  await requireAdmin();
  const today = new Date().toISOString().slice(0, 10);
  const initial: VehicleFormValues = {
    id: null,
    slug: "",
    brand: "",
    model: "",
    manufacture_year: "",
    registration_year: null,
    mileage_km: "",
    engine_cc: null,
    fuel_economy_kmpl: null,
    fuel: "petrol",
    transmission: "automatic",
    colour: { en: "", si: "", ta: "" },
    owners: 1,
    price: "",
    negotiable: true,
    sold: false,
    featured: false,
    published: true,
    added_date: today,
    images: [],
    description: { en: "", si: "", ta: "" },
    condition_notes: { en: "", si: "", ta: "" },
  };

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-5 font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">Add vehicle</h1>
      {/* Photos of a new vehicle go into their own folder */}
      <VehicleForm initial={initial} folder={`vehicles/${crypto.randomUUID()}`} />
    </div>
  );
}
