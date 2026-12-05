import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { daysInStock, listVehiclesForAdmin } from "@/lib/admin/vehicles";
import VehicleAdminList, { type AdminVehicleItem } from "@/components/admin/VehicleAdminList";
import { IconPlus } from "@/components/admin/icons";

export const metadata: Metadata = { title: "Vehicles" };

export default async function AdminVehiclesPage({ searchParams }: PageProps<"/admin/vehicles">) {
  await requireAdmin();
  const { saved, filter } = await searchParams;
  const rows = await listVehiclesForAdmin();

  const items: AdminVehicleItem[] = rows.map((v) => ({
    id: v.id,
    slug: v.slug,
    title: `${v.manufacture_year} ${v.brand} ${v.model}`,
    price: Number(v.price),
    image: v.images[0] ?? null,
    sold: v.sold,
    featured: v.featured,
    published: v.published,
    days: daysInStock(v),
    mileage: v.mileage_km,
  }));

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h1 className="font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">Vehicles</h1>
        <Link href="/admin/vehicles/new" className="btn btn-gold hidden sm:inline-flex">
          <IconPlus /> <span className="btn-label">Add vehicle</span>
        </Link>
      </div>
      {typeof saved === "string" && (
        <p role="status" className="mb-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
          Saved “{saved}”. The website is updated.
        </p>
      )}
      <VehicleAdminList items={items} initialFilter={typeof filter === "string" ? filter : "all"} />
    </div>
  );
}
