"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { REEL_MUSIC_BUCKET } from "@/lib/reels/music";

export type ReelMusicResult = { ok: boolean; message?: string };

const addSchema = z.object({
  title: z.string().trim().min(1, "Enter a title").max(80, "Up to 80 characters"),
  // Uploaded by the browser straight to storage, under "tracks/"
  path: z.string().regex(/^tracks\/[A-Za-z0-9._-]{1,120}$/, "Invalid file path"),
});

/** Saves the row for a file the browser has just uploaded. */
export async function addReelMusic(title: string, path: string): Promise<ReelMusicResult> {
  await requireAdmin();
  const parsed = addSchema.safeParse({ title, path });
  const supabase = await createSessionClient();
  if (!parsed.success) {
    if (addSchema.shape.path.safeParse(path).success) await supabase.storage.from(REEL_MUSIC_BUCKET).remove([path]);
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid track" };
  }
  const { error } = await supabase.from("reel_music").insert(parsed.data);
  if (error) {
    await supabase.storage.from(REEL_MUSIC_BUCKET).remove([parsed.data.path]);
    return { ok: false, message: error.message };
  }
  revalidatePath("/admin/reel-music");
  return { ok: true };
}

export async function renameReelMusic(id: string, title: string): Promise<ReelMusicResult> {
  await requireAdmin();
  const t = addSchema.shape.title.safeParse(title);
  if (!t.success || !z.uuid().safeParse(id).success) return { ok: false, message: t.error?.issues[0]?.message ?? "Invalid track" };
  const supabase = await createSessionClient();
  const { error } = await supabase.from("reel_music").update({ title: t.data }).eq("id", id);
  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin/reel-music");
  return { ok: true };
}

export async function deleteReelMusic(id: string): Promise<ReelMusicResult> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "Invalid track" };
  const supabase = await createSessionClient();
  const { data } = await supabase.from("reel_music").select("path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("reel_music").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  if (data?.path) await supabase.storage.from(REEL_MUSIC_BUCKET).remove([data.path]);
  revalidatePath("/admin/reel-music");
  return { ok: true };
}
