import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { STORY_COLUMNS, rowToStory, type StoryRow } from "@/lib/stories";
import StoryAdminList from "@/components/admin/StoryAdminList";
import { Notice, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Happy customers" };

export default async function CustomersAdminPage({ searchParams }: PageProps<"/admin/customers">) {
  await requireAdmin();
  const { saved } = await searchParams;
  const supabase = await createSessionClient();
  const { data, error } = await supabase.from("customer_stories").select(STORY_COLUMNS).order("delivered_on", { ascending: false });
  const stories = ((data ?? []) as StoryRow[]).map(rowToStory);
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Happy customers" addHref="/admin/customers/new" addLabel="Add story">
        <a href="/en/happy-customers" target="_blank" className="btn btn-ghost min-h-11 px-5">
          <span className="btn-label">Open the page</span>
        </a>
      </PageHeader>
      {typeof saved === "string" && <Notice>Saved {saved}&apos;s story.</Notice>}
      {error && <Notice tone="error">Could not load stories: {error.message}</Notice>}
      <p className="mb-4 text-sm text-mist">Only stories with the customer&apos;s permission and “Show on the website” appear on the Happy customers page and the home page slider.</p>
      <StoryAdminList stories={stories} />
    </div>
  );
}
