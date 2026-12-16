import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { THEME_COLUMNS, type ThemeRow } from "@/lib/themes";

/** Every theme (on and off), for the admin list. */
export async function listThemesForAdmin(): Promise<ThemeRow[]> {
  const db = await createSessionClient();
  const { data, error } = await db.from("seasonal_themes").select(THEME_COLUMNS).order("sort_order").order("created_at");
  if (error) throw new Error(`Could not load themes: ${error.message}`);
  return (data ?? []) as ThemeRow[];
}
