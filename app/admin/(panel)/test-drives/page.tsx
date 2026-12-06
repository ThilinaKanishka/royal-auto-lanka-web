import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { getTestDrivesForAdmin } from "@/lib/admin/calculators";
import TestDrivesAdmin from "@/components/admin/TestDrivesAdmin";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Test drives" };

export default async function TestDrivesPage() {
  await requireAdmin();
  const { bookings, settings } = await getTestDrivesForAdmin();
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Test drives" />
      <TestDrivesAdmin bookings={bookings} settings={settings} />
    </div>
  );
}
