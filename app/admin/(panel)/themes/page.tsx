import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { listThemesForAdmin } from "@/lib/admin/themes";
import ThemesAdmin from "@/components/admin/ThemesAdmin";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Seasonal themes" };

export default async function ThemesAdminPage() {
  await requireAdmin();
  const rows = await listThemesForAdmin();
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Seasonal themes" />
      <ThemesAdmin rows={rows} />
    </div>
  );
}
