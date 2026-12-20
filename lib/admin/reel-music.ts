import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { REEL_MUSIC_BUCKET, type ReelMusic, type ReelMusicRow } from "@/lib/reels/music";

/** Every uploaded track, newest first. `error` is set when the table is missing (migration not run). */
export async function listReelMusic(): Promise<{ tracks: ReelMusic[]; error?: string }> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.from("reel_music").select("id, title, path, created_at").order("created_at", { ascending: false });
  if (error) return { tracks: [], error: error.message };
  const tracks = (data as ReelMusicRow[]).map((r) => ({
    id: r.id,
    title: r.title,
    path: r.path,
    url: supabase.storage.from(REEL_MUSIC_BUCKET).getPublicUrl(r.path).data.publicUrl,
    createdAt: r.created_at,
  }));
  return { tracks };
}
