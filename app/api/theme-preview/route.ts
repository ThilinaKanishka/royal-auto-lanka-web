import { getAdmin } from "@/lib/admin/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/admin/forms";
import { THEME_COLUMNS, toPublicTheme, type ThemeRow } from "@/lib/themes";

/**
 * Theme preview for the logged-in admin: returns one theme (even if it is
 * switched off or out of season). Everyone else gets 404, so a shared
 * preview link shows nothing to visitors.
 */
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  const notFound = () => Response.json(null, { status: 404, headers: { "cache-control": "private, no-store" } });
  if (!isUuid(id)) return notFound();
  const admin = await getAdmin().catch(() => null);
  if (!admin) return notFound();
  const db = await createSessionClient();
  const { data } = await db.from("seasonal_themes").select(THEME_COLUMNS).eq("id", id).maybeSingle();
  if (!data) return notFound();
  return Response.json(toPublicTheme(data as ThemeRow), { headers: { "cache-control": "private, no-store" } });
}
