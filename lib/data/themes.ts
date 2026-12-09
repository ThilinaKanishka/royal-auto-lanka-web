import "server-only";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { addDays, sriLankaToday, THEME_COLUMNS, toPublicTheme, upcomingRun, type PublicTheme, type ThemeRow } from "@/lib/themes";

/** Cache tag. Admin saves call updateTag() with it. */
export const THEMES_TAG = "themes";

/**
 * Switched-on themes that are in season now or start within the next 40 days
 * (usually none, so pages carry no theme data). The browser picks the one to
 * show by today's date in Sri Lanka, so themes start and stop on time even
 * when the page itself was cached earlier.
 */
export const getSiteThemes = unstable_cache(
  async (): Promise<PublicTheme[]> => {
    if (!isSupabaseConfigured) return [];
    const { data, error } = await createPublicClient().from("seasonal_themes").select(THEME_COLUMNS).eq("enabled", true);
    if (error || !data) {
      console.error("Could not load seasonal themes:", error?.message);
      return [];
    }
    const today = sriLankaToday();
    const horizon = addDays(today, 40);
    return (data as ThemeRow[])
      .map(toPublicTheme)
      .filter((t) => {
        const run = upcomingRun(t, today);
        return run && run.start <= horizon;
      });
  },
  ["site:themes"],
  // re-checked daily so a theme that is 40+ days away gets picked up in time
  { tags: [THEMES_TAG], revalidate: 86_400 },
);
