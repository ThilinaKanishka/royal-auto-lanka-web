import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/server";

export type AdminUser = { id: string; email: string };

/**
 * The logged-in admin, or null. A logged-in user who is NOT in the admins
 * table is treated as not allowed. Cached per request.
 */
export const getAdmin = cache(async (): Promise<AdminUser | null> => {
  const supabase = await createSessionClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return null;
  const { data } = await supabase.from("admins").select("user_id, email").eq("user_id", userId).maybeSingle();
  return data ? { id: data.user_id, email: data.email } : null;
});

/** Use at the top of every admin page and Server Action. */
export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login?denied=1");
  return admin;
}
