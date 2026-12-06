import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { listAuctionCodesForAdmin } from "@/lib/admin/calculators";
import AuctionCodesAdmin from "@/components/admin/tools/AuctionCodesAdmin";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Auction sheet codes" };

export default async function AuctionCodesPage() {
  await requireAdmin();
  const codes = await listAuctionCodesForAdmin();
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Auction sheet codes">
        <a href="/en/tools/auction-sheet" target="_blank" className="btn btn-ghost min-h-11 px-5">
          <span className="btn-label">View on website</span>
        </a>
      </PageHeader>
      <AuctionCodesAdmin codes={codes} />
    </div>
  );
}
