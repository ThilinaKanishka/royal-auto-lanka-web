import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { listRangesForAdmin } from "@/lib/admin/tools";
import ProductionAdmin from "@/components/admin/tools/ProductionAdmin";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Production ranges" };

export default async function ProductionPage({ searchParams }: PageProps<"/admin/tools/production">) {
  await requireAdmin();
  const { q } = await searchParams;
  const query = typeof q === "string" ? q : "";
  const { rows, total } = await listRangesForAdmin(query);
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Production ranges">
        <a href="/en/tools/manufacture-year" target="_blank" className="btn btn-ghost min-h-11 px-5">
          <span className="btn-label">Try the checker</span>
        </a>
      </PageHeader>
      <p className="mb-5 max-w-3xl text-sm text-mist">
        Used by the <strong className="text-cream">Manufacture Year Check</strong>. A chassis number like KSP210-0012345 matches the range with chassis code KSP210 whose serials include 12345. These ranges are not public: the website only shows the result of a check.
      </p>
      <ProductionAdmin key={query} rows={rows} total={total} q={query} />
    </div>
  );
}
