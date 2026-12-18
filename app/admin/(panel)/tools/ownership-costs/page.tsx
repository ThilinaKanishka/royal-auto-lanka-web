import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { toOwnershipRates } from "@/lib/ownership-cost";
import OwnershipRatesAdmin from "@/components/admin/tools/OwnershipRatesAdmin";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Ownership cost rates" };

export default async function OwnershipCostsAdminPage() {
  await requireAdmin();
  const supabase = await createSessionClient();
  const { data } = await supabase.from("settings").select("value, updated_at").eq("key", "ownership_costs").maybeSingle();
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Ownership cost rates">
        <a href="/en/tools/ownership-cost" target="_blank" className="btn btn-ghost min-h-11 px-5">
          <span className="btn-label">Open the calculator</span>
        </a>
      </PageHeader>
      <p className="mb-4 text-sm text-mist">
        Every rate used by the 5-year cost of ownership calculator. The starting values are examples only: please replace them with current Sri Lankan figures. The calculator shows the date you last saved.
      </p>
      <OwnershipRatesAdmin rates={toOwnershipRates(data?.value)} updated={data?.updated_at ? formatDate(data.updated_at, "en", "medium") : null} />
    </div>
  );
}
