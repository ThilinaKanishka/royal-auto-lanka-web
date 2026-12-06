import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { getTaxAdminData } from "@/lib/admin/calculators";
import { formatDate } from "@/lib/format";
import TaxAdmin from "@/components/admin/tools/TaxAdmin";
import { Notice, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Tax rates" };

export default async function TaxAdminPage() {
  await requireAdmin();
  const data = await getTaxAdminData();
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Tax rates">
        <a href="/en/tools/tax-calculator" target="_blank" className="btn btn-ghost min-h-11 px-5">
          <span className="btn-label">Open the calculator</span>
        </a>
      </PageHeader>
      <Notice tone="info">The starting rates are examples. Check every rate against the latest Sri Lanka Customs and Gazette notices before relying on the calculator.</Notice>
      <TaxAdmin components={data.components} settings={data.settings} updated={data.ratesUpdatedAt ? formatDate(data.ratesUpdatedAt, "en", "medium") : null} />
    </div>
  );
}
