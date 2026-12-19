import "server-only";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { STORY_COLUMNS, rowToStory, type CustomerStory, type StoryRow } from "@/lib/stories";

/** Cache tag for customer stories. Admin saves call updateTag(STORIES_TAG). */
export const STORIES_TAG = "customer-stories";

/** Published stories with the customer's permission (also enforced by RLS), newest first. */
export const getCustomerStories = unstable_cache(
  async (): Promise<CustomerStory[]> => {
    const { data, error } = await createPublicClient()
      .from("customer_stories")
      .select(STORY_COLUMNS)
      .eq("published", true)
      .eq("permission", true)
      .order("delivered_on", { ascending: false })
      .limit(200);
    if (error) throw new Error(`Could not load customer stories: ${error.message}`);
    return ((data ?? []) as StoryRow[]).map(rowToStory);
  },
  ["stories:all"],
  { tags: [STORIES_TAG], revalidate: 3600 },
);
