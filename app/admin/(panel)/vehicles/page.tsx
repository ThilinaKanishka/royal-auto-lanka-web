import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { daysInStock, listVehiclesForAdmin } from "@/lib/admin/vehicles";
import VehicleAdminList, { type AdminVehicleItem } from "@/components/admin/VehicleAdminList";
import { PageHeader } from "@/components/admin/ui";
import { getVehicleStats, isSlowSeller } from "@/lib/admin/dashboard";

export const metadata: Metadata = { title: "Vehicles" };

export default async function AdminVehiclesPage({ searchParams }: PageProps<"/admin/vehicles">) {
  await requireAdmin();
  const { saved, filter } = await searchParams;
  const [rows, stats] = await Promise.all([listVehiclesForAdmin(), getVehicleStats().catch(() => new Map())]);

  const items: AdminVehicleItem[] = rows.map((v) => {
    const s = stats.get(v.id) ?? { views: 0, views7d: 0, inquiries: 0 };
    const days = daysInStock(v);
    return {
    id: v.id,
    slug: v.slug,
    title: `${v.manufacture_year} ${v.brand} ${v.model}`,
    price: Number(v.price),
    image: v.images[0] ?? null,
    sold: v.sold,
    featured: v.featured,
    published: v.published,
    days,
    mileage: v.mileage_km,
    views: s.views,
    views7d: s.views7d,
    inquiries: s.inquiries,
    slow: !v.sold && v.published && isSlowSeller(days, s.views7d),
    };
  });

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Vehicles" addHref="/admin/vehicles/new" addLabel="Add vehicle" />
      {typeof saved === "string" && (
        <p role="status" className="mb-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
          Saved “{saved}”. The website is updated.
        </p>
      )}
      <VehicleAdminList items={items} initialFilter={typeof filter === "string" ? filter : "all"} />
    </div>
  );
}
