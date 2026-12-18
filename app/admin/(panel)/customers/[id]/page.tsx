import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { STORY_COLUMNS, rowToStory, type StoryRow } from "@/lib/stories";
import StoryForm from "@/components/admin/StoryForm";

export const metadata: Metadata = { title: "Edit customer story" };

export default async function EditStoryPage({ params }: PageProps<"/admin/customers/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createSessionClient();
  const { data } = await supabase.from("customer_stories").select(STORY_COLUMNS).eq("id", id).maybeSingle();
  if (!data) notFound();
  const story = rowToStory(data as StoryRow);
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">Edit customer story</h1>
      <StoryForm initial={story} />
    </div>
  );
}
