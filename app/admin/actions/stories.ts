"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { storagePathFromUrl } from "@/lib/admin/storage";
import { createSessionClient } from "@/lib/supabase/server";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import { STORIES_TAG } from "@/lib/data/stories";
import { STORY_LANGS } from "@/lib/stories";

export type StoryFormState = { ok?: boolean; message?: string; errors?: Record<string, string> };

const schema = z
  .object({
    photo: z.url("Add a photo of the customer with the vehicle or keys"),
    first_name: z.string().trim().min(1, "Enter the customer's first name").max(40, "Up to 40 characters"),
    town: z.string().trim().max(60),
    vehicle: z.string().trim().max(100),
    delivered_on: z.iso.date("Choose the delivery date"),
    review: z.string().trim().min(1, "Enter the review in the customer's words").max(600, "Up to 600 characters"),
    review_lang: z.enum(STORY_LANGS),
    rating: z.coerce.number().int().min(1, "1 to 5 stars").max(5, "1 to 5 stars"),
    permission: z.literal(true, "Tick this only when the customer has agreed to be published"),
    published: z.boolean(),
  });

async function removePhoto(url: string | null | undefined) {
  const path = url ? storagePathFromUrl(url) : null;
  if (!path) return;
  const supabase = await createSessionClient();
  await supabase.storage.from(MEDIA_BUCKET).remove([path]);
}

export async function saveStory(id: string | null, _prev: StoryFormState, fd: FormData): Promise<StoryFormState> {
  await requireAdmin();
  const s = (k: string) => String(fd.get(k) ?? "");
  let photos: unknown = [];
  try {
    photos = JSON.parse(s("photo") || "[]");
  } catch {}
  const parsed = schema.safeParse({
    photo: Array.isArray(photos) ? (photos[0] ?? "") : "",
    first_name: s("first_name"),
    town: s("town"),
    vehicle: s("vehicle"),
    delivered_on: s("delivered_on"),
    review: s("review"),
    review_lang: s("review_lang"),
    rating: s("rating"),
    permission: fd.get("permission") === "on",
    published: fd.get("published") === "on",
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[issue.path.join(".")] ??= issue.message;
    return { ok: false, message: "Please fix the highlighted fields.", errors };
  }
  const supabase = await createSessionClient();
  if (id) {
    const { data: before } = await supabase.from("customer_stories").select("photo").eq("id", id).maybeSingle();
    const { error } = await supabase.from("customer_stories").update(parsed.data).eq("id", id);
    if (error) return { ok: false, message: `Could not save: ${error.message}` };
    if (before?.photo && before.photo !== parsed.data.photo) await removePhoto(before.photo);
  } else {
    const { error } = await supabase.from("customer_stories").insert(parsed.data);
    if (error) return { ok: false, message: `Could not save: ${error.message}` };
  }
  updateTag(STORIES_TAG);
  redirect(`/admin/customers?saved=${encodeURIComponent(parsed.data.first_name)}`);
}

export async function deleteStory(id: string): Promise<StoryFormState> {
  await requireAdmin();
  const supabase = await createSessionClient();
  const { data: before } = await supabase.from("customer_stories").select("photo").eq("id", id).maybeSingle();
  const { error } = await supabase.from("customer_stories").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  await removePhoto(before?.photo);
  updateTag(STORIES_TAG);
  return { ok: true };
}

/** Show / hide a story. Showing needs the customer's permission (also enforced by the database). */
export async function setStoryPublished(id: string, published: boolean): Promise<StoryFormState> {
  await requireAdmin();
  const supabase = await createSessionClient();
  if (published) {
    const { data } = await supabase.from("customer_stories").select("permission").eq("id", id).maybeSingle();
    if (!data?.permission) return { ok: false, message: "This customer hasn't given permission to publish." };
  }
  const { error } = await supabase.from("customer_stories").update({ published }).eq("id", id);
  if (error) return { ok: false, message: error.message };
  updateTag(STORIES_TAG);
  return { ok: true };
}
