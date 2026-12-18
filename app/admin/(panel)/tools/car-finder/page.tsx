import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { toFinderSettings } from "@/lib/car-finder";
import CarFinderAdmin from "@/components/admin/tools/CarFinderAdmin";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Car finder quiz" };

export default async function CarFinderAdminPage() {
  await requireAdmin();
  const supabase = await createSessionClient();
  const { data } = await supabase.from("settings").select("value, updated_at").eq("key", "car_finder").maybeSingle();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Car finder quiz">
        <a href="/en/tools/car-finder" target="_blank" className="btn btn-ghost min-h-11 px-5">
          <span className="btn-label">Open the quiz</span>
        </a>
      </PageHeader>
      <p className="mb-4 text-sm text-mist">
        The quiz scores every published generation in Models &amp; grades against the visitor&apos;s answers. Filling in each generation&apos;s price range there makes the budget question more accurate.
      </p>
      <CarFinderAdmin settings={toFinderSettings(data?.value)} updated={data?.updated_at ? formatDate(data.updated_at, "en", "medium") : null} />
    </div>
  );
}
