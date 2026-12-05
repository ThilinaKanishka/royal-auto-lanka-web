import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { listShippingForAdmin } from "@/lib/admin/tools";
import ShippingAdmin from "@/components/admin/tools/ShippingAdmin";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Shipping schedule" };

export default async function ShippingAdminPage() {
  await requireAdmin();
  const { rows, updatedAt } = await listShippingForAdmin();
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Shipping schedule">
        <a href="/en/tools/shipping-schedule" target="_blank" className="btn btn-ghost min-h-11 px-5">
          <span className="btn-label">View on website</span>
        </a>
      </PageHeader>
      <ShippingAdmin rows={rows} updatedAt={updatedAt} />
    </div>
  );
}
