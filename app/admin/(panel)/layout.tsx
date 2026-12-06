import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/admin/auth";
import AdminShell from "@/components/admin/AdminShell";
import { getInboxBadges } from "@/lib/admin/inbox";

// Every page inside the panel checks that the visitor is a logged-in admin.
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  const badges = await getInboxBadges().catch(() => ({}));
  return (
    <AdminShell email={admin.email} badges={badges}>
      {children}
    </AdminShell>
  );
}
