import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { getFuelPricesForAdmin } from "@/lib/admin/calculators";
import { formatDate } from "@/lib/format";
import FuelPricesAdmin from "@/components/admin/tools/FuelPricesAdmin";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Fuel prices" };

export default async function FuelPricesPage() {
  await requireAdmin();
  const { prices, updatedAt } = await getFuelPricesForAdmin();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Fuel prices">
        <a href="/en/tools/fuel-calculator" target="_blank" className="btn btn-ghost min-h-11 px-5">
          <span className="btn-label">Open the calculator</span>
        </a>
      </PageHeader>
      <p className="mb-4 text-sm text-mist">Update these when the government revises fuel prices. The fuel cost calculator shows the date of the last change.</p>
      <FuelPricesAdmin prices={prices} updated={updatedAt ? formatDate(updatedAt, "en", "medium") : null} />
    </div>
  );
}
